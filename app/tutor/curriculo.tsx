"use client";

import { useMemo, useRef, useSyncExternalStore } from "react";
import { AREAS, areaDeEnlace } from "@/lib/curriculo/areas";
import { gradosDe, proponerContexto, SIN_CONTEXTO, temasDe, type ContextoCurricular } from "@/lib/curriculo/curriculo";
import IconoArea from "../_ui/icono-area";
import { useIdioma } from "../_ui/idioma";
import css from "./chat.module.css";

const TEXTOS = {
  es: {
    elegir: "Elegir tema",
    opcional: "Opcional",
    buscar: "Buscar por área, grado y tema",
    listo: "Listo",
    volverLibre: "Volver a pregunta libre",
    area: "Área",
    grado: "Grado",
    tema: "Tema",
    libre: "Pregunta libre",
    sinGrado: "Todos",
    sinTema: "Sin seleccionar",
    explica: "Al cambiar de tema, el tutor toma en cuenta las preguntas que hagas después.",
    elegida: "Área elegida para el chat",
  },
  en: {
    elegir: "Choose topic",
    opcional: "Optional",
    buscar: "Browse by subject, grade and topic",
    listo: "Done",
    volverLibre: "Return to an open question",
    area: "Subject",
    grado: "Grade",
    tema: "Topic",
    libre: "Open question",
    sinGrado: "Any",
    sinTema: "Any topic",
    explica: "When you change the topic, the tutor uses the questions you ask next.",
    elegida: "Selected subject for the chat",
  },
};

function suscribir(aviso: () => void) {
  window.addEventListener("hashchange", aviso);
  return () => window.removeEventListener("hashchange", aviso);
}

export function useAreaDeEnlace() {
  return useSyncExternalStore(suscribir, () => areaDeEnlace(window.location.hash), () => null);
}

export function AreaElegida() {
  const area = useAreaDeEnlace();
  const idioma = useIdioma();
  const nombre = AREAS.find(({ id }) => id === area)?.[idioma];
  return nombre ? <p className={css.ficha}>{TEXTOS[idioma].elegida} · {nombre}</p> : null;
}

type Props = {
  valor: ContextoCurricular;
  ocupado: boolean;
  alCambiar: (valor: ContextoCurricular) => void;
};

export default function SelectorCurricular({ valor, ocupado, alCambiar }: Props) {
  const idioma = useIdioma();
  const t = TEXTOS[idioma];
  const { area, grado, tema } = valor;
  const detalle = useRef<HTMLDetailsElement>(null);
  const resumen = useRef<HTMLElement>(null);
  const temas = useMemo(() => area && grado !== null ? temasDe(area, grado) : [], [area, grado]);
  const tituloTema = temas.find(({ id }) => id === tema)?.titulo;
  const nombreArea = AREAS.find(({ id }) => id === area)?.[idioma];

  function cerrar() {
    if (detalle.current) detalle.current.open = false;
    resumen.current?.focus();
  }

  return (
    <details id="curriculo" ref={detalle} className={css.curriculo}>
      <summary ref={resumen} className={css.resumenCurriculo}>
        <IconoArea area={area} className={css.iconoCurriculo} />
        <span className={css.contextoResumen}>
          <span className={css.lineaCurriculo}>
            <strong>{nombreArea ?? t.elegir}</strong>
            {grado !== null && <span className={css.notaCurriculo}>{t.grado} {grado}</span>}
            {!area && <span className={css.notaCurriculo}>{t.opcional}</span>}
          </span>
          {tituloTema && <span lang="es" className={css.temaResumen}>{tituloTema}</span>}
        </span>
        <svg className={css.chevronCurriculo} width="16" height="16" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"
          aria-hidden="true" focusable="false">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </summary>
      <p id="curriculo-ayuda" className={css.notaCurriculo}>{t.explica}</p>
      <ControlesCurriculo valor={valor} ocupado={ocupado} temas={temas} alCambiar={alCambiar} />
      <div className={css.accionesCurriculo}>
        {area && <button type="button" className={css.limpiarCurriculo} disabled={ocupado}
          onClick={() => alCambiar(SIN_CONTEXTO)}>{t.volverLibre}</button>}
        <button type="button" className={css.cerrarCurriculo} onClick={cerrar}>{t.listo}</button>
      </div>
    </details>
  );
}

function ControlesCurriculo({ valor, ocupado, temas, alCambiar }: Props & { temas: ReturnType<typeof temasDe> }) {
  const idioma = useIdioma();
  const t = TEXTOS[idioma];
  const { area, grado, tema } = valor;
  const grados = useMemo(() => area ? gradosDe(area) : [], [area]);
  return (
    <div className={css.controlesCurriculo} role="group" aria-label={t.buscar} aria-describedby="curriculo-ayuda">
      <div className={css.campoCurriculo}>
        <label htmlFor="curriculo-area">{t.area}</label>
        <select id="curriculo-area" disabled={ocupado} value={area ?? ""}
          onChange={(e) => alCambiar(proponerContexto(e.target.value, null, null))}>
          <option value="">{t.libre}</option>
          {AREAS.map(({ id, ...nombre }) => <option key={id} value={id}>{nombre[idioma]}</option>)}
        </select>
      </div>
      <div className={css.campoCurriculo}>
        <label htmlFor="curriculo-grado">{t.grado}</label>
        <select id="curriculo-grado" disabled={ocupado || !area} value={grado ?? ""}
          onChange={(e) => alCambiar(proponerContexto(area, Number(e.target.value) || null, null))}>
          <option value="">{t.sinGrado}</option>
          {grados.map((grado) => <option key={grado} value={grado}>{grado}</option>)}
        </select>
      </div>
      <div className={`${css.campoCurriculo} ${css.campoTema}`}>
        <label htmlFor="curriculo-tema">{t.tema}</label>
        <select id="curriculo-tema" disabled={ocupado || grado === null} value={tema ?? ""}
          onChange={(e) => alCambiar(proponerContexto(area, grado, e.target.value))}>
          <option value="">{t.sinTema}</option>
          {temas.map(({ id, titulo }) => <option key={id} value={id} lang="es">{titulo}</option>)}
        </select>
      </div>
    </div>
  );
}
