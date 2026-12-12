import { ErrorModelo, type AlmacenModelo, type MarcaModelo } from "./almacen";
import { NOMBRE_MODELO } from "./esperado";
import { calcularSha256 as sha256PorPartes, trozosDeBlob } from "./verificar";

// Igual que la descarga: un bloque en memoria a la vez.
const BLOQUE_POR_DEFECTO = 64 * 1024 * 1024;

export type EventoArchivoLocal =
  | { fase: "comprobando" }
  | { fase: "copiando"; bytes: number; total: number };

export type OpcionesArchivoLocal = {
  archivo: File;
  esperado: MarcaModelo;
  almacen: AlmacenModelo;
  bloque?: number;
  alEvento?: (evento: EventoArchivoLocal) => void;
  calcularSha256?: (trozos: AsyncIterable<Uint8Array>) => Promise<string>;
};

// "solo-sesion": no cupo en el almacén y el modelo sale del archivo del
// usuario, que hay que volver a elegir al recargar.
export type ResultadoArchivoLocal = { archivo: Blob; guardado: "almacen" | "solo-sesion" };

// Chrome en Android ofrece la cámara y el micrófono, y pide sus permisos, si el
// selector acepta cualquier tipo. Con un solo tipo que no es de imagen, video
// ni audio, abre directo el selector de archivos. Android registra los .gguf
// como application/octet-stream, así que el archivo sigue a la vista. En otros
// sistemas el selector no lleva filtro: el escritorio convierte el tipo en
// extensiones y podría esconder el .gguf.
export function tipoArchivoAceptado(userAgent: string): string | undefined {
  return /Android/i.test(userAgent) ? "application/octet-stream" : undefined;
}

export function esErrorDeCuota(error: unknown): boolean {
  return error instanceof DOMException && error.name === "QuotaExceededError";
}

// El nombre y el tamaño se comprueban antes del sha256 para no leer más de
// 1 GB de una memoria USB cuando el archivo ya es otro.
async function validar(o: OpcionesArchivoLocal): Promise<void> {
  if (o.archivo.name !== NOMBRE_MODELO) {
    throw new ErrorModelo(
      "nombre_distinto",
      `El archivo se llama "${o.archivo.name}"; el tutor se llama "${NOMBRE_MODELO}".`,
    );
  }
  if (o.archivo.size !== o.esperado.tamaño) {
    throw new ErrorModelo(
      "tamaño_invalido",
      `El archivo tiene ${o.archivo.size} bytes; el tutor tiene ${o.esperado.tamaño}. Puede estar incompleto.`,
    );
  }
  o.alEvento?.({ fase: "comprobando" });
  const calcular = o.calcularSha256 ?? sha256PorPartes;
  if ((await calcular(trozosDeBlob(o.archivo))) !== o.esperado.sha256) {
    throw new ErrorModelo(
      "sha256_distinto",
      "El archivo no coincide con el tutor esperado: está dañado o es otra versión.",
    );
  }
}

async function copiar(o: OpcionesArchivoLocal): Promise<void> {
  const total = o.archivo.size;
  let copiado = 0;
  try {
    for await (const trozo of trozosDeBlob(o.archivo, o.bloque ?? BLOQUE_POR_DEFECTO)) {
      await o.almacen.escribir(copiado, trozo);
      copiado += trozo.byteLength;
      o.alEvento?.({ fase: "copiando", bytes: copiado, total });
    }
  } finally {
    await o.almacen.cerrar();
  }
}

// Valida el archivo elegido y lo copia al mismo almacén que la descarga, para
// que al recargar el tutor cargue sin pedirlo otra vez.
export async function cargarArchivoLocal(o: OpcionesArchivoLocal): Promise<ResultadoArchivoLocal> {
  await validar(o);
  // Quita una descarga a medias o una marca vieja antes de copiar.
  await o.almacen.borrar();
  try {
    await copiar(o);
  } catch (error) {
    if (!esErrorDeCuota(error)) throw error;
    await o.almacen.borrar();
    return { archivo: o.archivo, guardado: "solo-sesion" };
  }
  const tamaño = await o.almacen.tamaño();
  if (tamaño !== o.esperado.tamaño) {
    await o.almacen.borrar();
    throw new ErrorModelo(
      "tamaño_invalido",
      `La copia quedó con ${tamaño} bytes; se esperaban ${o.esperado.tamaño}.`,
    );
  }
  await o.almacen.guardarMarca(o.esperado);
  return { archivo: await o.almacen.archivo(), guardado: "almacen" };
}
