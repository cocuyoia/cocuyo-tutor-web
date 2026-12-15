import { afterEach, describe, expect, it, vi } from "vitest";
import { guardarIdioma } from "./idioma";

describe("Idioma de la interfaz", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("permite cambiar el idioma aunque el navegador bloquee el almacenamiento local", () => {
    vi.stubGlobal("localStorage", {
      setItem() {
        throw new DOMException("Storage blocked", "SecurityError");
      },
    });
    expect(() => guardarIdioma("en")).not.toThrow();
    expect(() => guardarIdioma("es")).not.toThrow();
  });
});
