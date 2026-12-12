// Validación en el servidor de lo que envía el dispositivo del alumno.
// Solo pasan los campos conocidos: un campo extra se rechaza, así ningún
// texto de una conversación llega a la base.

export type Motor = "local" | "nube";

export type Conteo = {
  codigo: string;
  dispositivo: string;
  dia: string;
  motor: Motor;
  turnos: number;
  lecciones: number;
};

export type ResultadoConteo = { ok: true; conteo: Conteo } | { ok: false; campo: string };

const CAMPOS = ["codigo", "dispositivo", "dia", "motor", "turnos", "lecciones"] as const;
const CODIGO = /^[A-HJKMNP-Z2-9]{6}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DIA = /^\d{4}-\d{2}-\d{2}$/;
const DIAS_ATRAS = 30;
const DIAS_ADELANTE = 1;
const MS_DIA = 86_400_000;

export function normalizarCodigo(valor: unknown): string | null {
  if (typeof valor !== "string") return null;
  const codigo = valor.replace(/[\s-]/g, "").toUpperCase();
  return CODIGO.test(codigo) ? codigo : null;
}

function entero(valor: unknown, maximo: number): valor is number {
  return Number.isInteger(valor) && (valor as number) >= 0 && (valor as number) <= maximo;
}

function diaValido(valor: unknown, hoy: Date): valor is string {
  if (typeof valor !== "string" || !DIA.test(valor)) return false;
  const fecha = new Date(`${valor}T00:00:00Z`);
  if (Number.isNaN(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== valor) return false;
  const hoyUtc = Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), hoy.getUTCDate());
  const diferencia = (fecha.getTime() - hoyUtc) / MS_DIA;
  return diferencia >= -DIAS_ATRAS && diferencia <= DIAS_ADELANTE;
}

export function validarConteo(cuerpo: unknown, hoy: Date): ResultadoConteo {
  if (typeof cuerpo !== "object" || cuerpo === null || Array.isArray(cuerpo)) {
    return { ok: false, campo: "cuerpo" };
  }
  const datos = cuerpo as Record<string, unknown>;
  const extra = Object.keys(datos).find((campo) => !(CAMPOS as readonly string[]).includes(campo));
  if (extra !== undefined) return { ok: false, campo: extra };

  const codigo = normalizarCodigo(datos.codigo);
  if (codigo === null) return { ok: false, campo: "codigo" };
  if (typeof datos.dispositivo !== "string" || !UUID.test(datos.dispositivo)) {
    return { ok: false, campo: "dispositivo" };
  }
  if (!diaValido(datos.dia, hoy)) return { ok: false, campo: "dia" };
  if (datos.motor !== "local" && datos.motor !== "nube") return { ok: false, campo: "motor" };
  if (!entero(datos.turnos, 10_000)) return { ok: false, campo: "turnos" };
  if (!entero(datos.lecciones, 1_000)) return { ok: false, campo: "lecciones" };

  return {
    ok: true,
    conteo: {
      codigo,
      dispositivo: datos.dispositivo,
      dia: datos.dia,
      motor: datos.motor,
      turnos: datos.turnos,
      lecciones: datos.lecciones,
    },
  };
}
