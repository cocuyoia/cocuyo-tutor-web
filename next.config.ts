import { randomBytes } from "node:crypto";
import type { NextConfig } from "next";

// El id existe antes de compilar: el cliente lo recibe inlinado y registra
// /sw.js?v=<id>, y Next lo usa como build id. Next puede cargar esta
// configuración en más de un proceso; los hijos heredan process.env, así que
// el primero que la carga fija el id para todo el build.
process.env.COCUYO_VERSION_BUILD ??= `${Date.now().toString(36)}-${randomBytes(4).toString("hex")}`;
const VERSION_BUILD = process.env.COCUYO_VERSION_BUILD;

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  generateBuildId: () => VERSION_BUILD,
  // La clave publicable solo da el rol anon o el del profesor con sesión; la
  // RLS de cada tabla protege los datos. Nada que salte la RLS va aquí.
  env: {
    COCUYO_VERSION_BUILD: VERSION_BUILD,
    AMPLIFY_BACKEND_URL: process.env.AMPLIFY_BACKEND_URL,
    AMPLIFY_BACKEND_PUBLISHABLE_KEY: process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
  },
  partialPrefetching: true,
  // wllama's multithreaded mode needs SharedArrayBuffer, which browsers only
  // expose on cross-origin isolated pages.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Cross-Origin-Embedder-Policy", value: "require-corp" },
        ],
      },
    ];
  },
};

export default nextConfig;
