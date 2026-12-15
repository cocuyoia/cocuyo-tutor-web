"use client";

import { CambiarIdioma, useIdioma } from "../_ui/idioma";
import Instalar from "../_ui/instalar";
import { Cabecera, estilos } from "../_ui/ui";
import estilo from "./preparar.module.css";
import { PREPARAR } from "./textos";

export function CabeceraTutor() {
  const idioma = useIdioma();
  return (
    <Cabecera>
      <div className={estilo.accionesCabecera}>
        <Instalar compacto idioma={idioma} />
        <CambiarIdioma compacto idioma={idioma} />
      </div>
    </Cabecera>
  );
}

export function TextoAvisoNavegador() {
  const t = PREPARAR[useIdioma()];
  return (
    <>
      <h1 className={estilos.titulo}>{t.navegador}</h1>
      <p>{t.navegadorAyuda}</p>
    </>
  );
}
