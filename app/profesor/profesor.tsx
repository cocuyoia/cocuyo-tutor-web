"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { backend } from "@/lib/profesor/cliente";
import { Boton, Cabecera, Titular, estilos } from "../_ui/ui";
import Aulas from "./aulas";
import css from "./profesor.module.css";

type Sesion = "cargando" | "sin_sesion" | "con_sesion";

export default function Profesor() {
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
        <span className={css.insignia}>Profesor</span>
        {sesion === "con_sesion" && <Boton variante="secundario" onClick={salir} className={css.salir}>Salir</Boton>}
      </Cabecera>
      {sesion === "cargando" && <p role="status" className={css.columna}>Revisando tu sesión…</p>}
      {sesion === "sin_sesion" && <Acceso alEntrar={() => setSesion("con_sesion")} />}
      {sesion === "con_sesion" && <Aulas />}
    </>
  );
}

const MENSAJES: Record<string, string> = {
  PASSWORD_TOO_SHORT: "La contraseña es muy corta. Usa al menos 8 caracteres.",
  INVALID_EMAIL_OR_PASSWORD: "El correo o la contraseña no coinciden.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Ya hay una cuenta con ese correo. Entra con ella.",
};

function mensajeDe(error: { code?: string; status?: number }): string {
  if (error.status === 0) return "No hay conexión con Cocuyo. Revisa internet y prueba otra vez.";
  return (error.code && MENSAJES[error.code]) ?? "No se pudo completar. Prueba otra vez.";
}

function Acceso({ alEntrar }: { alEntrar: () => void }) {
  const [modo, setModo] = useState<"registro" | "entrada">("registro");
  const [fallo, setFallo] = useState<string | null>(null);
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
      <Titular titulo={registro ? "Crea tu cuenta de profesor" : "Entra a tu panel"}>
        Solo el profesor tiene cuenta. Los alumnos no dan datos.
      </Titular>
      {registro && <Campo id={`${id}-nombre`} nombre="nombre" etiqueta="Tu nombre" autoComplete="name" />}
      <Campo id={`${id}-correo`} nombre="correo" etiqueta="Tu correo" tipo="email" autoComplete="email" />
      <Campo id={`${id}-clave`} nombre="clave" etiqueta={registro ? "Una contraseña" : "Tu contraseña"} tipo="password"
        autoComplete={registro ? "new-password" : "current-password"} />
      {fallo && <p id={`${id}-fallo`} role="alert">{fallo}</p>}
      <Boton type="submit" disabled={enviando}>{registro ? "Crear la cuenta" : "Entrar"}</Boton>
      <Boton type="button" variante="secundario" onClick={() => { setModo(registro ? "entrada" : "registro"); setFallo(null); }}>
        {registro ? "Ya tengo cuenta" : "Crear una cuenta nueva"}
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
