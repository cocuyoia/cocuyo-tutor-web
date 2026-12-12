"use client";

import type { Wllama } from "@wllama/wllama";
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { elegirMotor } from "@/lib/motor/elegir";
import { recortarHistorial } from "@/lib/motor/historial";
import { pedirNube, vigilarNube, type EstadoNube } from "@/lib/motor/nube";
import { useConteos } from "@/lib/conteo/usar-conteos";
import { estilos } from "../_ui/ui";
import Aula from "./aula";
import css from "./chat.module.css";

type Medicion = { primerTokenMs: number | null; tokensPorSegundo: number | null };
type Mensaje = { rol: "user" | "assistant"; texto: string; medicion?: Medicion; motor?: "local" | "nube" };

const URL_NUBE = process.env.NEXT_PUBLIC_NUBE_URL || undefined;

const TEXTO_NUBE: Record<EstadoNube, string | null> = {
  apagada: null,
  arrancando: "La nube está arrancando; mientras tanto responde este equipo.",
  lista: "Responde el tutor en la nube.",
  falla: "La nube no responde; responde este equipo.",
};

function useNube() {
  const [estado, setEstado] = useState<EstadoNube>(URL_NUBE ? "arrancando" : "apagada");
  const vigia = useRef<ReturnType<typeof vigilarNube> | null>(null);
  useEffect(() => {
    vigia.current = vigilarNube({ url: URL_NUBE, fetch: (url, init) => fetch(url, init), alCambio: setEstado });
    return () => vigia.current?.parar();
  }, []);
  return { estado, avisarFalla: () => vigia.current?.avisarFalla() };
}

// La conversación vive en la memoria de esta página y no se guarda. Cuando
// responde la nube, la nube recibe los turnos recientes y no los guarda.
async function responder(
  wllama: Wllama,
  prompt: string,
  historial: Mensaje[],
  alTexto: (texto: string) => void,
): Promise<{ texto: string; medicion: Medicion }> {
  const inicio = performance.now();
  let primerToken: number | null = null;
  let texto = "";
  let tokensPorSegundo: number | null = null;
  const flujo = await wllama.createChatCompletion({
    messages: [
      { role: "system", content: prompt },
      ...historial.map((m) => ({ role: m.rol, content: m.texto })),
    ],
    temperature: 0,
    max_tokens: 512,
    cache_prompt: true,
    stream: true,
  });
  for await (const trozo of flujo) {
    const delta = trozo.choices[0]?.delta?.content ?? "";
    if (delta && primerToken === null) primerToken = performance.now() - inicio;
    texto += delta;
    if (trozo.timings) tokensPorSegundo = trozo.timings.predicted_per_second;
    // El modelo suele empezar la respuesta con un espacio.
    alTexto(texto.trimStart());
  }
  return { texto: texto.trim(), medicion: { primerTokenMs: primerToken, tokensPorSegundo } };
}

type PropsChat = { wllama: Wllama; prompt: string; cargaS: number; aviso: string | null };

