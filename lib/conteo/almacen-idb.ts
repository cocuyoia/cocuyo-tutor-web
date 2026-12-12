// Almacén de la cola de conteos en IndexedDB. Cada cambio corre en una sola
// transacción readwrite: dos pestañas abiertas no pierden turnos.
import { pendiente, type Almacen, type Clave, type Registro } from "./cola";

const BASE = "cocuyo-conteos";
const CONTEOS = "conteos";
const AJUSTES = "ajustes";

let conexion: Promise<IDBDatabase> | null = null;

// Una sola conexión por pestaña. Si otra pestaña sube la versión de la base,
// esta la cierra para no bloquear la actualización y abre otra en el próximo uso.
function abrir(): Promise<IDBDatabase> {
  conexion ??= new Promise<IDBDatabase>((resolver, rechazar) => {
    const pedido = indexedDB.open(BASE, 2);
    // La versión 1 guardaba los conteos sin el código del aula; esos conteos
    // no tienen destino seguro y se descartan.
    pedido.onupgradeneeded = (evento) => {
      const base = pedido.result;
      if (base.objectStoreNames.contains(CONTEOS)) base.deleteObjectStore(CONTEOS);
      base.createObjectStore(CONTEOS, { keyPath: ["codigo", "dia", "motor"] });
      if (evento.oldVersion < 1) base.createObjectStore(AJUSTES);
    };
    pedido.onsuccess = () => {
      pedido.result.onversionchange = () => {
        pedido.result.close();
        conexion = null;
      };
      resolver(pedido.result);
    };
    pedido.onerror = () => rechazar(pedido.error);
    pedido.onblocked = () => rechazar(new Error("Otra pestaña bloquea la base de conteos"));
  }).catch((error) => {
    conexion = null;
    throw error;
  });
  return conexion;
}

function enTransaccion<T>(
  base: IDBDatabase,
  almacen: string,
  modo: IDBTransactionMode,
  trabajo: (tienda: IDBObjectStore) => IDBRequest<T> | void,
): Promise<T | undefined> {
  return new Promise((resolver, rechazar) => {
    const transaccion = base.transaction(almacen, modo);
    const pedido = trabajo(transaccion.objectStore(almacen));
    transaccion.oncomplete = () => resolver(pedido ? pedido.result : undefined);
    transaccion.onerror = () => rechazar(transaccion.error);
    transaccion.onabort = () => rechazar(transaccion.error);
  });
}

// Lee y escribe la misma fila dentro de una transacción.
const llave = ({ codigo, dia, motor }: Clave) => [codigo, dia, motor];

function actualizar(base: IDBDatabase, clave: Clave, cambio: (r: Registro | undefined) => Registro | null) {
  return enTransaccion(base, CONTEOS, "readwrite", (tienda) => {
    const lectura = tienda.get(llave(clave));
    lectura.onsuccess = () => {
      const nuevo = cambio(lectura.result as Registro | undefined);
      if (nuevo) tienda.put(nuevo);
    };
  });
}

export async function almacenIdb(): Promise<Almacen> {
  await abrir();
  return {
    async sumarTurno(clave) {
      await actualizar(await abrir(), clave, (r) => {
        const { codigo, dia, motor } = clave;
        const actual = r ?? { codigo, dia, motor, turnos: 0, lecciones: 0, enviadoTurnos: 0, enviadoLecciones: 0 };
        return { ...actual, turnos: actual.turnos + 1 };
      });
    },
    async registros() {
      return ((await enTransaccion(await abrir(), CONTEOS, "readonly", (t) => t.getAll())) ?? []) as Registro[];
    },
    async marcarEnviado(clave, turnos, lecciones) {
      await actualizar(await abrir(), clave, (r) => r === undefined ? null : {
        ...r,
        enviadoTurnos: Math.max(r.enviadoTurnos, turnos),
        enviadoLecciones: Math.max(r.enviadoLecciones, lecciones),
      });
    },
    async borrar(clave) {
      await enTransaccion(await abrir(), CONTEOS, "readwrite", (t) => { t.delete(llave(clave)); });
    },
    async borrarSiEnviado(clave) {
      await enTransaccion(await abrir(), CONTEOS, "readwrite", (tienda) => {
        const lectura = tienda.get(llave(clave));
        lectura.onsuccess = () => {
          const r = lectura.result as Registro | undefined;
          if (r && !pendiente(r)) tienda.delete(llave(clave));
        };
      });
    },
  };
}

/** Lee un ajuste; si no existe, guarda el valor de `crear` y lo devuelve. */
export async function ajuste(clave: string, crear?: () => string): Promise<string | null> {
  const base = await abrir();
  let valor: string | null = null;
  // Lee y crea en la misma transacción: dos pestañas no crean dos valores.
  await enTransaccion(base, AJUSTES, crear ? "readwrite" : "readonly", (tienda) => {
    const lectura = tienda.get(clave);
    lectura.onsuccess = () => {
      valor = (lectura.result as string | undefined) ?? null;
      if (valor === null && crear) {
        valor = crear();
        tienda.put(valor, clave);
      }
    };
  });
  return valor;
}

export async function guardarAjuste(clave: string, valor: string): Promise<void> {
  const base = await abrir();
  await enTransaccion(base, AJUSTES, "readwrite", (t) => { t.put(valor, clave); });
}
