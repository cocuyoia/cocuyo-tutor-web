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


test("el tutor cubre las siete áreas de 1.º a 11.º y el contenedor usa el mismo prompt", () => {
  const texto = readFileSync(join(process.cwd(), "public", "prompt", "tutor_system.md"), "utf8").toLowerCase();
  for (const area of [
    "matemáticas", "lenguaje", "ciencias naturales", "ciencias sociales",
    "inglés", "tecnología", "competencias ciudadanas",
  ]) expect(texto).toContain(area);
  expect(texto).toContain("1.º a 11.º");
  expect(readFileSync(join(process.cwd(), "nube", "Dockerfile"), "utf8"))
    .toContain("COPY public/prompt/tutor_system.md");
});

test("el tutor sigue la pregunta, da una pista y usa ejemplos sobre el papel", () => {
  const texto = readFileSync(join(process.cwd(), "public", "prompt", "tutor_system.md"), "utf8").toLowerCase();
  expect(texto).toContain("da primero una pista");
  expect(texto).toContain("sigue la pregunta");
  expect(texto).toContain("no des la respuesta final ni hagas la tarea por el estudiante");
  expect(texto).toContain("contar o dibujar");
  expect(texto).toContain("solo dibujos, esquemas o situaciones sobre el papel");
});
