import type { Turno } from "../motor/nube";
import { AREAS, type Area } from "./areas";
import catalogo from "./catalogo.json";

export { AREAS, areaDeEnlace } from "./areas";

export type ContextoCurricular = { area: Area | null; grado: number | null; tema: string | null };

export const SIN_CONTEXTO: ContextoCurricular = { area: null, grado: null, tema: null };

export function gradosDe(area: Area) {
  const grados = new Set<number>();
  for (const nodo of catalogo) {
    if (nodo.area !== area) continue;
    for (let grado = nodo.grado_min; grado <= nodo.grado_max; grado++) grados.add(grado);
  }
  return [...grados].sort((a, b) => a - b);
}

export function temasDe(area: Area, grado: number) {
  return catalogo.filter((nodo) => nodo.area === area && nodo.grado_min <= grado && grado <= nodo.grado_max);
}

export function proponerContexto(area: string | null, grado: number | null, tema: string | null): ContextoCurricular {
  const valida = AREAS.find(({ id }) => id === area)?.id;
  if (!valida) return SIN_CONTEXTO;
  if (grado === null) return { area: valida, grado: null, tema: null };
  const opciones = temasDe(valida, grado);
  if (opciones.length === 0 || !Number.isInteger(grado)) return { area: valida, grado: null, tema: null };
  return { area: valida, grado, tema: opciones.find(({ id }) => id === tema)?.id ?? null };
}

export function prefijoCurricular(valor: ContextoCurricular) {
  const { area, grado, tema } = valor;
  if (!area) return "";
  const nombre = AREAS.find(({ id }) => id === area)?.es;
  const titulo = tema && grado !== null ? temasDe(area, grado).find(({ id }) => id === tema)?.titulo : undefined;
  const partes = [`Área: ${nombre}.`];
  if (grado !== null) partes.push(`Grado: ${grado}.`);
  if (titulo) partes.push(`Tema: ${titulo}.`);
  return `${partes.join(" ")}\n`;
}

export function turnosDelContexto(historial: readonly Turno[], desde: number, valor: ContextoCurricular) {
  const prefijo = prefijoCurricular(valor);
  return historial.slice(desde).map(({ rol, texto }) => ({ rol, texto: rol === "user" ? `${prefijo}${texto}` : texto }));
}
