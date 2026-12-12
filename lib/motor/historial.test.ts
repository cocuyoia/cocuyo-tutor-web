import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { MAX_CARACTERES_TOTAL, MAX_TURNOS, recortarHistorial } from "./historial";
import type { Turno } from "./nube";

function turnos(n: number, largo = 10): Turno[] {
  return Array.from({ length: n }, (_, i) => ({
    rol: i % 2 === 0 ? "user" : "assistant",
    texto: `${i}`.padEnd(largo, "x"),
  }));
}

function constanteDelHandler(nombre: string): number {
  const fuente = readFileSync(join(process.cwd(), "nube", "handler.py"), "utf8");
  const valor = new RegExp(`^${nombre} = (\\d+)`, "m").exec(fuente);
  if (!valor) throw new Error(`nube/handler.py no define ${nombre}`);
  return Number(valor[1]);
}

describe("recortarHistorial", () => {
  test("usa los mismos topes que nube/handler.py", () => {
    expect(MAX_TURNOS).toBe(constanteDelHandler("MAX_TURNOS"));
    expect(MAX_CARACTERES_TOTAL).toBe(constanteDelHandler("MAX_CARACTERES_TOTAL"));
  });

  test("un historial corto pasa entero", () => {
    const historial = turnos(5);
    expect(recortarHistorial(historial)).toEqual(historial);
  });

  test("conserva solo los turnos más recientes hasta el tope de turnos", () => {
    const historial = turnos(401);
    const recortado = recortarHistorial(historial);
    expect(recortado).toHaveLength(MAX_TURNOS);
    expect(recortado).toEqual(historial.slice(-MAX_TURNOS));
    expect(recortado.at(-1)).toBe(historial.at(-1));
  });

  test("conserva solo los turnos recientes que caben en el tope de caracteres", () => {
    const historial = turnos(21, 1000);
    const recortado = recortarHistorial(historial);
    expect(recortado).toEqual(historial.slice(-12));
    expect(recortado.reduce((suma, t) => suma + t.texto.length, 0)).toBeLessThanOrEqual(MAX_CARACTERES_TOTAL);
  });

  test("termina siempre con el turno actual del alumno", () => {
    const historial = [...turnos(100, 300), { rol: "user", texto: "¿Cuánto es 3/4 + 1/4?" } as Turno];
    const recortado = recortarHistorial(historial);
    expect(recortado.at(-1)).toEqual({ rol: "user", texto: "¿Cuánto es 3/4 + 1/4?" });
  });

  test("no cambia el historial recibido", () => {
    const historial = turnos(60);
    const copia = structuredClone(historial);
    recortarHistorial(historial);
    expect(historial).toEqual(copia);
  });
});
