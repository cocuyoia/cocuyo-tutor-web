"use client";

import { useEffect, useState } from "react";

export type EstadoSinConexion = "preparando" | "lista" | "sin-soporte";

export async function consultarEstadoSinConexion(): Promise<EstadoSinConexion> {
  if (!navigator.serviceWorker || !window.caches) return "sin-soporte";
  if (!navigator.serviceWorker.controller) return "preparando";
  const [ruta, prompt] = await Promise.all([caches.match("/tutor"), caches.match("/prompt/tutor_system.md")]);
  return ruta && prompt ? "lista" : "preparando";
}

export function useEstadoSinConexion() {
  const [estado, setEstado] = useState<EstadoSinConexion>("preparando");

  useEffect(() => {
    let revision = 0;
    const servicio = navigator.serviceWorker;
    function comprobar() {
      const actual = ++revision;
      consultarEstadoSinConexion()
        .catch(() => "sin-soporte" as const)
        .then((resultado) => {
          if (actual === revision) setEstado(resultado);
        });
    }
    servicio?.addEventListener("controllerchange", comprobar);
    comprobar();
    return () => {
      revision++;
      servicio?.removeEventListener("controllerchange", comprobar);
    };
  }, []);

  return estado;
}
