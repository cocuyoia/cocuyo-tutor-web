import type { Turno } from "./nube";

// Los mismos topes que nube/handler.py: con ellos los turnos caben en un
// contexto de 8192 tokens junto al prompt y los 512 tokens de salida, y la
// nube nunca recibe más turnos de los que acepta.
export const MAX_TURNOS = 40;
export const MAX_CARACTERES_TURNO = 2000;
export const MAX_CARACTERES_TOTAL = 12000;

// Devuelve los turnos más recientes que caben en los topes, en el orden
// original. El último turno es el del alumno y siempre queda.
export function recortarHistorial<T extends Turno>(historial: T[]): T[] {
  const elegidos: T[] = [];
  let total = 0;
  for (let i = historial.length - 1; i >= 0; i--) {
    const largo = historial[i].texto.length;
    if (elegidos.length === MAX_TURNOS || (elegidos.length > 0 && total + largo > MAX_CARACTERES_TOTAL)) break;
    elegidos.push(historial[i]);
    total += largo;
  }
  return elegidos.reverse();
}
