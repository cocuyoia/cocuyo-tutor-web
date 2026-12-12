// Escribe el modelo en OPFS en el sitio. createWritable copia el archivo
// entero en cada cierre (unos 12 GB escritos y el doble de espacio para un
// modelo de 1,27 GB); el manejador síncrono, que solo existe en un worker,
// escribe cada bloque donde va.

import type { MensajeAlmacen, RespuestaAlmacen } from "./opfs";

// La lib "dom" de TypeScript no declara el manejador síncrono; solo la lib
// "webworker", que choca con "dom" en el resto del proyecto.
type ManejadorSincrono = {
  getSize(): number;
  truncate(tamaño: number): void;
  write(datos: ArrayBuffer, opciones: { at: number }): number;
  flush(): void;
  close(): void;
};
type ArchivoConManejador = FileSystemFileHandle & {
  createSyncAccessHandle(): Promise<ManejadorSincrono>;
};

let manejador: ManejadorSincrono | null = null;

async function abrir(carpeta: string, archivo: string): Promise<void> {
  if (manejador) return;
  const raiz = await navigator.storage.getDirectory();
  const dir = await raiz.getDirectoryHandle(carpeta, { create: true });
  const entrada = (await dir.getFileHandle(archivo, { create: true })) as ArchivoConManejador;
  manejador = await entrada.createSyncAccessHandle();
}

function escribir(desde: number, datos: ArrayBuffer): void {
  if (!manejador) throw new Error("El almacén no está abierto.");
  // Un 200 a un Range vuelve a empezar en 0: lo anterior sobra.
  if (desde < manejador.getSize()) manejador.truncate(desde);
  const escritos = manejador.write(datos, { at: desde });
  if (escritos !== datos.byteLength) {
    throw new Error(`Se escribieron ${escritos} de ${datos.byteLength} bytes.`);
  }
  // Si la pestaña se cierra, lo escrito hasta el último bloque sigue en disco.
  manejador.flush();
}

function cerrar(): void {
  manejador?.close();
  manejador = null;
}

async function atender(m: MensajeAlmacen): Promise<void> {
  if (m.tipo === "abrir") await abrir(m.carpeta, m.archivo);
  else if (m.tipo === "escribir") escribir(m.desde, m.datos);
  else cerrar();
}

addEventListener("message", async (evento: MessageEvent<MensajeAlmacen>) => {
  const m = evento.data;
  let respuesta: RespuestaAlmacen;
  try {
    await atender(m);
    respuesta = { id: m.id, ok: true };
  } catch (error) {
    const e = error as DOMException;
    respuesta = { id: m.id, ok: false, nombre: e.name, mensaje: e.message };
  }
  postMessage(respuesta);
});
