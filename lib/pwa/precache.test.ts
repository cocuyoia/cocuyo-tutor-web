import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";
import { listaPrecache } from "./precache";

function proyecto(): string {
  const raiz = mkdtempSync(join(tmpdir(), "precache-"));
  mkdirSync(join(raiz, ".next", "static", "chunks"), { recursive: true });
  mkdirSync(join(raiz, "public", "wllama"), { recursive: true });
  writeFileSync(join(raiz, ".next", "static", "chunks", "a.js"), "");
  writeFileSync(join(raiz, ".next", "static", "b.css"), "");
  writeFileSync(join(raiz, "public", "wllama", "wllama.wasm"), "");
  return raiz;
}

test("lista los archivos de .next/static y public/wllama como rutas públicas", () => {
  expect(listaPrecache(proyecto()).sort()).toEqual([
    "/_next/static/b.css",
    "/_next/static/chunks/a.js",
    "/wllama/wllama.wasm",
  ]);
});

test("falla si falta public/wllama: sin wasm el tutor no abre sin conexión", () => {
  const raiz = mkdtempSync(join(tmpdir(), "precache-"));
  mkdirSync(join(raiz, ".next", "static"), { recursive: true });
  expect(() => listaPrecache(raiz)).toThrow();
});
