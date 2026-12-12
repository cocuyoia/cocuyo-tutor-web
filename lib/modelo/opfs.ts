import type { AlmacenModelo, MarcaModelo } from "./almacen";

const CARPETA = "cocuyo-modelo";
const ARCHIVO = "modelo.gguf";
const MARCA = "marca.json";

async function carpeta(): Promise<FileSystemDirectoryHandle> {
  const raiz = await navigator.storage.getDirectory();
  return raiz.getDirectoryHandle(CARPETA, { create: true });
}

async function manejador(nombre: string): Promise<FileSystemFileHandle> {
  return (await carpeta()).getFileHandle(nombre, { create: true });
}

// Un manejador síncrono abierto bloquea el archivo: otra pestaña no puede
// escribirlo ni borrarlo mientras tanto.
function errorDeBloqueo(nombre: string, mensaje: string): Error {
  return nombre === "NoModificationAllowedError"
    ? new Error("El tutor se está descargando en otra pestaña. Ciérrala o espera a que termine.")
    : new DOMException(mensaje, nombre);
}

async function borrarSiExiste(nombre: string): Promise<void> {
  try {
    await (await carpeta()).removeEntry(nombre);
  } catch (error) {
    const e = error as DOMException;
    if (e.name !== "NotFoundError") throw errorDeBloqueo(e.name, e.message);
  }
}

export type MensajeAlmacen = { id: number } & (
  | { tipo: "abrir"; carpeta: string; archivo: string }
  | { tipo: "escribir"; desde: number; datos: ArrayBuffer }
  | { tipo: "cerrar" }
);

export type RespuestaAlmacen =
  | { id: number; ok: true }
  | { id: number; ok: false; nombre: string; mensaje: string };

type Pendiente = { resolver: () => void; rechazar: (error: Error) => void };

// Habla con almacen.worker.ts, el único sitio donde existe el manejador
// síncrono. El worker vive solo mientras el archivo está abierto.
function escritorEnWorker() {
  let worker: Worker | null = null;
  let siguiente = 0;
  const pendientes = new Map<number, Pendiente>();

  const rechazarTodo = (error: Error) => {
    for (const p of pendientes.values()) p.rechazar(error);
    pendientes.clear();
  };

  const crear = () => {
    const w = new Worker(new URL("./almacen.worker.ts", import.meta.url), { type: "module" });
    w.onmessage = ({ data }: MessageEvent<RespuestaAlmacen>) => {
      const p = pendientes.get(data.id);
      pendientes.delete(data.id);
      if (data.ok) p?.resolver();
      else p?.rechazar(errorDeBloqueo(data.nombre, data.mensaje));
    };
    w.onerror = (evento) => {
      evento.preventDefault();
      rechazarTodo(new Error(`El worker del almacén falló: ${evento.message}`));
    };
    return w;
  };

  type SinId<T> = T extends unknown ? Omit<T, "id"> : never;
  const pedir = (w: Worker, mensaje: SinId<MensajeAlmacen>, transferir: Transferable[] = []) =>
    new Promise<void>((resolver, rechazar) => {
      const id = siguiente++;
      pendientes.set(id, { resolver, rechazar });
      w.postMessage({ ...mensaje, id }, transferir);
    });

  return {
    async escribir(desde: number, datos: Uint8Array) {
      if (!worker) {
        worker = crear();
        try {
          await pedir(worker, { tipo: "abrir", carpeta: CARPETA, archivo: ARCHIVO });
        } catch (error) {
          worker.terminate();
          worker = null;
          throw error;
        }
      }
      // La descarga reutiliza su búfer para el bloque siguiente: se transfiere
      // una copia para no dejarlo vacío.
      const copia = datos.slice().buffer;
      await pedir(worker, { tipo: "escribir", desde, datos: copia }, [copia]);
    },
    async cerrar() {
      if (!worker) return;
      const w = worker;
      worker = null;
      try {
        await pedir(w, { tipo: "cerrar" });
      } finally {
        w.terminate();
      }
    },
  };
}

export function almacenOpfs(): AlmacenModelo {
  const escritor = escritorEnWorker();
  return {
    async tamaño() {
      return (await (await manejador(ARCHIVO)).getFile()).size;
    },
    escribir: escritor.escribir,
    cerrar: escritor.cerrar,
    async archivo() {
      return (await manejador(ARCHIVO)).getFile();
    },
    async borrar() {
      await borrarSiExiste(MARCA);
      await borrarSiExiste(ARCHIVO);
    },
    async leerMarca() {
      const texto = await (await (await manejador(MARCA)).getFile()).text();
      return texto === "" ? null : (JSON.parse(texto) as MarcaModelo);
    },
    async guardarMarca(marca) {
      const escritor = await (await manejador(MARCA)).createWritable();
      await escritor.write(JSON.stringify(marca));
      await escritor.close();
    },
  };
}
