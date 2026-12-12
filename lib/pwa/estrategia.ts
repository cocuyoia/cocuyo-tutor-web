export type Estrategia = "cache-primero" | "red-primero" | "red";

export type Pedido = { url: string; metodo: string; modo: string; range: boolean };

// Debe coincidir con la copia de public/sw.js, que se sirve tal cual sin
// pasar por el bundler. estrategia.test.ts prueba las dos.
export function estrategia(pedido: Pedido, origen: string): Estrategia {
  const url = new URL(pedido.url);
  // El GGUF pesa más de 1 GB y ya vive en OPFS; un Range es una parte de un
  // archivo y no sirve como respuesta guardada.
  if (pedido.metodo !== "GET" || pedido.range || url.origin !== origen) return "red";
  if (url.pathname.startsWith("/modelo-local/") || url.pathname.endsWith(".gguf")) return "red";
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/wllama/")) {
    return "cache-primero";
  }
  if (pedido.modo === "navigate" || url.pathname.startsWith("/prompt/")) return "red-primero";
  return "red";
}
