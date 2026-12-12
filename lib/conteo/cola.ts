// Cola de conteos anónimos del dispositivo. Guarda totales acumulados por aula,
// día y motor, nunca texto. Cada aula recibe solo los turnos hechos con su
// código. El servidor guarda el mayor valor recibido, así que
// reenviar un total es seguro: la cola solo evita reenviar lo ya confirmado.
export type Motor = "local" | "nube";

export type Clave = { codigo: string; dia: string; motor: Motor };

export type Registro = Clave & {
  turnos: number;
  lecciones: number;
  enviadoTurnos: number;
  enviadoLecciones: number;
};

export interface Almacen {
  /** Suma un turno en una sola transacción, para que dos pestañas no pisen la cuenta. */
  sumarTurno(clave: Clave): Promise<void>;
  registros(): Promise<Registro[]>;
  /** Sube los valores enviados sin bajarlos nunca. */
  marcarEnviado(clave: Clave, turnos: number, lecciones: number): Promise<void>;
  borrar(clave: Clave): Promise<void>;
  /** Borra el registro solo si no tiene nada pendiente, en la misma transacción. */
  borrarSiEnviado(clave: Clave): Promise<void>;
}

export type EstadoSincronizacion = "al_dia" | "sin_conexion" | "aula_no_existe" | "tope_aula" | "error";

// Una red escolar lenta puede dejar un envío colgado; sin límite, la vuelta
// retiene el candado y ninguna pestaña sincroniza.
const LIMITE_ENVIO_MS = 15_000;

type Fetch = (url: string, init: RequestInit) => Promise<Response>;

/** `codigo` es el aula activa: solo su 404 detiene la vuelta. */
type Pedido = { almacen: Almacen; codigo: string; dispositivo: string; hoy: string; fetch: Fetch };

export const pendiente = (r: Registro) => r.turnos > r.enviadoTurnos || r.lecciones > r.enviadoLecciones;

/** Fecha local del dispositivo en formato YYYY-MM-DD. */
export function diaLocal(fecha: Date): string {
  const dos = (n: number) => String(n).padStart(2, "0");
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;
}

async function esTopeDispositivos(respuesta: Response): Promise<boolean> {
  try {
    const cuerpo = (await respuesta.json()) as { error?: { code?: unknown } } | null;
    return cuerpo?.error?.code === "DEMASIADOS_DISPOSITIVOS";
  } catch {
    return false;
  }
}

export async function sincronizar({ almacen, codigo, dispositivo, hoy, fetch }: Pedido): Promise<EstadoSincronizacion> {
  let huboTope = false;
  for (const r of await almacen.registros()) {
    if (!pendiente(r)) {
      if (r.dia < hoy) await almacen.borrarSiEnviado(r);
      continue;
    }
    const { dia, motor, turnos, lecciones } = r;
    const clave = { codigo: r.codigo, dia, motor };
    let respuesta: Response;
    try {
      respuesta = await fetch("/api/v1/conteos", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ codigo: r.codigo, dispositivo, dia, motor, turnos, lecciones }),
        signal: AbortSignal.timeout(LIMITE_ENVIO_MS),
      });
    } catch {
      return "sin_conexion";
    }
    if (respuesta.ok) {
      await almacen.marcarEnviado(clave, turnos, lecciones);
      if (dia < hoy) await almacen.borrarSiEnviado(clave);
    } else if (respuesta.status === 404 && r.codigo === codigo) {
      return "aula_no_existe";
    } else if (respuesta.status === 404) {
      // Un aula anterior del alumno ya no existe: sus turnos no tienen destino.
      await almacen.borrar(clave);
    } else if (respuesta.status === 400) {
      // El servidor nunca aceptará este registro (por ejemplo, un día fuera de
      // la ventana). Guardarlo solo lo reenviaría en cada sincronización.
      console.error("Conteo rechazado por el servidor; se descarta", { dia, motor, status: 400 });
      await almacen.borrar(clave);
    } else if (respuesta.status === 429) {
      // Con DEMASIADOS_DISPOSITIVOS el aula ya no acepta este equipo ese día:
      // reenviar el registro nunca llegaría, así que se descarta. Los demás
      // días siguen.
      if (await esTopeDispositivos(respuesta)) await almacen.borrar(clave);
      huboTope ||= r.codigo === codigo;
    } else {
      return "error";
    }
  }
  return huboTope ? "tope_aula" : "al_dia";
}
