// La página se sirve con COEP require-corp: el wasm de wllama debe salir de
// este mismo origen. Copiarlo desde node_modules lo mantiene en la misma
// versión que el paquete instalado.
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const raiz = dirname(require.resolve("@wllama/wllama/package.json"));
const destino = join(process.cwd(), "public", "wllama");
mkdirSync(destino, { recursive: true });
copyFileSync(join(raiz, "esm", "wasm", "wllama.wasm"), join(destino, "wllama.wasm"));
