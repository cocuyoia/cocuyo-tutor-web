"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import type { EstadoAula } from "@/lib/conteo/usar-conteos";
import { Boton, Consejo, estilos } from "../_ui/ui";
import { useIdioma } from "../_ui/idioma";
import { AULA } from "./textos";
import css from "./chat.module.css";

const ESTADOS_CON_AVISO: Partial<Record<EstadoAula, keyof typeof AULA.es>> = {
  sin_conexion: "sinConexion",
  error: "error",
  tope_aula: "tope",
  sin_guardar: "sinGuardar",
};

type Props = {
  codigo: string | null;
  estado: EstadoAula;
  tema: string | null;
  alElegir: (texto: string) => Promise<boolean>;
};

type FalloFormulario = "formato" | "guardar" | null;

// El aula recibe solo cuántos turnos hubo por día, nunca lo que se escribió.
export default function Aula({ codigo, estado, tema, alElegir }: Props) {
  const t = AULA[useIdioma()];
  const idCampo = useId();
  const [texto, setTexto] = useState("");
  const [fallo, setFallo] = useState<FalloFormulario>(null);
  const [enviando, setEnviando] = useState(false);
  const [editando, setEditando] = useState(false);
  const campo = useRef<HTMLInputElement>(null);
  const ficha = useRef<HTMLDivElement>(null);
  const moverFoco = useRef(false);

  // Al pasar de la ficha al formulario (o al revés) el control con el foco
  // desaparece; el foco va al control equivalente de la vista nueva.
  const formularioVisible = codigo === null || editando;
  useEffect(() => {
    if (!moverFoco.current) return;
    moverFoco.current = false;
    (formularioVisible ? campo.current : ficha.current?.querySelector("button"))?.focus();
  }, [formularioVisible]);

  function cambiarVista(editar: boolean) {
    moverFoco.current = true;
    setEditando(editar);
    setFallo(null);
  }

  async function alEnviar(evento: FormEvent) {
    evento.preventDefault();
    setEnviando(true);
    try {
      const valido = await alElegir(texto);
      setFallo(valido ? null : "formato");
      if (valido) {
        setTexto("");
        cambiarVista(false);
      }
    } catch (error) {
      setFallo("guardar");
      console.error("No se pudo guardar el código del aula", error);
    } finally {
      setEnviando(false);
    }
  }

  const clave = ESTADOS_CON_AVISO[estado];
  const aviso = clave ? t[clave] : null;
  if (!formularioVisible && estado === "aula_no_existe") {
    return (
      <div id="aula" ref={ficha} data-estado={estado} className={css.errorAula}>
        <section role="alert" aria-labelledby={`${idCampo}-error`} className={css.tarjetaError}>
          <svg aria-hidden="true" className={css.iconoError} viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v6" />
            <path d="M12 16.5v.5" />
          </svg>
          <h2 id={`${idCampo}-error`} className={css.tituloError}>{t.noExiste} {codigo}</h2>
          <p className={estilos.secundario}>{t.revisa}</p>
          <Boton onClick={() => cambiarVista(true)}>{t.otraVez}</Boton>
        </section>
        <Consejo>{t.consejo}</Consejo>
      </div>
    );
  }
  if (!formularioVisible) {
    return (
      <div id="aula" ref={ficha} data-estado={estado} className={css.ficha}>
        <p>
          {t.aula} {codigo}{tema ? ` · ${t.tema}: ${tema}` : ""}{" "}
          <Boton variante="secundario" onClick={() => cambiarVista(true)}>{t.cambiar}</Boton>
        </p>
        {aviso && <p role="status">{aviso}</p>}
      </div>
    );
  }
  const idFallo = `${idCampo}-fallo`;
  return (
    <form id="aula" data-estado={estado} onSubmit={alEnviar} className={css.ficha}>
      <label htmlFor={idCampo} className={estilos.etiqueta}>{t.codigo}</label>
      <p id={`${idCampo}-ayuda`} className={`${estilos.etiqueta} ${estilos.secundario}`}>
        {t.ayuda}
      </p>
      <input id={idCampo} ref={campo} value={texto} onChange={(e) => setTexto(e.target.value)} autoComplete="off"
        autoCapitalize="characters" maxLength={12} aria-invalid={fallo === "formato"}
        aria-describedby={fallo ? `${idCampo}-ayuda ${idFallo}` : `${idCampo}-ayuda`} className={css.campo} />
      <Boton type="submit" disabled={enviando || texto.trim() === ""}>{t.unirme}</Boton>
      {codigo !== null && <Boton variante="secundario" onClick={() => cambiarVista(false)}>{t.cancelar}</Boton>}
      {fallo === "formato" && <p id={idFallo} role="alert">{t.formato}</p>}
      {fallo === "guardar" && <p id={idFallo} role="alert">{t.guarda}</p>}
    </form>
  );
}
