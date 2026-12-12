// Service worker de Cocuyo: abre /tutor sin conexión. Se sirve tal cual,
// sin bundler, por eso lleva su propia copia de `estrategia`.

// nombreCache:inicio
function nombreCache(busqueda) {
  const version = new URLSearchParams(busqueda).get("v");
  if (!version) throw new Error("Falta la versión: registra el service worker como /sw.js?v=<id>");
  return `cocuyo-${version}`;
}
// nombreCache:fin

// app/registro-sw.tsx registra /sw.js?v=<id de build>. Sin la versión el
// script falla al evaluarse y la instalación no sigue.
const CACHE = nombreCache(self.location.search);
// app/sw-precache.json/route.ts genera esta lista durante el build: son los
// archivos de /_next/static/ y /wllama/. Los trozos que /tutor carga más tarde
// (wllama, el worker del almacén) no pasan por la red en la primera visita.
const LISTA_PRECACHE = "/sw-precache.json";

// estrategia:inicio
function estrategia(pedido, origen) {
  const url = new URL(pedido.url);
  if (pedido.metodo !== "GET" || pedido.range || url.origin !== origen) return "red";
  if (url.pathname.startsWith("/modelo-local/") || url.pathname.endsWith(".gguf")) return "red";
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/wllama/")) {
    return "cache-primero";
  }
  if (pedido.modo === "navigate" || url.pathname.startsWith("/prompt/")) return "red-primero";
  return "red";
}
// estrategia:fin

async function precachear() {
  const cache = await caches.open(CACHE);
  await cache.add("/tutor");
  // El prompt vive en git: si falta, el build está roto y la instalación falla.
  await cache.add("/prompt/tutor_system.md");
  const respuesta = await fetch(LISTA_PRECACHE, { cache: "no-store" });
  if (!respuesta.ok) throw new Error(`Falta ${LISTA_PRECACHE} (${respuesta.status})`);
  await cache.addAll(await respuesta.json());
}

// caches.keys() devuelve los nombres en orden de creación, y cada build crea
// su caché al instalarse: el último `cocuyo-*` distinto del actual es el build
// anterior. Una pestaña abierta con ese build todavía carga sus trozos con
// hash más tarde, así que esa caché se conserva; las más viejas se borran.
function cachesQueSobran(nombres, actual) {
  const anterior = nombres.filter((n) => n !== actual && n.startsWith("cocuyo-")).at(-1);
  return nombres.filter((n) => n !== actual && n !== anterior);
}

async function borrarVersionesViejas() {
  for (const nombre of cachesQueSobran(await caches.keys(), CACHE)) await caches.delete(nombre);
}

// Busca primero en la caché actual y después en las anteriores, de la más
// nueva a la más vieja.
async function buscarGuardada(pedido) {
  const anteriores = (await caches.keys()).filter((n) => n !== CACHE && n.startsWith("cocuyo-")).reverse();
  for (const nombre of [CACHE, ...anteriores]) {
    const guardada = await (await caches.open(nombre)).match(pedido, { ignoreSearch: true });
    if (guardada) return guardada;
  }
  return undefined;
}

// El worker de Turbopack lee su configuración de `?params=` en su propia URL,
// y un worker toma la URL de la respuesta. Una respuesta guardada sin esa
// consulta se rehace sin URL para que el worker use la del pedido.
function conUrlDelPedido(guardada, pedido) {
  if (guardada.url === pedido.url) return guardada;
  return new Response(guardada.body, {
    status: guardada.status,
    statusText: guardada.statusText,
    headers: guardada.headers,
  });
}

async function cachePrimero(pedido) {
  // /_next/static/ lleva el hash en el nombre y /wllama/ cambia solo con el
  // paquete: la consulta no cambia el contenido.
  const guardada = await buscarGuardada(pedido);
  if (guardada) return conUrlDelPedido(guardada, pedido);
  const respuesta = await fetch(pedido);
  if (respuesta.status === 200) await (await caches.open(CACHE)).put(pedido, respuesta.clone());
  return respuesta;
}

async function redPrimero(pedido) {
  const cache = await caches.open(CACHE);
  try {
    const respuesta = await fetch(pedido);
    if (respuesta.status === 200) await cache.put(pedido, respuesta.clone());
    return respuesta;
  } catch (error) {
    const guardada = await cache.match(pedido);
    if (guardada) return guardada;
    throw error;
  }
}

self.addEventListener("install", (evento) => {
  evento.waitUntil(precachear().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(borrarVersionesViejas().then(() => self.clients.claim()));
});

self.addEventListener("fetch", (evento) => {
  const r = evento.request;
  const decision = estrategia(
    { url: r.url, metodo: r.method, modo: r.mode, range: r.headers.has("range") },
    self.location.origin,
  );
  if (decision === "cache-primero") evento.respondWith(cachePrimero(r));
  else if (decision === "red-primero") evento.respondWith(redPrimero(r));
});
