import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { estrategia, type Estrategia, type Pedido } from "./estrategia";

const ORIGEN = "https://cocuyo.test";

function pedido(ruta: string, cambios: Partial<Pedido> = {}): Pedido {
  return { url: `${ORIGEN}${ruta}`, metodo: "GET", modo: "cors", range: false, ...cambios };
}

// public/sw.js no pasa por el bundler y lleva su propia copia de la función:
// se prueban las dos con los mismos casos para que no se separen.
function estrategiaDelServiceWorker(): typeof estrategia {
  const fuente = readFileSync(join(process.cwd(), "public", "sw.js"), "utf8");
  const cuerpo = /\/\/ estrategia:inicio\n([\s\S]*?)\/\/ estrategia:fin/.exec(fuente);
  if (!cuerpo) throw new Error("public/sw.js no marca la función estrategia");
  return new Function(`${cuerpo[1]}; return estrategia;`)() as typeof estrategia;
}

const casos: [string, Pedido, Estrategia][] = [
  ["el GGUF de /modelo-local/", pedido("/modelo-local/cocuyo-2b-Q4_K_M.gguf"), "red"],
  ["un GGUF en otra ruta", pedido("/otra/cosa.gguf"), "red"],
  ["un GGUF con parámetros", pedido("/x/modelo.gguf?v=2"), "red"],
  ["un pedido con Range", pedido("/_next/static/chunks/a.js", { range: true }), "red"],
  ["un POST", pedido("/tutor", { metodo: "POST", modo: "navigate" }), "red"],
  ["otro origen", { ...pedido("/"), url: "https://otro.test/_next/static/a.js" }, "red"],
  ["/_next/static/", pedido("/_next/static/chunks/a.js"), "cache-primero"],
  ["/wllama/", pedido("/wllama/wllama.wasm"), "cache-primero"],
  ["una navegación", pedido("/tutor", { modo: "navigate" }), "red-primero"],
  ["una navegación con Range", pedido("/tutor", { modo: "navigate", range: true }), "red"],
  ["el prompt", pedido("/prompt/tutor_system.md"), "red-primero"],
  ["una copia local antigua del prompt", pedido("/prompt-local/tutor_system.md"), "red"],
  ["un pedido RSC", pedido("/tutor?_rsc=abc"), "red"],
];

describe.each([
  ["lib/pwa/estrategia.ts", estrategia],
  ["public/sw.js", estrategiaDelServiceWorker()],
])("estrategia en %s", (_nombre, decidir) => {
  test("el GGUF nunca se guarda", () => {
    expect(decidir(pedido("/modelo-local/cocuyo-2b-Q4_K_M.gguf"), ORIGEN)).toBe("red");
    expect(decidir(pedido("/cualquier/ruta.gguf", { modo: "navigate" }), ORIGEN)).toBe("red");
  });

  test("un pedido con Range nunca se guarda", () => {
    expect(decidir(pedido("/wllama/wllama.wasm", { range: true }), ORIGEN)).toBe("red");
  });

  test("/_next/static/ va a la caché primero", () => {
    expect(decidir(pedido("/_next/static/chunks/a.js"), ORIGEN)).toBe("cache-primero");
  });

  test("una navegación va a la red primero", () => {
    expect(decidir(pedido("/tutor", { modo: "navigate" }), ORIGEN)).toBe("red-primero");
  });

  test.each(casos)("%s", (_caso, p, esperada) => {
    expect(decidir(p, ORIGEN)).toBe(esperada);
  });
});
