import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { nombreCache } from "./version";

// public/sw.js no pasa por el bundler y lleva su propia copia de la función:
// se prueban las dos con los mismos casos para que no se separen.
function nombreCacheDelServiceWorker(): typeof nombreCache {
  const fuente = readFileSync(join(process.cwd(), "public", "sw.js"), "utf8");
  const cuerpo = /\/\/ nombreCache:inicio\n([\s\S]*?)\/\/ nombreCache:fin/.exec(fuente);
  if (!cuerpo) throw new Error("public/sw.js no marca la función nombreCache");
  return new Function(`${cuerpo[1]}; return nombreCache;`)() as typeof nombreCache;
}

describe.each([
  ["lib/pwa/version.ts", nombreCache],
  ["public/sw.js", nombreCacheDelServiceWorker()],
])("nombreCache en %s", (_nombre, nombrar) => {
  test("usa la versión de ?v=", () => {
    expect(nombrar("?v=mf3k2a-1a2b3c4d")).toBe("cocuyo-mf3k2a-1a2b3c4d");
  });

  test("ignora otros parámetros", () => {
    expect(nombrar("?x=1&v=abc&y=2")).toBe("cocuyo-abc");
  });

  test.each([
    ["sin consulta", ""],
    ["sin v", "?x=1"],
    ["con v vacío", "?v="],
  ])("falla %s", (_caso, busqueda) => {
    expect(() => nombrar(busqueda)).toThrow(/sw\.js\?v=/);
  });
});
