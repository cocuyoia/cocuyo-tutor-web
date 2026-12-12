import { describe, expect, test } from "vitest";
import { normalizarCodigo, validarConteo } from "./validar";

const HOY = new Date("2026-12-11T15:00:00Z");

const valido = {
  codigo: "ab3k9z",
  dispositivo: "0b6f3c1e-8a2d-4f7b-9c1e-2d3f4a5b6c7d",
  dia: "2026-12-11",
  motor: "local",
  turnos: 12,
  lecciones: 2,
};

describe("normalizarCodigo", () => {
  test("acepta minúsculas, espacios y guiones al dictar el código", () => {
    expect(normalizarCodigo(" ab3-k9z ")).toBe("AB3K9Z");
  });

  test("rechaza letras que el código no usa", () => {
    expect(normalizarCodigo("AB0K9Z")).toBeNull();
    expect(normalizarCodigo("ABIK9Z")).toBeNull();
  });

  test("rechaza un largo distinto de 6", () => {
    expect(normalizarCodigo("AB3K9")).toBeNull();
    expect(normalizarCodigo("AB3K9ZZ")).toBeNull();
    expect(normalizarCodigo(42)).toBeNull();
  });
});

describe("validarConteo", () => {
  test("acepta un conteo bien formado y normaliza el código", () => {
    expect(validarConteo(valido, HOY)).toEqual({
      ok: true,
      conteo: { ...valido, codigo: "AB3K9Z" },
    });
  });

  test("rechaza cualquier campo extra, para que ningún texto llegue a la base", () => {
    expect(validarConteo({ ...valido, texto: "hola" }, HOY)).toEqual({ ok: false, campo: "texto" });
  });

  test("rechaza un cuerpo que no es un objeto", () => {
    expect(validarConteo(null, HOY).ok).toBe(false);
    expect(validarConteo([valido], HOY).ok).toBe(false);
    expect(validarConteo("x", HOY).ok).toBe(false);
  });

  test("exige un identificador de dispositivo con forma de UUID", () => {
    expect(validarConteo({ ...valido, dispositivo: "nombre-del-niño" }, HOY)).toEqual({
      ok: false,
      campo: "dispositivo",
    });
  });

  test("solo acepta los motores local y nube", () => {
    expect(validarConteo({ ...valido, motor: "otro" }, HOY)).toEqual({ ok: false, campo: "motor" });
  });

  test("exige enteros dentro de los topes", () => {
    expect(validarConteo({ ...valido, turnos: -1 }, HOY)).toEqual({ ok: false, campo: "turnos" });
    expect(validarConteo({ ...valido, turnos: 1.5 }, HOY)).toEqual({ ok: false, campo: "turnos" });
    expect(validarConteo({ ...valido, turnos: 10001 }, HOY)).toEqual({ ok: false, campo: "turnos" });
    expect(validarConteo({ ...valido, lecciones: 1001 }, HOY)).toEqual({ ok: false, campo: "lecciones" });
    expect(validarConteo({ ...valido, lecciones: "2" }, HOY)).toEqual({ ok: false, campo: "lecciones" });
  });

  test("acepta días de los últimos 30 y hasta 1 día adelante por la zona horaria", () => {
    expect(validarConteo({ ...valido, dia: "2026-11-11" }, HOY).ok).toBe(true);
    expect(validarConteo({ ...valido, dia: "2026-12-12" }, HOY).ok).toBe(true);
  });

  test("rechaza un día fuera de la ventana, por un reloj del dispositivo errado", () => {
    expect(validarConteo({ ...valido, dia: "2026-11-10" }, HOY)).toEqual({ ok: false, campo: "dia" });
    expect(validarConteo({ ...valido, dia: "2026-12-13" }, HOY)).toEqual({ ok: false, campo: "dia" });
  });

  test("rechaza un día que no existe en el calendario", () => {
    expect(validarConteo({ ...valido, dia: "2026-02-30" }, HOY)).toEqual({ ok: false, campo: "dia" });
    expect(validarConteo({ ...valido, dia: "11/12/2026" }, HOY)).toEqual({ ok: false, campo: "dia" });
  });

  test("rechaza un código mal formado", () => {
    expect(validarConteo({ ...valido, codigo: "XX" }, HOY)).toEqual({ ok: false, campo: "codigo" });
  });
});
