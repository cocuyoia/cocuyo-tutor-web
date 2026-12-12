import { createHash } from "node:crypto";
import { describe, expect, test, vi } from "vitest";
import type { AlmacenModelo, MarcaModelo } from "./almacen";
import { cargarArchivoLocal, tipoArchivoAceptado, type EventoArchivoLocal } from "./archivo-local";
import { encabezadoRange } from "./descarga";
import { NOMBRE_MODELO } from "./esperado";
import { prepararModelo, type EventoModelo } from "./preparar";
import { calcularSha256, trozosDeBlob } from "./verificar";

const URL_MODELO = "https://ejemplo.test/modelo.gguf";

function datosDePrueba(tamaño: number, semilla = 7): Uint8Array {
  const datos = new Uint8Array(tamaño);
  for (let i = 0; i < tamaño; i++) datos[i] = (i * 31 + semilla) % 251;
  return datos;
}

function sha256Node(datos: Uint8Array): string {
  return createHash("sha256").update(datos).digest("hex");
}

// Como OPFS, el archivo queda bloqueado mientras se escribe: leerlo o
// borrarlo sin cerrar antes falla.
class AlmacenEnMemoria implements AlmacenModelo {
  datos = new Uint8Array(0);
  marca: MarcaModelo | null = null;
  abierto = false;
  cierres = 0;

  async tamaño() {
    return this.datos.byteLength;
  }
  async escribir(desde: number, trozo: Uint8Array) {
    this.abierto = true;
    const nuevo = new Uint8Array(desde + trozo.byteLength);
    nuevo.set(this.datos.subarray(0, desde));
    nuevo.set(trozo, desde);
    this.datos = nuevo;
  }
  async archivo() {
    if (this.abierto) throw new Error("archivo() con el archivo abierto");
    return new Blob([this.datos.slice()]);
  }
  async borrar() {
    if (this.abierto) throw new Error("borrar() con el archivo abierto");
    this.datos = new Uint8Array(0);
    this.marca = null;
  }
  async leerMarca() {
    return this.marca;
  }
  async guardarMarca(marca: MarcaModelo) {
    this.marca = marca;
  }
  async cerrar() {
    this.abierto = false;
    this.cierres++;
  }
}

type Pedido = { range: string | null };

// Sirve `cuerpo` desde `inicio`; si `cortarEn` está definido, el flujo falla
// tras entregar esos bytes, como una red que se cae.
function respuesta(
  cuerpo: Uint8Array,
  estado: 200 | 206,
  inicio: number,
  cortarEn?: number,
): Response {
  const parte = cuerpo.subarray(inicio);
  let entregado = false;
  const flujo = new ReadableStream<Uint8Array>({
    pull(controlador) {
      if (entregado) {
        // error() descarta lo que sigue en cola, por eso el corte va en
        // una lectura aparte.
        if (cortarEn === undefined) controlador.close();
        else controlador.error(new TypeError("network error"));
        return;
      }
      entregado = true;
      controlador.enqueue(parte.slice(0, cortarEn));
    },
  });
  const cabeceras = new Headers();
  if (estado === 206) {
    cabeceras.set(
      "Content-Range",
      `bytes ${inicio}-${cuerpo.byteLength - 1}/${cuerpo.byteLength}`,
    );
  }
  return new Response(flujo, { status: estado, headers: cabeceras });
}

function rangeDe(init?: RequestInit): string | null {
  return new Headers(init?.headers).get("Range");
}

function inicioDe(range: string | null): number {
  return range === null ? 0 : Number(/bytes=(\d+)-/.exec(range)![1]);
}

