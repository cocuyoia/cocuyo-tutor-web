"use client";

import Link from "next/link";
import { useEffect, useId, useState, type FormEvent } from "react";
import { backend } from "@/lib/profesor/cliente";
import { GuiaProfesor } from "../_ui/guia-qr";
import { CambiarIdioma, useIdioma } from "../_ui/idioma";
import { Boton, Cabecera, Titular, estilos } from "../_ui/ui";
import Aulas from "./aulas";
import css from "./profesor.module.css";
import { PROFESOR } from "./textos";

type Sesion = "cargando" | "sin_sesion" | "con_sesion";

export default function Profesor() {
  const idioma = useIdioma();
  const t = PROFESOR[idioma];
  const [sesion, setSesion] = useState<Sesion>("cargando");

  useEffect(() => {
    let vigente = true;
    backend().auth.getSession().then(({ data, error }) => {
      if (!vigente) return;
      if (error) console.error("No se pudo leer la sesión del profesor", error);
      setSesion(data?.session?.user ? "con_sesion" : "sin_sesion");
    });
    return () => { vigente = false; };
  }, []);

  async function salir() {
    const { error } = await backend().auth.signOut();
    if (error) console.error("No se pudo cerrar la sesión", error);
    setSesion("sin_sesion");
  }

  return (
    <>
      <Cabecera>
        <span className={css.insignia}>{t.profesor}</span>
        <CambiarIdioma idioma={idioma} />
        {sesion === "con_sesion" && <Boton variante="secundario" onClick={salir} className={css.salir}>{t.salir}</Boton>}
      </Cabecera>
      <div className={`${css.ayuda} ${css.columna}`}>
        <Link href="/#demostracion">{t.verDemo}</Link>
        <GuiaProfesor idioma={idioma} />
      </div>
      {sesion === "cargando" && <p role="status" className={css.columna}>{t.cargandoSesion}</p>}
      {sesion === "sin_sesion" && <Acceso alEntrar={() => setSesion("con_sesion")} />}
      {sesion === "con_sesion" && <Aulas />}
    </>
  );
}

type FalloAcceso = keyof typeof PROFESOR.es.acceso;

const MENSAJES: Partial<Record<string, FalloAcceso>> = {
  PASSWORD_TOO_SHORT: "clave",
  INVALID_EMAIL_OR_PASSWORD: "correo",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "existe",
};

function mensajeDe(error: { code?: string; status?: number }): FalloAcceso {
  if (error.status === 0) return "conexion";
  return MENSAJES[error.code ?? ""] ?? "general";
}

function Acceso({ alEntrar }: { alEntrar: () => void }) {
  const t = PROFESOR[useIdioma()];
  const [modo, setModo] = useState<"registro" | "entrada">("registro");
  const [fallo, setFallo] = useState<FalloAcceso | null>(null);
  const [enviando, setEnviando] = useState(false);
  const id = useId();
  const registro = modo === "registro";

  async function alEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const datos = new FormData(evento.currentTarget);
    const email = String(datos.get("correo")).trim();
    const password = String(datos.get("clave"));
    setEnviando(true);
    setFallo(null);
    const auth = backend().auth;
    const { error } = registro
      ? await auth.signUp.email({ email, password, name: String(datos.get("nombre")).trim() })
      : await auth.signIn.email({ email, password });
    setEnviando(false);
    if (error) {
      console.error("Acceso del profesor rechazado", error.code, error.message);
      setFallo(mensajeDe(error));
      return;
    }
    alEntrar();
  }

  return (
    <form onSubmit={alEnviar} className={`${css.formulario} ${css.columna}`} aria-describedby={fallo ? `${id}-fallo` : undefined}>
      <Titular titulo={registro ? t.registro : t.entrada}>
        {t.cuenta}
      </Titular>
      {registro && <Campo id={`${id}-nombre`} nombre="nombre" etiqueta={t.nombre} autoComplete="name" />}
      <Campo id={`${id}-correo`} nombre="correo" etiqueta={t.correo} tipo="email" autoComplete="email" />
      <Campo id={`${id}-clave`} nombre="clave" etiqueta={registro ? t.claveNueva : t.clave} tipo="password"
        autoComplete={registro ? "new-password" : "current-password"} />
      {fallo && <p id={`${id}-fallo`} role="alert">{t.acceso[fallo]}</p>}
      <Boton type="submit" disabled={enviando}>{registro ? t.crearCuenta : t.entrar}</Boton>
      <Boton type="button" variante="secundario" onClick={() => { setModo(registro ? "entrada" : "registro"); setFallo(null); }}>
        {registro ? t.yaCuenta : t.cuentaNueva}
      </Boton>
    </form>
  );
}

type PropsCampo = { id: string; nombre: string; etiqueta: string; tipo?: string; autoComplete: string };

function Campo({ id, nombre, etiqueta, tipo = "text", autoComplete }: PropsCampo) {
  return (
    <div className={css.grupo}>
      <label htmlFor={id} className={estilos.etiqueta}>{etiqueta}</label>
      <input id={id} name={nombre} type={tipo} autoComplete={autoComplete} required className={css.campo} />
    </div>
  );
}
