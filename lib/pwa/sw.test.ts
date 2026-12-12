import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test, vi } from "vitest";

const ORIGEN = "https://cocuyo.test";

// Caché en memoria con el comportamiento de la Cache API que usa sw.js:
// keys() devuelve los nombres en orden de creación.
class CacheFalsa {
  filas = new Map<string, Response>();
  async match(pedido: Request | string, opciones?: { ignoreSearch?: boolean }) {
    const url = new URL(typeof pedido === "string" ? pedido : pedido.url, ORIGEN);
    for (const [guardada, respuesta] of this.filas) {
      const otra = new URL(guardada);
      const igual = opciones?.ignoreSearch ? otra.origin + otra.pathname === url.origin + url.pathname : otra.href === url.href;
      if (igual) return respuesta.clone();
    }
    return undefined;
  }
  async put(pedido: Request | string, respuesta: Response) {
    this.filas.set(new URL(typeof pedido === "string" ? pedido : pedido.url, ORIGEN).href, respuesta);
  }
}

class CachesFalsas {
  mapa = new Map<string, CacheFalsa>();
  async keys() {
    return [...this.mapa.keys()];
  }
  async open(nombre: string) {
    if (!this.mapa.has(nombre)) this.mapa.set(nombre, new CacheFalsa());
    return this.mapa.get(nombre)!;
  }
  async delete(nombre: string) {
    return this.mapa.delete(nombre);
  }
  async guardar(nombre: string, ruta: string, cuerpo: string) {
    await (await this.open(nombre)).put(`${ORIGEN}${ruta}`, new Response(cuerpo));
  }
}

type Manejadores = Record<string, (evento: unknown) => void>;

function cargarServiceWorker(version: string, caches: CachesFalsas, fetch: typeof globalThis.fetch): Manejadores {
  const manejadores: Manejadores = {};
  const self = {
    location: { search: `?v=${version}`, origin: ORIGEN },
    addEventListener: (tipo: string, f: (evento: unknown) => void) => (manejadores[tipo] = f),
    skipWaiting: async () => {},
    clients: { claim: async () => {} },
  };
  const fuente = readFileSync(join(process.cwd(), "public", "sw.js"), "utf8");
  new Function("self", "caches", "fetch", fuente)(self, caches, fetch);
  return manejadores;
}

async function activar(manejadores: Manejadores) {
  let espera: Promise<unknown> = Promise.resolve();
  manejadores.activate({ waitUntil: (p: Promise<unknown>) => (espera = p) });
  await espera;
}

async function pedir(manejadores: Manejadores, ruta: string, modo: RequestMode = "cors"): Promise<Response> {
  let respuesta: Promise<Response> | undefined;
  const request = { url: `${ORIGEN}${ruta}`, method: "GET", mode: modo, headers: new Headers() };
  manejadores.fetch({ request, respondWith: (p: Promise<Response>) => (respuesta = p) });
  if (!respuesta) throw new Error(`sw.js no respondió ${ruta}`);
  return respuesta;
}

const sinRed = () => vi.fn<typeof globalThis.fetch>(async () => { throw new TypeError("Failed to fetch"); });

describe("public/sw.js", () => {
  test("al activarse conserva la caché actual y la anterior, y borra las más viejas", async () => {
    const caches = new CachesFalsas();
    for (const nombre of ["cocuyo-a", "cocuyo-b", "otra", "cocuyo-c"]) await caches.open(nombre);
    await activar(cargarServiceWorker("c", caches, sinRed()));
    expect(await caches.keys()).toEqual(["cocuyo-b", "cocuyo-c"]);
  });

  test("una pestaña del build anterior encuentra sus trozos sin ir a la red", async () => {
    const caches = new CachesFalsas();
    await caches.guardar("cocuyo-b", "/_next/static/chunks/viejo.js", "viejo");
    await caches.open("cocuyo-c");
    const fetch = sinRed();
    const sw = cargarServiceWorker("c", caches, fetch);
    await activar(sw);
    const respuesta = await pedir(sw, "/_next/static/chunks/viejo.js?params=x");
    expect(await respuesta.text()).toBe("viejo");
    expect(fetch).not.toHaveBeenCalled();
  });

  test("la caché actual gana sobre la anterior", async () => {
    const caches = new CachesFalsas();
    await caches.guardar("cocuyo-b", "/wllama/wllama.wasm", "anterior");
    await caches.guardar("cocuyo-c", "/wllama/wllama.wasm", "actual");
    const sw = cargarServiceWorker("c", caches, sinRed());
    expect(await (await pedir(sw, "/wllama/wllama.wasm")).text()).toBe("actual");
  });

  test("sin conexión abre /tutor desde la caché", async () => {
    const caches = new CachesFalsas();
    await caches.guardar("cocuyo-c", "/tutor", "página");
    const sw = cargarServiceWorker("c", caches, sinRed());
    expect(await (await pedir(sw, "/tutor", "navigate")).text()).toBe("página");
  });

  test("un trozo que no está en ninguna caché va a la red y queda en la caché actual", async () => {
    const caches = new CachesFalsas();
    await caches.open("cocuyo-c");
    const fetch = vi.fn<typeof globalThis.fetch>(async () => new Response("nuevo"));
    const sw = cargarServiceWorker("c", caches, fetch);
    expect(await (await pedir(sw, "/_next/static/chunks/nuevo.js")).text()).toBe("nuevo");
    expect(await (await caches.open("cocuyo-c")).match(`${ORIGEN}/_next/static/chunks/nuevo.js`)).toBeDefined();
  });
});