describe("prepararModelo", () => {
  test("rechaza un archivo con sha256 distinto", async () => {
    const buenos = datosDePrueba(1000);
    const malos = datosDePrueba(1000, 99);
    const almacen = new AlmacenEnMemoria();
    const fetchFalso = vi.fn(async () => respuesta(malos, 200, 0));

    await expect(
      prepararModelo({
        url: URL_MODELO,
        esperado: { sha256: sha256Node(buenos), tamaño: buenos.byteLength },
        almacen,
        fetch: fetchFalso,
        bloque: 128,
      }),
    ).rejects.toMatchObject({ codigo: "sha256_distinto" });

    expect(almacen.datos.byteLength).toBe(0);
    expect(almacen.marca).toBeNull();
  });

  test("reanuda una descarga cortada", async () => {
    const datos = datosDePrueba(1000);
    const mitad = 500;
    const almacen = new AlmacenEnMemoria();
    const pedidos: Pedido[] = [];
    const fetchFalso = vi.fn(async (_url: string, init?: RequestInit) => {
      const range = rangeDe(init);
      pedidos.push({ range });
      const inicio = inicioDe(range);
      return pedidos.length === 1
        ? respuesta(datos, 206, inicio, mitad)
        : respuesta(datos, 206, inicio);
    });
    const esperado = { sha256: sha256Node(datos), tamaño: datos.byteLength };
    const opciones = {
      url: URL_MODELO,
      esperado,
      almacen,
      fetch: fetchFalso,
      bloque: 128,
    };

    await expect(prepararModelo(opciones)).rejects.toThrow();
    expect(await almacen.tamaño()).toBe(mitad);

    const archivo = await prepararModelo(opciones);

    expect(pedidos).toHaveLength(2);
    expect(pedidos[1].range).toBe(`bytes=${mitad}-`);
    expect(new Uint8Array(await archivo.arrayBuffer())).toEqual(datos);
    expect(almacen.marca).toEqual(esperado);
  });

  test("empieza de cero si el servidor responde 200 a un Range", async () => {
    const datos = datosDePrueba(1000);
    const almacen = new AlmacenEnMemoria();
    await almacen.escribir(0, datos.subarray(0, 300));
    await almacen.cerrar();
    const pedidos: Pedido[] = [];
    const fetchFalso = vi.fn(async (_url: string, init?: RequestInit) => {
      pedidos.push({ range: rangeDe(init) });
      return respuesta(datos, 200, 0);
    });

    const archivo = await prepararModelo({
      url: URL_MODELO,
      esperado: { sha256: sha256Node(datos), tamaño: datos.byteLength },
      almacen,
      fetch: fetchFalso,
      bloque: 128,
    });

    expect(pedidos[0].range).toBe("bytes=300-");
    expect(archivo.size).toBe(datos.byteLength);
    expect(new Uint8Array(await archivo.arrayBuffer())).toEqual(datos);
  });

  test("no descarga ni recalcula si la marca y el tamaño coinciden", async () => {
    const datos = datosDePrueba(1000);
    const esperado = { sha256: sha256Node(datos), tamaño: datos.byteLength };
    const almacen = new AlmacenEnMemoria();
    await almacen.escribir(0, datos);
    await almacen.cerrar();
    await almacen.guardarMarca(esperado);
    const fetchFalso = vi.fn();
    const hash = vi.fn();
    const eventos: EventoModelo[] = [];

    const archivo = await prepararModelo({
      url: URL_MODELO,
      esperado,
      almacen,
      fetch: fetchFalso,
      calcularSha256: hash,
      alEvento: (e) => eventos.push(e),
    });

    expect(fetchFalso).not.toHaveBeenCalled();
    expect(hash).not.toHaveBeenCalled();
    expect(archivo.size).toBe(datos.byteLength);
    expect(eventos.map((e) => e.fase)).not.toContain("descargando");
    expect(eventos.map((e) => e.fase)).not.toContain("verificando");
  });

  test.each([
    ["más corto", 600],
    ["del mismo tamaño", 1000],
  ])("borra el archivo de otra versión %s y descarga desde el byte 0", async (_caso, tamañoViejo) => {
    const viejos = datosDePrueba(tamañoViejo, 99);
    const datos = datosDePrueba(1000);
    const almacen = new AlmacenEnMemoria();
    await almacen.escribir(0, viejos);
    await almacen.cerrar();
    await almacen.guardarMarca({ sha256: sha256Node(viejos), tamaño: viejos.byteLength });
    const pedidos: Pedido[] = [];
    const fetchFalso = vi.fn(async (_url: string, init?: RequestInit) => {
      const range = rangeDe(init);
      pedidos.push({ range });
      return respuesta(datos, 206, inicioDe(range));
    });
    const esperado = { sha256: sha256Node(datos), tamaño: datos.byteLength };

    const archivo = await prepararModelo({ url: URL_MODELO, esperado, almacen, fetch: fetchFalso, bloque: 128 });

    expect(pedidos.map((p) => p.range)).toEqual(["bytes=0-"]);
    expect(new Uint8Array(await archivo.arrayBuffer())).toEqual(datos);
    expect(almacen.marca).toEqual(esperado);
  });

  test("verifica de nuevo si el archivo completo no tiene marca", async () => {
    const datos = datosDePrueba(1000);
    const almacen = new AlmacenEnMemoria();
    await almacen.escribir(0, datos);
    await almacen.cerrar();
    const fetchFalso = vi.fn();

    await prepararModelo({
      url: URL_MODELO,
      esperado: { sha256: sha256Node(datos), tamaño: datos.byteLength },
      almacen,
      fetch: fetchFalso,
    });

    expect(fetchFalso).not.toHaveBeenCalled();
    expect(almacen.marca?.sha256).toBe(sha256Node(datos));
  });

  test("cierra el almacén aunque el flujo falle", async () => {
    const datos = datosDePrueba(1000);
    const almacen = new AlmacenEnMemoria();

    await expect(
      prepararModelo({
        url: URL_MODELO,
        esperado: { sha256: sha256Node(datos), tamaño: datos.byteLength },
        almacen,
        fetch: vi.fn(async () => respuesta(datos, 206, 0, 500)),
        bloque: 128,
      }),
    ).rejects.toThrow("network error");
    expect(almacen.abierto).toBe(false);
    expect(almacen.cierres).toBe(1);
    expect(await almacen.tamaño()).toBe(500);
  });

  test("rechaza un 206 que no empieza en el tamaño guardado", async () => {
    const datos = datosDePrueba(1000);
    const almacen = new AlmacenEnMemoria();
    await almacen.escribir(0, datos.subarray(0, 300));
    await almacen.cerrar();

    await expect(
      prepararModelo({
        url: URL_MODELO,
        esperado: { sha256: sha256Node(datos), tamaño: datos.byteLength },
        almacen,
        fetch: vi.fn(async () => respuesta(datos, 206, 0)),
        bloque: 128,
      }),
    ).rejects.toMatchObject({ codigo: "respuesta_invalida" });
    expect(await almacen.tamaño()).toBe(300);
  });
});

