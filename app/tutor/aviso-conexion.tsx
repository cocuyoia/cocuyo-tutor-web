"use client";

import { useSyncExternalStore } from "react";
import { estilos } from "../_ui/ui";

function suscribir(avisar: () => void): () => void {
  addEventListener("online", avisar);
  addEventListener("offline", avisar);
  return () => {
    removeEventListener("online", avisar);
    removeEventListener("offline", avisar);
  };
}

// En línea, la región queda fuera del diseño pero sigue en el árbol de
// accesibilidad: así el lector de pantalla anuncia el corte cuando llega.
export default function AvisoConexion() {
  const enLinea = useSyncExternalStore(suscribir, () => navigator.onLine, () => true);
  return (
    <p role="status" id="aviso-conexion" className={enLinea ? estilos.oculto : estilos.aviso}>
      {enLinea ? "" : "Sin conexión. El tutor funciona si ya está guardado en este navegador."}
    </p>
  );
}
