"use client";

import type { Wllama } from "@wllama/wllama";
import { useCallback, useEffect, useRef, useState } from "react";
import { ErrorModelo } from "@/lib/modelo/almacen";
import { cargarArchivoLocal, esErrorDeCuota, type EventoArchivoLocal } from "@/lib/modelo/archivo-local";
import { MODELO_ESPERADO } from "@/lib/modelo/esperado";
import { almacenOpfs } from "@/lib/modelo/opfs";
import { estadoGuardado, prepararModelo, type EventoModelo } from "@/lib/modelo/preparar";
import Vista, { type ClaseError, type Estado } from "./vista";

const URL_MODELO = process.env.NEXT_PUBLIC_MODELO_URL;
const URL_PROMPT = "/prompt/tutor_system.md";
const URL_WASM = "/wllama/wllama.wasm";

async function leerPrompt(): Promise<string> {
  const respuesta = await fetch(URL_PROMPT, { cache: "no-store" });
  if (!respuesta.ok) {
    throw new Error(
      `Falta el prompt del tutor en ${URL_PROMPT} (respuesta ${respuesta.status}). Mira el README.`,
    );
  }
  return respuesta.text();
}

async function cargarWllama(archivo: Blob): Promise<Wllama> {
  const { Wllama } = await import("@wllama/wllama");
  const wllama = new Wllama({ default: URL_WASM });
  // Sin n_threads: wllama elige los hilos según el equipo.
  await wllama.loadModel([archivo], {
    n_ctx: 8192,
    n_gpu_layers: 0,
    reasoning: false,
  });
  return wllama;
}

function mensajeDe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

// Errores que dicen que el archivo elegido no es el tutor esperado.
const CODIGOS_ARCHIVO = new Set<ErrorModelo["codigo"]>(["nombre_distinto", "tamaño_invalido", "sha256_distinto"]);

function estadoDeError(error: unknown, desdeArchivo: boolean): Estado {
  let clase: ClaseError = "general";
  if (esErrorDeCuota(error)) clase = "espacio";
  else if (desdeArchivo && error instanceof ErrorModelo && CODIGOS_ARCHIVO.has(error.codigo)) clase = "archivo";
  return { tipo: "error", clase, mensaje: mensajeDe(error) };
}

type Guardado = { prompt: string; archivo: Blob | null; guardado: number };

async function comprobarGuardado(): Promise<Guardado> {
  if (!URL_MODELO) {
    throw new Error("Falta la variable NEXT_PUBLIC_MODELO_URL: no se sabe de dónde descargar el modelo.");
  }
  const prompt = await leerPrompt();
  const almacen = almacenOpfs();
  const guardado = await almacen.tamaño();
  const marca = await almacen.leerMarca();
  const listo = estadoGuardado(marca, guardado, MODELO_ESPERADO) === "verificado";
  return { prompt, guardado, archivo: listo ? await almacen.archivo() : null };
}

async function descargarModelo(señal: AbortSignal, alEstado: (e: Estado) => void): Promise<Blob> {
  const almacen = almacenOpfs();
  // Sin persistencia el navegador puede borrar el modelo si falta espacio.
  await navigator.storage.persist();
  alEstado({ tipo: "descargando", bytes: await almacen.tamaño() });
  return prepararModelo({
    url: URL_MODELO!,
    esperado: MODELO_ESPERADO,
    almacen,
    fetch: (url, init) => fetch(url, init),
    señal,
    alEvento: (evento: EventoModelo) => {
      if (evento.fase === "descargando") alEstado({ tipo: "descargando", bytes: evento.bytes });
      if (evento.fase === "verificando") alEstado({ tipo: "verificando" });
    },
  });
}

const AVISO_SOLO_SESION =
  "No hay espacio para guardar el tutor en este equipo. Funciona ahora, pero al recargar tendrás que elegir el archivo otra vez.";

async function prepararArchivoLocal(
  archivo: File,
  alEstado: (e: Estado) => void,
): Promise<{ archivo: Blob; aviso: string | null }> {
  // Sin persistencia el navegador puede borrar la copia si falta espacio.
  await navigator.storage.persist();
  const resultado = await cargarArchivoLocal({
    archivo,
    esperado: MODELO_ESPERADO,
    almacen: almacenOpfs(),
    alEvento: (evento: EventoArchivoLocal) => {
      if (evento.fase === "comprobando") alEstado({ tipo: "comprobando-archivo" });
      else alEstado({ tipo: "copiando", bytes: evento.bytes });
    },
  });
  const aviso = resultado.guardado === "solo-sesion" ? AVISO_SOLO_SESION : null;
  return { archivo: resultado.archivo, aviso };
}

export default function Tutor() {
  const [estado, setEstado] = useState<Estado>({ tipo: "comprobando" });
  const descarga = useRef<AbortController | null>(null);
  const wllamaActual = useRef<Wllama | null>(null);
  const iniciado = useRef(false);

  const cargar = useCallback(async (archivo: Blob, prompt: string, aviso: string | null = null) => {
    setEstado({ tipo: "cargando" });
    const inicio = performance.now();
    const wllama = await cargarWllama(archivo);
    wllamaActual.current = wllama;
    setEstado({ tipo: "listo", wllama, prompt, cargaS: (performance.now() - inicio) / 1000, aviso });
  }, []);

  const comprobar = useCallback(async () => {
    try {
      await wllamaActual.current?.exit();
      wllamaActual.current = null;
      const { prompt, archivo, guardado } = await comprobarGuardado();
      if (archivo) await cargar(archivo, prompt);
      else setEstado({ tipo: "sin-modelo", guardado });
    } catch (error) {
      setEstado(estadoDeError(error, false));
    }
  }, [cargar]);

  const descargar = useCallback(async () => {
    const control = new AbortController();
    descarga.current = control;
    try {
      const prompt = await leerPrompt();
      await cargar(await descargarModelo(control.signal, setEstado), prompt);
    } catch (error) {
      if (!control.signal.aborted) return setEstado(estadoDeError(error, false));
      setEstado({ tipo: "sin-modelo", guardado: await almacenOpfs().tamaño() });
    }
  }, [cargar]);

  const cargarDesdeArchivo = useCallback(
    async (archivo: File) => {
      try {
        const prompt = await leerPrompt();
        const preparado = await prepararArchivoLocal(archivo, setEstado);
        await cargar(preparado.archivo, prompt, preparado.aviso);
      } catch (error) {
        setEstado(estadoDeError(error, true));
      }
    },
    [cargar],
  );

  useEffect(() => {
    // En desarrollo React monta el efecto dos veces; el modelo se carga una.
    if (iniciado.current) return;
    iniciado.current = true;
    void comprobar();
  }, [comprobar]);

  useEffect(() => () => void wllamaActual.current?.exit(), []);

  return (
    <Vista
      estado={estado}
      alDescargar={descargar}
      alElegirArchivo={cargarDesdeArchivo}
      alPausar={() => descarga.current?.abort()}
      alReintentar={comprobar}
      alIrAArchivo={() => setEstado({ tipo: "elegir-archivo" })}
    />
  );
}
