"use client";

import { useSyncExternalStore } from "react";
import { estilos } from "../_ui/ui";
import { useIdioma } from "../_ui/idioma";
import { PREPARAR } from "./textos";

function suscribir(avisar: () => void): () => void {
  addEventListener("online", avisar);
  addEventListener("offline", avisar);
  return () => {
    removeEventListener("online", avisar);
    removeEventListener("offline", avisar);
  };
}

export function useConexion() {
  return useSyncExternalStore(suscribir, () => navigator.onLine, () => true);
}

// En línea, la región queda fuera del diseño pero sigue en el árbol de
// accesibilidad: así el lector de pantalla anuncia el corte cuando llega.
export default function AvisoConexion() {
  const enLinea = useConexion();
  const t = PREPARAR[useIdioma()];
  return (
    <p role="status" id="aviso-conexion" className={enLinea ? estilos.oculto : estilos.aviso}>
      {enLinea ? "" : t.sinConexion}
    </p>
  );
}
