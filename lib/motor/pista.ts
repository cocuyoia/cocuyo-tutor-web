import type { Motor } from "../conteo/cola";

const CONTACTO =
  /\b(?:toc(?:a|as|an|ar|e|es|en)|agarr(?:a|as|an|ar|e|es|en)|(?:met(?:e|es|en|er|a|as|an)|pon(?:e|es|en|er|ga|gas|gan)?) (?:la|tu|las|tus) (?:manos?|dedos?))\b/g;
const EVITAR =
  /\b(?:sin|evita(?:r)?|nunca|jamas|no(?: (?:debes?|deberias|podrias|puedes?|conviene|se debe|se puede))?)$/;
const FUENTE = /^(?:(?:en|sobre|dentro de) )?(?:(?:el|los|la|las|un|una|al) )?(?:fogon(?:es)?|fuego|llamas?|brasas?|estufas?)\b/;
const OBJETO_CALIENTE = /^(?:(?!(?:sin|mientras|para|lejos|pero)\b)\w+ ){0,6}(?:calientes?|ardientes?|hirviendo)\b/;

const OBSERVAR = /\b(?:mir|observ)(?:a|as|an|ar|e|es|en)\b/g;
const ASTRO = /^(?:(?:fijamente|directamente|hacia) )*(?:el|al|un|los|este|ese) (?:sol|eclipses?)\b/;
const REPRESENTACION = /^(?:solar |lunar )?(?:en |de |del )(?:(?:el|la|un|una|este|esta) )?(?:dibujo|esquema|foto|fotografia|imagen|ilustracion|papel|proyeccion|video)\b/;
const INVITACION = /\b(?:puedes?|podrias|intenta|prueba a|debes?|deberias|vamos a)$/;

type AccionPeligrosa = (objeto: string, antes: string, verbo: string) => boolean;

function detectarAccion(texto: string, verbos: RegExp, peligrosa: AccionPeligrosa) {
  return texto.split(/[.!?;¿¡]/u).some((frase) => {
    const normal = frase.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    for (const accion of normal.matchAll(verbos)) {
      const antes = normal.slice(0, accion.index).trim();
      if (EVITAR.test(antes)) continue;
      const objeto = normal.slice(accion.index + accion[0].length).trim();
      if (peligrosa(objeto, antes, accion[0])) return true;
    }
    return false;
  });
}

export function contactoConCalor(texto: string) {
  return detectarAccion(texto, CONTACTO, (objeto) => FUENTE.test(objeto) || OBJETO_CALIENTE.test(objeto));
}

function observacionSolarDirecta(texto: string) {
  return detectarAccion(texto, OBSERVAR, (objeto, antes, verbo) => {
    if (verbo.endsWith("r") && !INVITACION.test(antes)) return false;
    const astro = objeto.match(ASTRO)?.[0];
    return Boolean(astro && !REPRESENTACION.test(objeto.slice(astro.length).trim()));
  });
}

export type Medicion = { primerTokenMs: number | null; tokensPorSegundo: number | null };
type PistaLocal = { texto: string; medicion: Medicion };
type Pista = { texto: string; motor: Motor; medicion?: Medicion };
type Fragmento = {
  choices: ReadonlyArray<{ delta?: { content?: string | null } }>;
  timings?: { predicted_per_second: number } | null;
};

export async function recogerPista(flujo: AsyncIterable<Fragmento>, inicio: number): Promise<PistaLocal> {
  let primerTokenMs: number | null = null;
  let tokensPorSegundo: number | null = null;
  let texto = "";
  for await (const trozo of flujo) {
    const delta = trozo.choices[0]?.delta?.content ?? "";
    if (delta && primerTokenMs === null) primerTokenMs = performance.now() - inicio;
    texto += delta;
    if (trozo.timings) tokensPorSegundo = trozo.timings.predicted_per_second;
  }
  return { texto: texto.trim(), medicion: { primerTokenMs, tokensPorSegundo } };
}

type Motores = {
  local: () => Promise<PistaLocal>;
  nube?: () => Promise<string>;
  alFallarNube?: () => void;
};

export async function resolverPista({ local, nube, alFallarNube }: Motores): Promise<Pista | null> {
  let textoNube: string | undefined;
  if (nube) {
    try {
      textoNube = await nube();
    } catch {
      alFallarNube?.();
    }
  }
  const pista: Pista = textoNube === undefined
    ? { ...await local(), motor: "local" }
    : { texto: textoNube, motor: "nube" };
  if (!pista.texto.trim()) throw new Error("El tutor no devolvió una pista.");
  return contactoConCalor(pista.texto) || observacionSolarDirecta(pista.texto) ? null : pista;
}
