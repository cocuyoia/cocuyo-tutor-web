"use client";

import { useIdioma } from "../_ui/idioma";
import { useEstadoSinConexion } from "../_ui/sin-conexion";
import { CHAT } from "./textos";
import css from "./chat.module.css";

export type AvisoLocal = "solo-sesion" | null;

export default function EstadoLocal({ aviso }: { aviso: AvisoLocal }) {
  const idioma = useIdioma();
  const t = CHAT[idioma];
  const estado = useEstadoSinConexion();
  const preparada = estado === "lista";
  const mensaje = preparada && !aviso ? t.listo : t.listoSesion;
  return (
    <div className={css.estadoLocal}>
      <p role="status" className={css.listo}>{mensaje}</p>
      {estado === "preparando" && <p className={css.ficha}>{t.espera}</p>}
      {estado === "sin-soporte" && <p className={css.ficha}>{t.sinSoporte}</p>}
      {aviso && <p role="alert" className={css.ficha}>{t.soloSesion}</p>}
    </div>
  );
}
