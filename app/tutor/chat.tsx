"use client";

import type { Wllama } from "@wllama/wllama";
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { elegirMotor } from "@/lib/motor/elegir";
import { MAX_CARACTERES_TURNO, recortarHistorial } from "@/lib/motor/historial";
import { prefijoCurricular, proponerContexto, turnosDelContexto, type ContextoCurricular } from "@/lib/curriculo/curriculo";
import { pedirNube, vigilarNube, type EstadoNube, type Turno } from "@/lib/motor/nube";
import { recogerPista, resolverPista, type Medicion } from "@/lib/motor/pista";
import { useConteos } from "@/lib/conteo/usar-conteos";
import { estilos } from "../_ui/ui";
import { useIdioma } from "../_ui/idioma";
import EstadoLocal, { type AvisoLocal } from "./estado-local";
import { CHAT } from "./textos";
import Aula from "./aula";
import SelectorCurricular, { useAreaDeEnlace } from "./curriculo";
import css from "./chat.module.css";

type FalloTurno = "motor" | "pista" | null;
type Mensaje = { rol: "user" | "assistant"; texto: string; medicion?: Medicion; motor?: "local" | "nube" };

const URL_NUBE = process.env.NEXT_PUBLIC_NUBE_URL || undefined;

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
  historial: Turno[],
) {
  const inicio = performance.now();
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
  return recogerPista(flujo, inicio);
}

type PropsChat = { wllama: Wllama; prompt: string; cargaS: number; aviso: AvisoLocal };

function useMotorTutor(wllama: Wllama, prompt: string) {
  const nube = useNube();

  function responderTurno(turnos: Turno[]) {
    const recientes = recortarHistorial(turnos);
    const motor = elegirMotor({ enLinea: navigator.onLine, nube: nube.estado, localListo: true });
    const url = motor === "nube" ? URL_NUBE : undefined;
    return resolverPista({
      local: () => responder(wllama, prompt, recientes),
      nube: url ? () => pedirNube({ url, mensajes: recientes, fetch: (url, init) => fetch(url, init) }) : undefined,
      alFallarNube: nube.avisarFalla,
    });
  }

  return { responderTurno, nube: nube.estado };
}

function useTurnos(wllama: Wllama, prompt: string) {
  const areaInicial = useAreaDeEnlace();
  const [historial, setHistorial] = useState<Mensaje[]>([]);
  const [enCurso, setEnCurso] = useState(false);
  const [pregunta, setPregunta] = useState("");
  const [fallo, setFallo] = useState<FalloTurno>(null);
  const ocupado = useRef(false);
  const [contexto, setContexto] = useState(() => ({ valor: proponerContexto(areaInicial, null, null), desde: 0 }));
  const { responderTurno, nube } = useMotorTutor(wllama, prompt);
  const conteos = useConteos();
  const maximo = MAX_CARACTERES_TURNO - prefijoCurricular(contexto.valor).length;

  function cambiarContexto(valor: ContextoCurricular) {
    if (ocupado.current) return;
    setContexto((actual) =>
      actual.valor.area === valor.area && actual.valor.grado === valor.grado && actual.valor.tema === valor.tema
        ? actual
        : { valor, desde: historial.length });
  }

  async function enviar() {
    const texto = pregunta.trim();
    if (!texto || texto.length > maximo || ocupado.current) return;
    ocupado.current = true;
    const conPregunta: Mensaje[] = [...historial, { rol: "user", texto }];
    setFallo(null);
    setEnCurso(true);
    try {
      const respuesta = await responderTurno(turnosDelContexto(conPregunta, contexto.desde, contexto.valor));
      if (!respuesta) return setFallo("pista");
      setHistorial([...conPregunta, { rol: "assistant", ...respuesta }]);
      setPregunta("");
      void conteos.contarTurno(respuesta.motor);
    } catch {
      setFallo("motor");
    } finally {
      ocupado.current = false;
      setEnCurso(false);
    }
  }

  return {
    historial, enCurso, pregunta, setPregunta, fallo, nube, conteos, enviar,
    contexto: contexto.valor, cambiarContexto, maximo,
  };
}

