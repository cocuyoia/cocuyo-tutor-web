"use client";

import type { Wllama } from "@wllama/wllama";
import type { ReactNode } from "react";
import { MODELO_ESPERADO, NOMBRE_MODELO } from "@/lib/modelo/esperado";
import { useIdioma } from "../_ui/idioma";
import { Boton, Consejo, Progreso, Titular, estilos, formatoGb } from "../_ui/ui";
import Chat from "./chat";
import type { AvisoLocal } from "./estado-local";
import { PREPARAR } from "./textos";
import Preparar, { SelectorArchivo } from "./preparar";
import estilo from "./preparar.module.css";

export type ClaseError = "archivo" | "espacio" | "general";

export type Estado =
  | { tipo: "comprobando" }
  | { tipo: "sin-modelo"; guardado: number }
  | { tipo: "descargando"; bytes: number }
  | { tipo: "verificando" }
  | { tipo: "comprobando-archivo" }
  | { tipo: "copiando"; bytes: number }
  | { tipo: "cargando" }
  | { tipo: "listo"; wllama: Wllama; prompt: string; cargaS: number; aviso: AvisoLocal }
  | { tipo: "error"; clase: ClaseError; mensaje: string; codigo?: "nombre_distinto" };

type PropsVista = {
  estado: Estado;
  alDescargar: () => void;
  alElegirArchivo: (archivo: File) => void;
  alPausar: () => void;
  alReintentar: () => void;
};

const TOTAL = MODELO_ESPERADO.tamaño;

function Espera({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <>
      <Titular titulo={titulo} />
      <p role="status" className={estilos.secundario}>{texto}</p>
    </>
  );
}

export default function Vista(props: PropsVista) {
  const { estado } = props;
  const t = PREPARAR[useIdioma()];
  switch (estado.tipo) {
    case "comprobando":
      return <Espera titulo={t.preparando} texto={t.comprobando} />;
    case "sin-modelo":
      return <Preparar guardado={estado.guardado} total={TOTAL} alDescargar={props.alDescargar} alElegir={props.alElegirArchivo} />;
    case "descargando":
      return <Descarga bytes={estado.bytes} alPausar={props.alPausar} />;
    case "verificando":
      return (
        <Espera titulo={t.preparando} texto={t.verificando} />
      );
    case "comprobando-archivo":
      return <Espera titulo={t.revisando} texto={t.comprobandoArchivo} />;
    case "copiando":
      return <Copia bytes={estado.bytes} />;
    case "cargando":
      return <Espera titulo={t.preparando} texto={t.cargando} />;
    case "listo":
      return <Chat wllama={estado.wllama} prompt={estado.prompt} cargaS={estado.cargaS} aviso={estado.aviso} />;
    case "error":
      return <PantallaError estado={estado} alElegirArchivo={props.alElegirArchivo} alReintentar={props.alReintentar} />;
  }
}

function Descarga({ bytes, alPausar }: { bytes: number; alPausar: () => void }) {
  const idioma = useIdioma();
  const t = PREPARAR[idioma];
  return (
    <>
      <Titular titulo={t.preparando}>{t.descargaIntro}</Titular>
      <Progreso id="progreso-descarga" etiqueta={t.descargaTutor} idioma={idioma} bytes={bytes} total={TOTAL}>
        <p className={estilos.secundario}>{t.corte}</p>
      </Progreso>
      <Boton variante="secundario" onClick={alPausar}>{t.pausar}</Boton>
      <Consejo>{t.redConsejo}</Consejo>
    </>
  );
}

function Copia({ bytes }: { bytes: number }) {
  const idioma = useIdioma();
  const t = PREPARAR[idioma];
  return (
    <>
      <Titular titulo={t.guardando}>{t.comprueba}</Titular>
      <Progreso id="progreso-copia" etiqueta={t.copia} idioma={idioma} bytes={bytes} total={TOTAL} />
    </>
  );
}

type PropsError = Pick<PropsVista, "alElegirArchivo" | "alReintentar"> & {
  estado: Extract<Estado, { tipo: "error" }>;
};

function PantallaError({ estado, alReintentar, alElegirArchivo }: PropsError) {
  const idioma = useIdioma();
  const t = PREPARAR[idioma];
  const { clase, mensaje, codigo } = estado;
  if (clase === "archivo") {
    const nombreDistinto = codigo === "nombre_distinto";
    return (
      <>
        <PanelError
          titulo={nombreDistinto ? t.nombreDistinto : t.archivoInvalido}
          mensaje={mensaje}
        >
          {nombreDistinto ? (
            <>
              {t.nombreEsperado}
              <strong className={estilo.nombre}>{NOMBRE_MODELO}</strong>
              {t.duplicado}
            </>
          ) : t.copiaCompleta}
        </PanelError>
        <SelectorArchivo alElegir={alElegirArchivo}>{t.otroArchivo}</SelectorArchivo>
        <Boton variante="secundario" onClick={alReintentar}>{t.inicio}</Boton>
      </>
    );
  }
  if (clase === "espacio") {
    return (
      <>
        <PanelError titulo={t.espacio} mensaje={mensaje}>
          {t.espacioNecesario} · {formatoGb(TOTAL, idioma)}
        </PanelError>
        <Boton onClick={alReintentar}>{t.volver}</Boton>
        <Consejo>{t.libera}</Consejo>
      </>
    );
  }
  return (
    <>
      <PanelError titulo={t.error} mensaje={mensaje} />
      <Boton onClick={alReintentar}>{t.reintentar}</Boton>
    </>
  );
}

type PropsPanel = { titulo: string; mensaje: string; children?: ReactNode };

function PanelError({ titulo, mensaje, children }: PropsPanel) {
  const t = PREPARAR[useIdioma()];
  return (
    <section role="alert" className={estilos.panelError}>
      <svg aria-hidden="true" className={estilos.iconoError} viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 3 2 20h20z" />
        <path d="M12 10v4" />
        <path d="M12 17v.5" />
      </svg>
      <h1 className={estilos.titulo}>{titulo}</h1>
      {children && <p>{children}</p>}
      <details className={estilo.ayuda}>
        <summary>{t.tecnico}</summary>
        <p className={estilo.nombre}>{mensaje}</p>
      </details>
    </section>
  );
}
