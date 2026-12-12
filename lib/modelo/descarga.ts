import { ErrorModelo, type AlmacenModelo } from "./almacen";

export type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

export function encabezadoRange(desde: number): string {
  return `bytes=${desde}-`;
}

// Devuelve el byte desde el que el cuerpo de la respuesta escribe en el
// archivo guardado.
export function inicioDeRespuesta(
  estado: number,
  contentRange: string | null,
  desde: number,
): number {
  // Un servidor sin soporte de Range manda el archivo entero con 200.
  if (estado === 200) return 0;
  if (estado !== 206) {
    throw new ErrorModelo("respuesta_invalida", `El servidor respondió ${estado}.`);
  }
  // Content-Range puede faltar si otro origen no lo expone; entonces se
  // confía en el 206 y el sha256 final detecta cualquier error.
  if (contentRange === null) return desde;
  const inicio = /^bytes (\d+)-/.exec(contentRange);
  if (!inicio || Number(inicio[1]) !== desde) {
    throw new ErrorModelo(
      "respuesta_invalida",
      `El servidor devolvió "${contentRange}" al pedir desde el byte ${desde}.`,
    );
  }
  return desde;
}

export type OpcionesDescarga = {
  url: string;
  tamañoTotal: number;
  almacen: AlmacenModelo;
  fetch: Fetch;
  bloque: number;
  señal?: AbortSignal;
  alProgreso?: (bytes: number) => void;
};

export async function descargar(o: OpcionesDescarga): Promise<void> {
  try {
    const desde = await o.almacen.tamaño();
    const respuesta = await o.fetch(o.url, {
      headers: { Range: encabezadoRange(desde) },
      signal: o.señal,
      cache: "no-store",
    });
    const inicio = inicioDeRespuesta(
      respuesta.status,
      respuesta.headers.get("Content-Range"),
      desde,
    );
    if (!respuesta.body) throw new ErrorModelo("sin_cuerpo", "La respuesta no trae datos.");
    o.alProgreso?.(inicio);
    await guardarFlujo(respuesta.body, inicio, o);
  } finally {
    // La verificación y una próxima descarga necesitan el archivo libre,
    // también cuando la descarga se pausa o falla.
    await o.almacen.cerrar();
  }
}

// Junta los trozos de red en bloques y guarda cada bloque al llenarse. Si el
// flujo falla, guarda lo que ya llegó para que la próxima descarga siga ahí.
async function guardarFlujo(
  cuerpo: ReadableStream<Uint8Array>,
  inicio: number,
  o: OpcionesDescarga,
): Promise<void> {
  const bloque = new Uint8Array(o.bloque);
  let lleno = 0;
  let guardado = inicio;
  const vaciar = async () => {
    if (lleno === 0) return;
    await o.almacen.escribir(guardado, bloque.subarray(0, lleno));
    guardado += lleno;
    lleno = 0;
    o.alProgreso?.(guardado);
  };
  const lector = cuerpo.getReader();
  try {
    for (;;) {
      const { done, value } = await lector.read();
      if (done) break;
      for (let i = 0; i < value.byteLength; ) {
        if (guardado + lleno + value.byteLength - i > o.tamañoTotal) {
          throw new ErrorModelo("tamaño_invalido", "El servidor envió más bytes de los esperados.");
        }
        const n = Math.min(o.bloque - lleno, value.byteLength - i);
        bloque.set(value.subarray(i, i + n), lleno);
        lleno += n;
        i += n;
        if (lleno === o.bloque) await vaciar();
      }
    }
  } finally {
    await vaciar();
  }
}
