// Lista de archivos que el service worker guarda al instalarse. /tutor carga
// wllama y el worker del almacén solo al preparar el tutor: sin esta lista,
// esos trozos no estarían guardados la primera vez sin conexión.
import { readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";

function archivos(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((e) => e.isFile())
    .map((e) => relative(dir, join(e.parentPath, e.name)).split(sep).join("/"));
}

export function listaPrecache(raiz: string): string[] {
  return [
    ...archivos(join(raiz, ".next", "static")).map((r) => `/_next/static/${r}`),
    ...archivos(join(raiz, "public", "wllama")).map((r) => `/wllama/${r}`),
  ];
}