describe("piezas puras", () => {
  test("encabezadoRange pide desde el tamaño guardado", () => {
    expect(encabezadoRange(0)).toBe("bytes=0-");
    expect(encabezadoRange(1234)).toBe("bytes=1234-");
  });

  test("calcularSha256 por partes da el mismo resultado que de una vez", async () => {
    const datos = datosDePrueba(10_000);
    const sha = await calcularSha256(trozosDeBlob(new Blob([datos.slice()]), 999));
    expect(sha).toBe(sha256Node(datos));
  });

  test("tipoArchivoAceptado da un solo tipo en Android y ninguno en otros sistemas", () => {
    const android = "Mozilla/5.0 (Linux; Android 16; SM-A176B) AppleWebKit/537.36 Chrome/158.0.0.0 Mobile Safari/537.36";
    const mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/158.0.0.0 Safari/537.36";
    const windows = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/158.0.0.0 Safari/537.36";
    expect(tipoArchivoAceptado(android)).toBe("application/octet-stream");
    expect(tipoArchivoAceptado(mac)).toBeUndefined();
    expect(tipoArchivoAceptado(windows)).toBeUndefined();
  });
});

describe("cargarArchivoLocal", () => {
  function archivoLocal(datos: Uint8Array, nombre = NOMBRE_MODELO): File {
    return new File([datos.slice()], nombre);
  }

  test("carga el modelo desde un archivo local con el sha256 esperado", async () => {
    const datos = datosDePrueba(1000);
    const esperado = { sha256: sha256Node(datos), tamaño: datos.byteLength };
    const almacen = new AlmacenEnMemoria();
    // Una descarga a medias no debe mezclarse con la copia.
    await almacen.escribir(0, datosDePrueba(300, 5));
    await almacen.cerrar();
    const eventos: EventoArchivoLocal[] = [];

    const resultado = await cargarArchivoLocal({
      archivo: archivoLocal(datos),
      esperado,
      almacen,
      bloque: 128,
      alEvento: (e) => eventos.push(e),
    });

    expect(resultado.guardado).toBe("almacen");
    expect(new Uint8Array(await resultado.archivo.arrayBuffer())).toEqual(datos);
    expect(almacen.datos).toEqual(datos);
    expect(almacen.marca).toEqual(esperado);
    expect(almacen.abierto).toBe(false);
    expect(eventos[0]).toEqual({ fase: "comprobando" });
    expect(eventos.at(-1)).toEqual({ fase: "copiando", bytes: 1000, total: 1000 });
  });

  test("rechaza un archivo local con otro nombre o con sha256 distinto", async () => {
    const datos = datosDePrueba(1000);
    const esperado = { sha256: sha256Node(datos), tamaño: datos.byteLength };
    const almacen = new AlmacenEnMemoria();
    const hash = vi.fn(calcularSha256);

    await expect(
      cargarArchivoLocal({
        archivo: archivoLocal(datos, "otro-modelo.gguf"),
        esperado,
        almacen,
        calcularSha256: hash,
      }),
    ).rejects.toMatchObject({
      codigo: "nombre_distinto",
      message: expect.stringContaining(NOMBRE_MODELO),
    });
    expect(hash).not.toHaveBeenCalled();

    await expect(
      cargarArchivoLocal({
        archivo: archivoLocal(datosDePrueba(1000, 99)),
        esperado,
        almacen,
        calcularSha256: hash,
      }),
    ).rejects.toMatchObject({ codigo: "sha256_distinto" });
    expect(hash).toHaveBeenCalledTimes(1);
    expect(almacen.datos.byteLength).toBe(0);
    expect(almacen.marca).toBeNull();
  });

  test("rechaza un archivo local con otro tamaño sin calcular el sha256", async () => {
    const datos = datosDePrueba(1000);
    const hash = vi.fn(calcularSha256);

    await expect(
      cargarArchivoLocal({
        archivo: archivoLocal(datos.subarray(0, 999)),
        esperado: { sha256: sha256Node(datos), tamaño: datos.byteLength },
        almacen: new AlmacenEnMemoria(),
        calcularSha256: hash,
      }),
    ).rejects.toMatchObject({ codigo: "tamaño_invalido" });
    expect(hash).not.toHaveBeenCalled();
  });

  test("sin cuota deja el almacén vacío y usa el archivo solo en esta sesión", async () => {
    const datos = datosDePrueba(1000);
    const almacen = new AlmacenEnMemoria();
    const original = almacen.escribir.bind(almacen);
    let escrituras = 0;
    almacen.escribir = async (desde, trozo) => {
      if (++escrituras === 3) throw new DOMException("sin espacio", "QuotaExceededError");
      return original(desde, trozo);
    };
    const archivo = archivoLocal(datos);

    const resultado = await cargarArchivoLocal({
      archivo,
      esperado: { sha256: sha256Node(datos), tamaño: datos.byteLength },
      almacen,
      bloque: 128,
    });

    expect(resultado.guardado).toBe("solo-sesion");
    expect(resultado.archivo).toBe(archivo);
    expect(almacen.abierto).toBe(false);
    expect(almacen.datos.byteLength).toBe(0);
    expect(almacen.marca).toBeNull();
  });

  test("un fallo de escritura que no es de cuota se propaga", async () => {
    const datos = datosDePrueba(1000);
    const almacen = new AlmacenEnMemoria();
    almacen.escribir = async () => {
      throw new DOMException("disco roto", "InvalidStateError");
    };

    await expect(
      cargarArchivoLocal({
        archivo: archivoLocal(datos),
        esperado: { sha256: sha256Node(datos), tamaño: datos.byteLength },
        almacen,
      }),
    ).rejects.toThrow("disco roto");
  });
});
