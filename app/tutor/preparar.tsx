"use client";

import { useId, useSyncExternalStore, type ChangeEvent } from "react";
import { tipoArchivoAceptado } from "@/lib/modelo/archivo-local";
import { NOMBRE_MODELO } from "@/lib/modelo/esperado";
import { GuiaAlumno } from "../_ui/guia-qr";
import { useIdioma, type Idioma } from "../_ui/idioma";
import { useEstadoSinConexion } from "../_ui/sin-conexion";
import { Boton, estilos, formatoGb, formatoTamaño } from "../_ui/ui";
import { useConexion } from "./aviso-conexion";
import estilo from "./preparar.module.css";
import { AreaElegida } from "./curriculo";
import { PREPARAR } from "./textos";

type Props = {
  guardado: number;
  total: number;
  alDescargar: () => void;
  alElegir: (archivo: File) => void;
};

export default function Preparar({ guardado, total, alDescargar, alElegir }: Props) {
  const idioma = useIdioma();
  const t = PREPARAR[idioma];
  const estado = useEstadoSinConexion();
  return (
    <div className={estilo.preparar}>
      <h1>{t.titulo}</h1>
      <AreaElegida />
      <p className={estilo.intro}>{t.intro}</p>
      <SelectorArchivo alElegir={alElegir}>{t.elegir}</SelectorArchivo>
      <GuiaAlumno idioma={idioma} estado={estado} />
      <details className={estilo.ayuda}>
        <summary>{t.donde}</summary>
        <div>
          {t.archivos.map((paso) => <p key={paso}>{paso}</p>)}
          <p>{t.nombre}<strong className={estilo.nombre}>{NOMBRE_MODELO}</strong></p>
          <p>{t.duplicado}</p>
        </div>
      </details>
      <OpcionesDescarga idioma={idioma} guardado={guardado} total={total} alDescargar={alDescargar} />
    </div>
  );
}

function OpcionesDescarga({ idioma, guardado, total, alDescargar }: Omit<Props, "alElegir"> & { idioma: Idioma }) {
  const enLinea = useConexion();
  const t = PREPARAR[idioma];
  const parcial = guardado > 0 && guardado < total;
  return (
    <div className={estilo.alternativa}>
      {guardado === total ? (
        <Boton variante="secundario" onClick={alDescargar}>{t.verificar}</Boton>
      ) : (
        <>
          <h2>{t.falta}</h2>
          <Boton variante="secundario" className={estilo.control} onClick={alDescargar}
            disabled={!enLinea} aria-describedby={enLinea ? undefined : "aviso-conexion"}>
            <IconoDescarga />
            <span>{parcial ? t.reanudar : t.descargar}</span>
            <span className={estilo.tamano}>{formatoGb(total, idioma)}</span>
          </Boton>
          {parcial && <p className={estilo.guardado}>{formatoTamaño(guardado, idioma)} {t.guardado}</p>}
        </>
      )}
    </div>
  );
}

const sinSuscripcion = () => () => {};

export function SelectorArchivo({ alElegir, children }: { alElegir: (archivo: File) => void; children: string }) {
  const id = useId();
  const aceptado = useSyncExternalStore(
    sinSuscripcion,
    () => tipoArchivoAceptado(navigator.userAgent),
    () => undefined,
  );

  function alCambiar(evento: ChangeEvent<HTMLInputElement>) {
    const archivo = evento.currentTarget.files?.[0];
    // Vaciar el control permite volver a elegir el mismo archivo.
    evento.currentTarget.value = "";
    if (archivo) alElegir(archivo);
  }

  return (
    <label htmlFor={id} className={`${estilos.boton} ${estilos.principal} ${estilo.control} ${estilo.selector}`}>
      <IconoCarpeta />
      {children}
      <input className={estilos.oculto} id={id} type="file" accept={aceptado} onChange={alCambiar} />
    </label>
  );
}

function IconoCarpeta() {
  return (
    <svg aria-hidden="true" className={estilos.icono} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    </svg>
  );
}

function IconoDescarga() {
  return (
    <svg aria-hidden="true" className={estilos.icono} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v12m-5-5 5 5 5-5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
    </svg>
  );
}
