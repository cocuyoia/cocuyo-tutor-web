"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { normalizarCodigo } from "@/lib/aula/validar";
import { ajuste, almacenIdb, guardarAjuste } from "./almacen-idb";
import { diaLocal, sincronizar, type EstadoSincronizacion, type Motor } from "./cola";

export type EstadoAula = EstadoSincronizacion | "sin_codigo" | "sincronizando" | "sin_guardar";

const CLAVE_CODIGO = "codigo-aula";
const CLAVE_DISPOSITIVO = "dispositivo";

type Tema = { existe: false } | { existe: true; tema: string | null };

/** null si no se pudo leer (red o servidor); el tema no bloquea la cola. */
async function leerTema(codigo: string): Promise<Tema | null> {
  const respuesta = await fetch(`/api/v1/aulas/${codigo}/tema`, { signal: AbortSignal.timeout(15_000) });
  if (respuesta.status === 404) return { existe: false };
  if (!respuesta.ok) return null;
  return { existe: true, tema: ((await respuesta.json()).data?.tema_activo as string | null) ?? null };
}

// Cuenta los turnos del alumno y los envía al aula cuando hay red. Las vueltas
// de todas las pestañas pasan por un candado (Web Locks), una detrás de otra;
// cada pestaña deja como mucho una vuelta en espera, y esa vuelta lee el código
// y la cola vigentes al empezar, así que no pierde los turnos sumados mientras
// esperaba.
export function useConteos() {
  const codigoRef = useRef<string | null>(null);
  const vueltaEnEspera = useRef(false);
  const [codigo, setCodigoEstado] = useState<string | null>(null);
  const [estado, setEstado] = useState<EstadoAula>("sin_codigo");
  const [tema, setTema] = useState<string | null>(null);

  const setCodigo = useCallback((valor: string | null) => {
    codigoRef.current = valor;
    setCodigoEstado(valor);
  }, []);

  const vuelta = useCallback(async () => {
    const codigoAula = codigoRef.current;
    if (codigoAula === null) return setEstado("sin_codigo");
    setEstado("sincronizando");
    const dispositivo = (await ajuste(CLAVE_DISPOSITIVO, () => crypto.randomUUID()))!;
    const resultado = await sincronizar({
      almacen: await almacenIdb(), codigo: codigoAula, dispositivo, hoy: diaLocal(new Date()),
      fetch: (url, init) => fetch(url, init),
    });
    // Con la cola vacía no hay envío que revele un código inexistente; la
    // lectura del tema sí lo revela.
    const temaLeido = resultado === "al_dia" ? await leerTema(codigoAula).catch(() => null) : null;
    // Si el alumno cambió de aula durante la vuelta, la vuelta en espera
    // muestra el estado del aula nueva.
    if (codigoRef.current !== codigoAula) return;
    if (temaLeido?.existe === false) return setEstado("aula_no_existe");
    setEstado(resultado);
    if (temaLeido?.existe) setTema(temaLeido.tema);
  }, []);

  const sincronizarAhora = useCallback(async () => {
    if (vueltaEnEspera.current) return;
    vueltaEnEspera.current = true;
    try {
      await navigator.locks.request("cocuyo-conteos", async () => {
        vueltaEnEspera.current = false;
        await vuelta();
      });
    } catch (error) {
      vueltaEnEspera.current = false;
      setEstado("error");
      console.error("La cola de conteos falló", error);
    }
  }, [vuelta]);

  useEffect(() => {
    const alVolverLaRed = () => void sincronizarAhora();
    ajuste(CLAVE_CODIGO).then((guardado) => {
      setCodigo(guardado);
      return sincronizarAhora();
    }).catch((error) => {
      setEstado("error");
      console.error("No se pudo leer el código del aula", error);
    });
    window.addEventListener("online", alVolverLaRed);
    return () => window.removeEventListener("online", alVolverLaRed);
  }, [sincronizarAhora, setCodigo]);

  // Sin código de aula el turno no se cuenta: no tiene aula de destino.
  const contarTurno = useCallback(async (motor: Motor) => {
    const codigoAula = codigoRef.current;
    if (codigoAula === null) return;
    try {
      await (await almacenIdb()).sumarTurno({ codigo: codigoAula, dia: diaLocal(new Date()), motor });
    } catch (error) {
      setEstado("sin_guardar");
      console.error("No se pudo contar el turno", error);
      return;
    }
    await sincronizarAhora();
  }, [sincronizarAhora]);

  /** Devuelve false si el texto no tiene la forma de un código de aula. */
  const elegirAula = useCallback(async (texto: string) => {
    const normalizado = normalizarCodigo(texto);
    if (normalizado === null) return false;
    await guardarAjuste(CLAVE_CODIGO, normalizado);
    setCodigo(normalizado);
    setTema(null);
    void sincronizarAhora();
    return true;
  }, [sincronizarAhora, setCodigo]);

  return { codigo, estado, tema, contarTurno, elegirAula };
}
