// Lógica pura del panel del profesor: resume los conteos de un día y valida
// lo que el profesor escribe. La base repite los límites con sus CHECK.

export type FilaConteo = {
  dispositivo_id_aleatorio: string;
  motor: "local" | "nube";
  turnos: number;
};

export type ResumenDia = {
  equipos: number;
  turnos: number;
  equiposLocal: number;
  equiposNube: number;
};

export function resumirDia(filas: FilaConteo[]): ResumenDia {
  const todos = new Set<string>();
  const local = new Set<string>();
  const nube = new Set<string>();
  let turnos = 0;
  for (const fila of filas) {
    todos.add(fila.dispositivo_id_aleatorio);
    (fila.motor === "local" ? local : nube).add(fila.dispositivo_id_aleatorio);
    turnos += fila.turnos;
  }
  return { equipos: todos.size, turnos, equiposLocal: local.size, equiposNube: nube.size };
}

type Validacion<T> = { ok: true; valor: T } | { ok: false; error: "vacio" | "largo" };

export const NOMBRE_MAX = 60;
export const TEMA_MAX = 120;

export function validarNombre(texto: string): Validacion<string> {
  const valor = texto.trim();
  if (valor.length === 0) return { ok: false, error: "vacio" };
  if (valor.length > NOMBRE_MAX) return { ok: false, error: "largo" };
  return { ok: true, valor };
}

export function validarTema(texto: string): Validacion<string | null> {
  const valor = texto.trim();
  if (valor.length > TEMA_MAX) return { ok: false, error: "largo" };
  return { ok: true, valor: valor.length === 0 ? null : valor };
}
