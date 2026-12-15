import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const SHA256_RUTA = "59fd3aeeb64c0c78a0b984eebea1b038f172589b0da1d722c58b83dccf9a4b18";
const ruta = process.argv[2];
if (!ruta || process.argv.length !== 3) {
  throw new Error("Uso: node scripts/exportar-curriculo.mjs <ruta.json de cocuyo-app>");
}
const original = readFileSync(ruta);
if (createHash("sha256").update(original).digest("hex") !== SHA256_RUTA) {
  throw new Error("El archivo ruta.json no coincide con la huella validada del catálogo de Cocuyo.");
}
const { nodos } = JSON.parse(original.toString("utf8"));
const filas = nodos.map(({ id, area, grado_min, grado_max, titulo }) =>
  `  ${JSON.stringify({ id, area, grado_min, grado_max, titulo })}`);
writeFileSync(new URL("../lib/curriculo/catalogo.json", import.meta.url), `[\n${filas.join(",\n")}\n]\n`);
