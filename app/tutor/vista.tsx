"use client";

import type { Wllama } from "@wllama/wllama";
import { useId, useSyncExternalStore, type ChangeEvent, type ReactNode } from "react";
import { tipoArchivoAceptado } from "@/lib/modelo/archivo-local";
import { MODELO_ESPERADO, NOMBRE_MODELO } from "@/lib/modelo/esperado";
import { Boton, Consejo, Opcion, Progreso, Titular, estilos, formatoGb, formatoTamaño } from "../_ui/ui";
import Chat from "./chat";

export type ClaseError = "archivo" | "espacio" | "general";

export type Estado =
  | { tipo: "comprobando" }
  | { tipo: "sin-modelo"; guardado: number }
  | { tipo: "elegir-archivo" }
  | { tipo: "descargando"; bytes: number }
  | { tipo: "verificando" }
  | { tipo: "comprobando-archivo" }
  | { tipo: "copiando"; bytes: number }
  | { tipo: "cargando" }
  | { tipo: "listo"; wllama: Wllama; prompt: string; cargaS: number; aviso: string | null }
  | { tipo: "error"; clase: ClaseError; mensaje: string };

type PropsVista = {
  estado: Estado;
  alDescargar: () => void;
  alElegirArchivo: (archivo: File) => void;
  alPausar: () => void;
  alReintentar: () => void;
  alIrAArchivo: () => void;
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
  switch (estado.tipo) {
    case "comprobando":
      return <Espera titulo="Preparamos a tu tutor" texto="Comprobando si el tutor ya está en este navegador…" />;
    case "sin-modelo":
      return <Preparar guardado={estado.guardado} alDescargar={props.alDescargar} alIrAArchivo={props.alIrAArchivo} />;
    case "elegir-archivo":
      return <Archivo alElegir={props.alElegirArchivo} alVolver={props.alReintentar} />;
    case "descargando":
      return <Descarga bytes={estado.bytes} alPausar={props.alPausar} />;
    case "verificando":
      return (
        <Espera titulo="Preparamos a tu tutor" texto="Comprobando que el archivo descargado está completo y sin cambios…" />
      );
    case "comprobando-archivo":
      return <Espera titulo="Revisando el archivo" texto="Comprobando el archivo…" />;
    case "copiando":
      return <Copia bytes={estado.bytes} />;
    case "cargando":
      return <Espera titulo="Preparamos a tu tutor" texto="Cargando el tutor en la memoria…" />;
    case "listo":
      return <Chat wllama={estado.wllama} prompt={estado.prompt} cargaS={estado.cargaS} aviso={estado.aviso} />;
    case "error":
      return <PantallaError clase={estado.clase} mensaje={estado.mensaje} {...props} />;
  }
}

type PropsPreparar = { guardado: number; alDescargar: () => void; alIrAArchivo: () => void };

function Preparar({ guardado, alDescargar, alIrAArchivo }: PropsPreparar) {
  return (
    <>
      <Titular titulo="¿Cómo preparamos a tu tutor?">
        El tutor se guarda en este equipo. Después funciona sin internet.
      </Titular>
      <div className={estilos.lista}>
        <Opcion titulo="Descargar el tutor" alTocar={alDescargar}>
          {formatoGb(TOTAL)}. Se hace una sola vez. Usa Wi-Fi.
          {guardado > 0 && ` Ya hay ${formatoTamaño(guardado)} guardados: la descarga sigue desde ahí.`}
        </Opcion>
        <Opcion titulo="Cargar el tutor desde un archivo" alTocar={alIrAArchivo}>
          Tu profesor te pasa el archivo por USB o Quick Share. No necesitas internet.
        </Opcion>
      </div>
    </>
  );
}

