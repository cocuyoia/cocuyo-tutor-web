// Debe coincidir con la copia de public/sw.js, que se sirve tal cual sin
// pasar por el bundler. version.test.ts prueba las dos.
// Cada build registra /sw.js?v=<id>: la caché lleva el id para que un build
// nuevo guarde sus archivos aparte. `activate` conserva la caché del build
// anterior y borra las más viejas.
export function nombreCache(busqueda: string): string {
  const version = new URLSearchParams(busqueda).get("v");
  if (!version) throw new Error("Falta la versión: registra el service worker como /sw.js?v=<id>");
  return `cocuyo-${version}`;
}