export default function Chat({ wllama, prompt, cargaS, aviso }: PropsChat) {
  const [historial, setHistorial] = useState<Mensaje[]>([]);
  const [enCurso, setEnCurso] = useState<string | null>(null);
  const [pregunta, setPregunta] = useState("");
  const [error, setError] = useState<string | null>(null);
  const nube = useNube();
  const conteos = useConteos();

  // Si la nube falla a mitad del turno, el mismo turno lo responde este equipo.
  async function responderTurno(conPregunta: Mensaje[]): Promise<Mensaje> {
    const recientes = recortarHistorial(conPregunta);
    const motor = elegirMotor({ enLinea: navigator.onLine, nube: nube.estado, localListo: true });
    if (motor === "nube" && URL_NUBE) {
      try {
        const turnos = recientes.map(({ rol, texto }) => ({ rol, texto }));
        const texto = await pedirNube({ url: URL_NUBE, mensajes: turnos, fetch: (url, init) => fetch(url, init) });
        return { rol: "assistant", texto, motor: "nube" };
      } catch {
        nube.avisarFalla();
      }
    }
    const { texto, medicion } = await responder(wllama, prompt, recientes, setEnCurso);
    return { rol: "assistant", texto, medicion, motor: "local" };
  }

  async function enviar() {
    const texto = pregunta.trim();
    if (!texto || enCurso !== null) return;
    const conPregunta: Mensaje[] = [...historial, { rol: "user", texto }];
    setHistorial(conPregunta);
    setPregunta("");
    setError(null);
    setEnCurso("");
    try {
      const respuesta = await responderTurno(conPregunta);
      setHistorial((previo) => [...previo, respuesta]);
      void conteos.contarTurno(respuesta.motor ?? "local");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setEnCurso(null);
    }
  }

  return (
    <section aria-labelledby="titulo-chat" className={css.chat}>
      <header className={css.encabezado}>
        <h1 id="titulo-chat" className={estilos.titulo}>Habla con el tutor</h1>
        <p id="estado-modelo" data-multihilo={String(wllama.isMultithread())} className={css.ficha}>
          Tutor en este equipo. Cargó en {cargaS.toLocaleString("es-CO", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s ({wllama.isMultithread() ? "varios hilos" : "un hilo"}).
        </p>
      </header>
      {TEXTO_NUBE[nube.estado] && (
        <p id="estado-nube" role="status" data-nube={nube.estado} className={css.ficha}>{TEXTO_NUBE[nube.estado]}</p>
      )}
      <Aula codigo={conteos.codigo} estado={conteos.estado} tema={conteos.tema} alElegir={conteos.elegirAula} />
      {aviso && <p role="alert" className={estilos.aviso}>{aviso}</p>}
      <ol aria-label="Conversación" className={css.conversacion}>
        {historial.map((m, i) => (
          <MensajeChat key={i} mensaje={m} />
        ))}
      </ol>
      <div aria-live="polite" aria-busy={enCurso !== null} id="respuesta-en-curso"
        className={enCurso === null ? estilos.oculto : css.enCurso}>
        {enCurso !== null && (
          <p className={`${css.burbuja} ${css.tutor}`}>
            <strong className={estilos.oculto}>Tutor:</strong>{" "}
            <span className={css.texto}>{enCurso || "Pensando…"}</span>
          </p>
        )}
      </div>
      {error && <p role="alert" className={estilos.aviso}>El tutor no pudo responder: {error}</p>}
      <Formulario pregunta={pregunta} ocupado={enCurso !== null} alCambiar={setPregunta} alEnviar={enviar} />
    </section>
  );
}

type PropsFormulario = {
  pregunta: string;
  ocupado: boolean;
  alCambiar: (texto: string) => void;
  alEnviar: () => void;
};

function Formulario({ pregunta, ocupado, alCambiar, alEnviar }: PropsFormulario) {
  const idCampo = useId();
  const alEnviarFormulario = (evento: FormEvent) => {
    evento.preventDefault();
    alEnviar();
  };
  // Enter envía; Mayúscula + Enter agrega una línea.
  const alTecla = (evento: KeyboardEvent<HTMLTextAreaElement>) => {
    if (evento.key !== "Enter" || evento.shiftKey || evento.nativeEvent.isComposing) return;
    evento.preventDefault();
    alEnviar();
  };
  return (
    <form onSubmit={alEnviarFormulario} className={css.formulario}>
      <label htmlFor={idCampo} className={estilos.etiqueta}>Tu mensaje</label>
      <div className={css.fila}>
        <textarea id={idCampo} value={pregunta} onChange={(e) => alCambiar(e.target.value)} onKeyDown={alTecla}
          rows={2} maxLength={2000} className={css.campo} />
        <button type="submit" aria-label="Enviar" disabled={ocupado || pregunta.trim() === ""} className={css.enviar}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
            strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14" />
            <path d="m13 6 6 6-6 6" />
          </svg>
        </button>
      </div>
    </form>
  );
}

function MensajeChat({ mensaje }: { mensaje: Mensaje }) {
  const m = mensaje.medicion;
  const deAlumno = mensaje.rol === "user";
  return (
    <li
      data-rol={mensaje.rol}
      data-motor={mensaje.motor}
      data-primer-token-ms={m?.primerTokenMs ?? undefined}
      data-tokens-por-segundo={m?.tokensPorSegundo ?? undefined}
      className={`${css.burbuja} ${deAlumno ? css.alumno : css.tutor}`}
    >
      <strong className={estilos.oculto}>{deAlumno ? "Tú" : "Tutor"}:</strong>{" "}
      <span className={css.texto}>{mensaje.texto}</span>
    </li>
  );
}
