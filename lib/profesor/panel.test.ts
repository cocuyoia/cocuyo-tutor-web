import { describe, expect, test } from "vitest";
import { resumirDia, validarNombre, validarTema, type FilaConteo } from "./panel";

const fila = (dispositivo: string, motor: "local" | "nube", turnos: number): FilaConteo =>
  ({ dispositivo_id_aleatorio: dispositivo, motor, turnos });

describe("resumirDia", () => {
  test("sin conteos todo es cero", () => {
    expect(resumirDia([])).toEqual({ equipos: 0, turnos: 0, equiposLocal: 0, equiposNube: 0 });
  });

  test("cuenta cada equipo una vez aunque use los dos motores", () => {
    const resumen = resumirDia([fila("a", "local", 3), fila("a", "nube", 2), fila("b", "local", 1)]);
    expect(resumen).toEqual({ equipos: 2, turnos: 6, equiposLocal: 2, equiposNube: 1 });
  });
});

describe("validarNombre", () => {
  test("acepta un nombre y quita los espacios de los bordes", () => {
    expect(validarNombre("  Salón 3 ")).toEqual({ ok: true, valor: "Salón 3" });
  });

  test("rechaza un nombre vacío o de más de 60 caracteres", () => {
    expect(validarNombre("   ")).toEqual({ ok: false, error: "vacio" });
    expect(validarNombre("x".repeat(61))).toEqual({ ok: false, error: "largo" });
    expect(validarNombre("x".repeat(60)).ok).toBe(true);
  });
});

describe("validarTema", () => {
  test("un tema vacío significa sin tema", () => {
    expect(validarTema("  ")).toEqual({ ok: true, valor: null });
  });

  test("acepta hasta 120 caracteres", () => {
    expect(validarTema(" Fracciones ")).toEqual({ ok: true, valor: "Fracciones" });
    expect(validarTema("x".repeat(120)).ok).toBe(true);
    expect(validarTema("x".repeat(121))).toEqual({ ok: false, error: "largo" });
  });
});