function Descarga({ bytes, alPausar }: { bytes: number; alPausar: () => void }) {
  return (
    <>
      <Titular titulo="Preparamos a tu tutor">El tutor se guarda en este equipo. La descarga se hace una sola vez.</Titular>
      <Progreso id="progreso-descarga" etiqueta="Descarga del tutor" bytes={bytes} total={TOTAL}>
        <p className={estilos.secundario}>Si la conexión se corta, la descarga sigue donde quedó.</p>
      </Progreso>
      <Boton variante="secundario" onClick={alPausar}>Pausar la descarga</Boton>
      <Consejo>Usa Wi-Fi para la descarga. Después, el tutor funciona sin internet.</Consejo>
    </>
  );
}

function Copia({ bytes }: { bytes: number }) {
  return (
    <>
      <Titular titulo="Guardando el tutor en este equipo">El archivo está bien. Lo guardamos para la próxima vez.</Titular>
      <Progreso id="progreso-copia" etiqueta="Copia del tutor" bytes={bytes} total={TOTAL} />
    </>
  );
}

const sinSuscripcion = () => () => {};

function Archivo({ alElegir, alVolver }: { alElegir: (archivo: File) => void; alVolver: () => void }) {
  const id = useId();
  const aceptado = useSyncExternalStore(
    sinSuscripcion,
    () => tipoArchivoAceptado(navigator.userAgent),
    () => undefined,
  );
  const alCambiar = (evento: ChangeEvent<HTMLInputElement>) => {
    const archivo = evento.target.files?.[0];
    if (archivo) alElegir(archivo);
  };
  return (
    <>
      <Titular titulo="Carga el tutor desde un archivo">
        Busca el archivo <span className={estilos.destacado}>{NOMBRE_MODELO}</span> en tu memoria USB o en Descargas.
      </Titular>
      <label htmlFor={id} className={estilos.zonaArchivo}>
        <IconoArchivo />
        <span className={estilos.opcionTitulo}>Cargar el tutor desde un archivo</span>
        <span className={estilos.secundario}>Elegir el archivo</span>
        <input id={id} type="file" accept={aceptado} onChange={alCambiar} />
      </label>
      <Boton variante="secundario" onClick={alVolver}>Volver</Boton>
      <Consejo>Si este navegador no guarda el archivo, te lo pedimos otra vez la próxima vez.</Consejo>
    </>
  );
}

function IconoArchivo() {
  return (
    <svg aria-hidden="true" className={estilos.iconoArchivo} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
      <path d="M12 12v6" />
      <path d="m9 15 3-3 3 3" />
    </svg>
  );
}

type PropsError = PropsVista & { clase: ClaseError; mensaje: string };

function PantallaError({ clase, mensaje, alReintentar, alDescargar, alIrAArchivo }: PropsError) {
  if (clase === "archivo") {
    return (
      <>
        <PanelError titulo="Este archivo no es el tutor de Cocuyo" mensaje={mensaje}>
          El archivo está incompleto o es otro. No lo cargamos para cuidar tu equipo.
        </PanelError>
        <div className={estilos.acciones}>
          <Boton onClick={alIrAArchivo}>Elegir otro archivo</Boton>
          <Boton variante="secundario" onClick={alDescargar}>Descargar el tutor</Boton>
        </div>
        <Consejo>
          Pide a tu profesor el archivo {NOMBRE_MODELO} de {formatoGb(TOTAL)}.
        </Consejo>
      </>
    );
  }
  if (clase === "espacio") {
    return (
      <>
        <PanelError titulo="No hay espacio para guardar el tutor" mensaje={mensaje}>
          El tutor necesita {formatoGb(TOTAL)} libres en este equipo.
        </PanelError>
        <Boton onClick={alReintentar}>Volver</Boton>
        <Consejo>Libera espacio en este equipo y vuelve a intentarlo.</Consejo>
      </>
    );
  }
  return (
    <>
      <PanelError titulo="No se pudo preparar el tutor" mensaje={mensaje} />
      <Boton onClick={alReintentar}>Reintentar</Boton>
    </>
  );
}

type PropsPanel = { titulo: string; mensaje: string; children?: ReactNode };

function PanelError({ titulo, mensaje, children }: PropsPanel) {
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
      <p className={`${estilos.etiqueta} ${estilos.secundario}`}>Detalle: {mensaje}</p>
    </section>
  );
}
