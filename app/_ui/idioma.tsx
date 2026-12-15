"use client";

import { useEffect, useSyncExternalStore } from "react";
import estilos from "./ui.module.css";

export type Idioma = "es" | "en";

const CLAVE = "cocuyo-idioma";
const oyentes = new Set<() => void>();
const español = (): Idioma => "es";
let idiomaDeSesion: Idioma | undefined;

function suscribir(aviso: () => void) {
  oyentes.add(aviso);
  window.addEventListener("storage", aviso);
  return () => {
    oyentes.delete(aviso);
    window.removeEventListener("storage", aviso);
  };
}

function idiomaGuardado(): Idioma {
  if (idiomaDeSesion) return idiomaDeSesion;
  try {
    return localStorage.getItem(CLAVE) === "en" ? "en" : "es";
  } catch {
    return "es";
  }
}

export function useIdioma() {
  return useSyncExternalStore(suscribir, idiomaGuardado, español);
}

export function guardarIdioma(idioma: Idioma) {
  try {
    localStorage.setItem(CLAVE, idioma);
    idiomaDeSesion = undefined;
  } catch {
    idiomaDeSesion = idioma;
  }
  oyentes.forEach((aviso) => aviso());
}

export function IdiomaDocumento() {
  const idioma = useIdioma();
  useEffect(() => {
    document.documentElement.lang = idioma;
  }, [idioma]);
  return null;
}

const OPCIONES = {
  es: { visible: "English", etiqueta: "English. Ver la página en inglés", destino: "en" },
  en: { visible: "Español", etiqueta: "Español. Ver la página en español", destino: "es" },
} as const;

type PropsIdioma = { idioma: Idioma; compacto?: boolean; alCambiar?: () => void };

export function CambiarIdioma({ idioma, compacto = false, alCambiar }: PropsIdioma) {
  const opcion = OPCIONES[idioma];
  const abreviatura = opcion.destino.toUpperCase();
  const etiqueta = compacto ? `${abreviatura} · ${opcion.etiqueta}` : opcion.etiqueta;
  return (
    <button type="button" className={`${estilos.idioma} ${compacto ? estilos.idiomaCompacto : ""}`} aria-label={etiqueta}
      onClick={alCambiar ?? (() => guardarIdioma(opcion.destino))}>
      <span lang={opcion.destino}>{compacto ? abreviatura : opcion.visible}</span>
    </button>
  );
}
