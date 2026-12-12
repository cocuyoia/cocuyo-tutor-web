import { ErrorModelo, type AlmacenModelo, type MarcaModelo } from "./almacen";
import { descargar, type Fetch } from "./descarga";
import { calcularSha256 as sha256PorPartes, trozosDeBlob } from "./verificar";

// Un bloque se guarda en disco de una vez; es lo máximo que se pierde si la
// pestaña se cierra a mitad de la descarga.
const BLOQUE_POR_DEFECTO = 64 * 1024 * 1024;

export type EventoModelo =
  | { fase: "descargando"; bytes: number; total: number }
  | { fase: "verificando" }
  | { fase: "verificado" };

export type OpcionesPreparar = {
  url: string;
  esperado: MarcaModelo;
  almacen: AlmacenModelo;
  fetch: Fetch;
  bloque?: number;
  señal?: AbortSignal;
  alEvento?: (evento: EventoModelo) => void;
  calcularSha256?: (trozos: AsyncIterable<Uint8Array>) => Promise<string>;
};

export type EstadoGuardado = "verificado" | "completo" | "parcial" | "vacio" | "sobrante";

export function estadoGuardado(
  marca: MarcaModelo | null,
  tamaño: number,
  esperado: MarcaModelo,
): EstadoGuardado {
  if (tamaño > esperado.tamaño) return "sobrante";
  if (tamaño === esperado.tamaño) {
    const marcaValida =
      marca?.sha256 === esperado.sha256 && marca.tamaño === esperado.tamaño;
    return marcaValida ? "verificado" : "completo";
  }
  return tamaño === 0 ? "vacio" : "parcial";
}

// Devuelve el archivo del modelo listo para cargar: descarga lo que falte y
// verifica el sha256 una sola vez.
export async function prepararModelo(o: OpcionesPreparar): Promise<Blob> {
  let marca = await o.almacen.leerMarca();
  // La marca de otra versión dice que el archivo guardado es otro modelo: sus
  // bytes no sirven para reanudar la descarga del modelo esperado.
  if (marca !== null && marca.sha256 !== o.esperado.sha256) {
    await o.almacen.borrar();
    marca = null;
  }
  const estado = estadoGuardado(marca, await o.almacen.tamaño(), o.esperado);
  if (estado === "verificado") return o.almacen.archivo();
  if (estado === "sobrante") await o.almacen.borrar();
  if (estado !== "completo") {
    await descargar({
      url: o.url,
      tamañoTotal: o.esperado.tamaño,
      almacen: o.almacen,
      fetch: o.fetch,
      bloque: o.bloque ?? BLOQUE_POR_DEFECTO,
      señal: o.señal,
      alProgreso: (bytes) =>
        o.alEvento?.({ fase: "descargando", bytes, total: o.esperado.tamaño }),
    });
  }
  return verificar(o);
}

async function verificar(o: OpcionesPreparar): Promise<Blob> {
  const archivo = await o.almacen.archivo();
  if (archivo.size !== o.esperado.tamaño) {
    throw new ErrorModelo(
      "tamaño_invalido",
      `La descarga terminó con ${archivo.size} bytes; se esperaban ${o.esperado.tamaño}.`,
    );
  }
  o.alEvento?.({ fase: "verificando" });
  const calcular = o.calcularSha256 ?? sha256PorPartes;
  const sha256 = await calcular(trozosDeBlob(archivo));
  if (sha256 !== o.esperado.sha256) {
    await o.almacen.borrar();
    throw new ErrorModelo(
      "sha256_distinto",
      "El archivo descargado no coincide con el modelo esperado. Se borró.",
    );
  }
  await o.almacen.guardarMarca({ sha256, tamaño: archivo.size });
  o.alEvento?.({ fase: "verificado" });
  return o.almacen.archivo();
}
