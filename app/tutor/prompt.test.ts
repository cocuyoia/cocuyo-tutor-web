import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

// El modelo de 2B corre en la CPU del navegador: cada palabra del prompt se
// evalúa antes del primer token, por eso el prompt público se mantiene corto.
test("public/prompt/tutor_system.md existe, no está vacío y tiene menos de 200 palabras", () => {
  const texto = readFileSync(join(process.cwd(), "public", "prompt", "tutor_system.md"), "utf8");
  const palabras = texto.split(/\s+/).filter(Boolean);
  expect(palabras.length).toBeGreaterThan(0);
  expect(palabras.length).toBeLessThan(200);
});
