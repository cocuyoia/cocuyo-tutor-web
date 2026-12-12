"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { backend } from "@/lib/profesor/cliente";
import { NOMBRE_MAX, TEMA_MAX, validarNombre, validarTema } from "@/lib/profesor/panel";
import { Boton, Titular, estilos } from "../_ui/ui";
import css from "./profesor.module.css";
import UsoDeHoy from "./uso-de-hoy";

export type Aula = { id: string; codigo: string; nombre: string; tema_activo: string | null };

const NUEVA = "nueva";

async function leerAulas(): Promise<Aula[] | null> {
  const { data, error } = await backend().from("aula").select("id, codigo, nombre, tema_activo").order("created_at");
  if (error) {
    console.error("No se pudieron leer las aulas", error);
    return null;
  }
  return data as Aula[];
}

export default function Aulas() {
  const [aulas, setAulas] = useState<Aula[] | null>(null);
  const [elegida, setElegida] = useState<string>(NUEVA);
  const [fallo, setFallo] = useState(false);
  // Cada pedido vuelve a leer las aulas; `elegir` es el aula que queda a la vista.
  const [pedido, setPedido] = useState<{ vuelta: number; elegir?: string }>({ vuelta: 0 });
  const recargar = (elegir?: string) => setPedido((p) => ({ vuelta: p.vuelta + 1, elegir }));

  useEffect(() => {
    let vigente = true;
    leerAulas().then((lista) => {
      if (!vigente) return;
      setFallo(lista === null);
      if (!lista) return;
      setAulas(lista);
      setElegida((actual) =>
        pedido.elegir ?? (lista.some((a) => a.id === actual) ? actual : (lista[0]?.id ?? NUEVA)));
    });
    return () => { vigente = false; };
  }, [pedido]);

  if (fallo) return <p role="alert" className={css.columna}>No se pudieron leer tus aulas. Revisa internet y recarga la página.</p>;
  if (aulas === null) return <p role="status" className={css.columna}>Cargando tus aulas…</p>;
  const aula = aulas.find((a) => a.id === elegida);
  return (
    <div className={css.panel}>
      {aulas.length > 0 && <Selector aulas={aulas} elegida={elegida} alElegir={setElegida} />}
      {aula
        ? <PanelAula key={aula.id} aula={aula} alGuardar={() => recargar()} />
        : <CrearAula alCrear={(id) => recargar(id)} />}
    </div>
  );
}

function Selector({ aulas, elegida, alElegir }: { aulas: Aula[]; elegida: string; alElegir: (id: string) => void }) {
  const id = useId();
  return (
    <div className={`${css.grupo} ${css.selector}`}>
      <label htmlFor={id} className={estilos.etiqueta}>Aula</label>
      <select id={id} value={elegida} onChange={(e) => alElegir(e.target.value)} className={css.campo}>
        {aulas.map((a) => <option key={a.id} value={a.id}>{a.nombre} · {a.codigo}</option>)}
        <option value={NUEVA}>Crear otra aula</option>
      </select>
    </div>
  );
}

function CrearAula({ alCrear }: { alCrear: (id: string) => void }) {
  const [fallo, setFallo] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const id = useId();

  async function alEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const datos = new FormData(evento.currentTarget);
    const nombre = validarNombre(String(datos.get("nombre")));
    const tema = validarTema(String(datos.get("tema")));
    if (!nombre.ok) return setFallo(`Escribe un nombre de 1 a ${NOMBRE_MAX} caracteres.`);
    if (!tema.ok) return setFallo(`El tema tiene ${TEMA_MAX} caracteres como máximo.`);
    setEnviando(true);
    const { data, error } = await backend().from("aula")
      .insert({ nombre: nombre.valor, tema_activo: tema.valor }).select("id").single();
    setEnviando(false);
    if (error) {
      console.error("No se pudo crear el aula", error);
      return setFallo("No se pudo crear el aula. Prueba otra vez.");
    }
    alCrear((data as { id: string }).id);
  }

  return (
    <form onSubmit={alEnviar} className={`${css.formulario} ${css.columna}`}>
      <Titular titulo="Crea tu aula">
        Cocuyo genera el código que usan tus alumnos.
      </Titular>
      <div className={css.grupo}>
        <label htmlFor={`${id}-nombre`} className={estilos.etiqueta}>Nombre del aula</label>
        <input id={`${id}-nombre`} name="nombre" required maxLength={NOMBRE_MAX} autoComplete="off" className={css.campo} />
      </div>
      <div className={css.grupo}>
        <label htmlFor={`${id}-tema`} className={estilos.etiqueta}>Tema para empezar (opcional)</label>
        <input id={`${id}-tema`} name="tema" maxLength={TEMA_MAX} autoComplete="off" className={css.campo} />
      </div>
      {fallo && <p role="alert">{fallo}</p>}
      <Boton type="submit" disabled={enviando}>Crear el aula</Boton>
      <p className={estilos.secundario}>Puedes cambiar el tema después, desde el panel.</p>
    </form>
  );
}

function PanelAula({ aula, alGuardar }: { aula: Aula; alGuardar: () => void }) {
  return (
    <>
      <div className={css.tarjetas}>
        <section className={estilos.tarjeta} aria-labelledby="codigo-aula">
          <span className={estilos.etiqueta}>Código del aula {aula.nombre}</span>
          <h1 id="codigo-aula" className={css.codigo}>{aula.codigo}</h1>
          <p className={estilos.secundario}>Escribe este código en el tablero. Los alumnos entran con él, sin cuenta.</p>
          <CopiarCodigo codigo={aula.codigo} />
        </section>
        <TemaActivo aula={aula} alGuardar={alGuardar} />
      </div>
      <UsoDeHoy aulaId={aula.id} />
    </>
  );
}

function CopiarCodigo({ codigo }: { codigo: string }) {
  const [aviso, setAviso] = useState<string | null>(null);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(codigo);
      setAviso("Código copiado.");
    } catch (error) {
      console.error("No se pudo copiar el código", error);
      setAviso("No se pudo copiar. Escribe el código a mano.");
    }
  }

  return (
    <>
      <Boton variante="secundario" onClick={copiar} className={css.botonCorto}>Copiar el código</Boton>
      <p role="status" className={estilos.etiqueta}>{aviso}</p>
    </>
  );
}

function TemaActivo({ aula, alGuardar }: { aula: Aula; alGuardar: () => void }) {
  const [texto, setTexto] = useState(aula.tema_activo ?? "");
  const [aviso, setAviso] = useState<string | null>(null);
  const id = useId();

  async function alEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const tema = validarTema(texto);
    if (!tema.ok) return setAviso(`El tema tiene ${TEMA_MAX} caracteres como máximo.`);
    const { error } = await backend().from("aula").update({ tema_activo: tema.valor }).eq("id", aula.id);
    if (error) {
      console.error("No se pudo guardar el tema", error);
      return setAviso("No se pudo guardar el tema. Prueba otra vez.");
    }
    setAviso("Tema guardado.");
    alGuardar();
  }

  return (
    <form onSubmit={alEnviar} className={`${estilos.tarjeta} ${css.formulario}`}>
      <label htmlFor={id} className={estilos.etiqueta}>Tema activo</label>
      <input id={id} value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={TEMA_MAX}
        autoComplete="off" className={css.campo} />
      <p className={estilos.secundario}>
        Tus alumnos ven este tema en su pantalla. El cambio les llega cuando su equipo tiene internet.
      </p>
      <Boton type="submit" className={css.botonCorto}>Guardar el tema</Boton>
      {aviso && <p role="status">{aviso}</p>}
    </form>
  );
}
