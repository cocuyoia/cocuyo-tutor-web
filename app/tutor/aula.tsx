"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import type { EstadoAula } from "@/lib/conteo/usar-conteos";
import { Boton, Consejo, estilos } from "../_ui/ui";
import css from "./chat.module.css";

const TEXTO_ESTADO: Record<EstadoAula, string | null> = {
  sin_codigo: null,
  sincronizando: null,
  al_dia: null,
  sin_conexion: "Sin conexión: tus avances se envían al aula cuando vuelva la red.",
  error: "No se pudo enviar tus avances al aula; se reintenta más tarde.",
  aula_no_existe: null,
  tope_aula: "Tu aula llegó al tope de hoy.",
  sin_guardar: "No se pudo guardar tu avance en este equipo.",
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

  const aviso = TEXTO_ESTADO[estado];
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
          <h2 id={`${idCampo}-error`} className={css.tituloError}>No encontramos el aula {codigo}</h2>
          <p className={estilos.secundario}>Revisa el código con tu profesor. Tiene 6 letras o números.</p>
          <Boton onClick={() => cambiarVista(true)}>Escribir el código otra vez</Boton>
        </section>
        <Consejo>Sin internet no podemos revisar el código. Puedes usar el tutor y tu progreso se envía después.</Consejo>
      </div>
    );
  }
  if (!formularioVisible) {
    return (
      <div id="aula" ref={ficha} data-estado={estado} className={css.ficha}>
        <p>
          Aula {codigo}{tema ? ` · Tema: ${tema}` : ""}{" "}
          <Boton variante="secundario" onClick={() => cambiarVista(true)}>Cambiar aula</Boton>
        </p>
        {aviso && <p role="status">{aviso}</p>}
      </div>
    );
  }
  const idFallo = `${idCampo}-fallo`;
  return (
    <form id="aula" data-estado={estado} onSubmit={alEnviar} className={css.ficha}>
      <label htmlFor={idCampo} className={estilos.etiqueta}>Código del aula</label>
      <p id={`${idCampo}-ayuda`} className={`${estilos.etiqueta} ${estilos.secundario}`}>
        Tu profesor te da el código. No necesitas cuenta ni correo.
      </p>
      <input id={idCampo} ref={campo} value={texto} onChange={(e) => setTexto(e.target.value)} autoComplete="off"
        autoCapitalize="characters" maxLength={12} aria-invalid={fallo === "formato"}
        aria-describedby={fallo ? `${idCampo}-ayuda ${idFallo}` : `${idCampo}-ayuda`} className={css.campo} />
      <Boton type="submit" disabled={enviando || texto.trim() === ""}>Unirme</Boton>
      {codigo !== null && <Boton variante="secundario" onClick={() => cambiarVista(false)}>Cancelar</Boton>}
      {fallo === "formato" && <p id={idFallo} role="alert">El código tiene 6 letras o números.</p>}
      {fallo === "guardar" && <p id={idFallo} role="alert">No se pudo guardar el código en este equipo.</p>}
    </form>
  );
}