export default function Chat({ wllama, prompt, cargaS, aviso }: PropsChat) {
  const t = CHAT[useIdioma()];
  const {
    historial, enCurso, pregunta, setPregunta, fallo, nube, conteos, enviar,
    contexto, cambiarContexto, maximo,
  } = useTurnos(wllama, prompt);
  return (
    <section aria-labelledby="titulo-chat" className={css.chat}>
      <EncabezadoChat cargaS={cargaS} multihilo={wllama.isMultithread()} aviso={aviso} />
      {t.nube[nube] && (
        <p id="estado-nube" role="status" data-nube={nube} className={css.ficha}>{t.nube[nube]}</p>
      )}
      <Aula codigo={conteos.codigo} estado={conteos.estado} tema={conteos.tema} alElegir={conteos.elegirAula} />
      <ol aria-label={t.conversacion} aria-busy={enCurso} className={css.conversacion}>
        {historial.map((m, i) => <MensajeChat key={i} mensaje={m} />)}
      </ol>
      <EstadoPista enCurso={enCurso} fallo={fallo} />
      <div className={css.compositor}>
        <SelectorCurricular valor={contexto} ocupado={enCurso} alCambiar={cambiarContexto} />
        <Formulario pregunta={pregunta} ocupado={enCurso} maximo={maximo} pistaRechazada={fallo === "pista"}
          alCambiar={setPregunta} alEnviar={enviar} />
      </div>
    </section>
  );
}

function EncabezadoChat({ cargaS, multihilo, aviso }: { cargaS: number; multihilo: boolean; aviso: AvisoLocal }) {
  const idioma = useIdioma();
  const t = CHAT[idioma];
  const tiempo = cargaS.toLocaleString(idioma, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return (
    <header className={css.encabezado}>
      <h1 id="titulo-chat" className={estilos.titulo}>{t.titulo}</h1>
      <EstadoLocal aviso={aviso} />
      <p className={css.ficha}>{t.español}</p>
      <p id="estado-modelo" data-multihilo={String(multihilo)} className={css.ficha}>{t.cargado(tiempo, multihilo)}</p>
    </header>
  );
}

export function EstadoPista({ enCurso, fallo }: { enCurso: boolean; fallo: FalloTurno }) {
  const t = CHAT[useIdioma()];
  return (
    <>
      <p role="status" id="respuesta-en-curso" data-generando={enCurso}
        className={enCurso ? `${css.burbuja} ${css.tutor}` : estilos.oculto}>
        {enCurso ? t.pensando : ""}
      </p>
      {fallo === "motor" && <p role="alert" className={estilos.aviso}>{t.error}</p>}
      {fallo === "pista" && <p role="alert" id="pista-rechazada" className={estilos.aviso}>{t.pistaRechazada}</p>}
    </>
  );
}

type PropsFormulario = {
  pregunta: string;
  ocupado: boolean;
  maximo: number;
  pistaRechazada: boolean;
  alCambiar: (texto: string) => void;
  alEnviar: () => void;
};

function Formulario({ pregunta, ocupado, maximo, pistaRechazada, alCambiar, alEnviar }: PropsFormulario) {
  const t = CHAT[useIdioma()];
  const idCampo = useId();
  const excedido = pregunta.trim().length > maximo;
  const ayuda = [pistaRechazada ? "pista-rechazada" : "", excedido ? `${idCampo}-limite` : ""].filter(Boolean).join(" ");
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
      <label htmlFor={idCampo} className={estilos.etiqueta}>{t.mensaje}</label>
      {excedido && <p id={`${idCampo}-limite`} role="status">{t.limite(maximo)}</p>}
      <div className={css.fila}>
        <textarea id={idCampo} value={pregunta} onChange={(e) => alCambiar(e.target.value)} onKeyDown={alTecla}
          rows={2} maxLength={maximo} readOnly={ocupado} aria-describedby={ayuda || undefined} className={css.campo} />
        <button type="submit" aria-label={t.enviar} disabled={ocupado || excedido || pregunta.trim() === ""} className={css.enviar}>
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
  const t = CHAT[useIdioma()];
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
      <strong className={estilos.oculto}>{deAlumno ? t.alumno : t.tutor}:</strong>{" "}
      <span className={css.texto} lang={deAlumno ? undefined : "es"}>{mensaje.texto}</span>
    </li>
  );
}
