"use client";

import { useEffect } from "react";

// En desarrollo el service worker guardaría trozos que cambian en cada
// edición; solo el build de producción lo registra.
export default function RegistroServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    // Una URL distinta en cada build hace que el navegador instale el service
    // worker nuevo, que guarda la lista nueva en su propia caché.
    const url = `/sw.js?v=${encodeURIComponent(process.env.COCUYO_VERSION_BUILD ?? "")}`;
    navigator.serviceWorker.register(url, { scope: "/" }).catch((error: unknown) => {
      console.error("No se pudo registrar el service worker", error);
    });
  }, []);
  return null;
}
