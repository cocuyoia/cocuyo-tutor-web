import { afterEach, describe, expect, it, vi } from "vitest";
import { consultarEstadoSinConexion } from "./sin-conexion";

function preparar(controlada: boolean, rutas: string[]) {
  const caches = { match: async (ruta: string) => rutas.includes(ruta) ? new Response() : undefined };
  vi.stubGlobal("navigator", { serviceWorker: { controller: controlada ? {} : null } });
  vi.stubGlobal("window", { caches });
  vi.stubGlobal("caches", caches);
}

describe("Preparación del tutor sin conexión", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("espera el control de la página, la ruta y el prompt", async () => {
    const prompt = "/prompt/tutor_system.md";
    preparar(false, ["/tutor", prompt]);
    expect(await consultarEstadoSinConexion()).toBe("preparando");
    preparar(true, ["/tutor"]);
    expect(await consultarEstadoSinConexion()).toBe("preparando");
    preparar(true, ["/tutor", prompt]);
    expect(await consultarEstadoSinConexion()).toBe("lista");
  });

  it("indica cuándo falta el soporte del navegador", async () => {
    vi.stubGlobal("navigator", {});
    expect(await consultarEstadoSinConexion()).toBe("sin-soporte");
  });
});
