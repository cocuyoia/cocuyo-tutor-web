"use client";

import Image from "next/image";
import Link from "next/link";
import { AREAS } from "@/lib/curriculo/areas";
import IconoArea from "../_ui/icono-area";
import { CambiarIdioma, guardarIdioma, useIdioma, type Idioma } from "../_ui/idioma";
import { GuiaProfesor } from "../_ui/guia-qr";
import Instalar from "../_ui/instalar";
import logotipo from "../_marca/logotipo-oscuro.svg";
import captura from "./tutor-pista.png";
import estilos from "./portada.module.css";
import { REPOSITORIO, TEXTOS, TIENDAS } from "./textos";

type Contenido = { nube: boolean; totalTemas: number };

export default function Portada({ nube, totalTemas }: Contenido) {
  const idioma = useIdioma();
  return (
    <ContenidoPortada idioma={idioma} nube={nube} totalTemas={totalTemas} alCambiarIdioma={() => guardarIdioma(idioma === "es" ? "en" : "es")} />
  );
}

type Props = Contenido & { idioma: Idioma; alCambiarIdioma: () => void };

export function ContenidoPortada({ idioma, nube, totalTemas, alCambiarIdioma }: Props) {
  const t = TEXTOS[idioma];
  return (
    <div className={estilos.pagina} lang={idioma}>
      <header className={estilos.cabecera}>
        <Image src={logotipo} alt="Cocuyo" width={267} height={63} className={estilos.logo} unoptimized preload />
        <CambiarIdioma idioma={idioma} alCambiar={alCambiarIdioma} />
      </header>
      <main className={estilos.contenido}>
        <Heroe idioma={idioma} />
        <AreasCurriculares idioma={idioma} totalTemas={totalTemas} />
        <Demostracion idioma={idioma} />
        <Problema idioma={idioma} />
        <Pasos idioma={idioma} nube={nube} />
        <GuiaProfesor idioma={idioma} />
        <Flujo idioma={idioma} />
        <App idioma={idioma} />
        <Aws idioma={idioma} nube={nube} />
        <section className={estilos.datos} aria-labelledby="datos">
          <h2 id="datos" className={estilos.tituloTarjeta}>{t.datosTitulo}</h2>
          <p className={estilos.secundario}>{t.datosTexto}</p>
        </section>
      </main>
      <footer className={estilos.pie}>{t.pie}</footer>
    </div>
  );
}

function Heroe({ idioma }: { idioma: Idioma }) {
  const t = TEXTOS[idioma];
  return (
    <section className={estilos.heroe} aria-labelledby="titulo">
      <div className={estilos.heroeTexto}>
        <p className={estilos.rotulo}>{t.rotulo}</p>
        <h1 id="titulo" className={estilos.titulo}>{t.titulo}</h1>
        <p className={estilos.bajada}>{t.bajada}</p>
        <div className={estilos.entradas}>
          <Link href="/tutor" className={estilos.entradaPrincipal}>
            <span className={estilos.entradaTitulo}>{t.alumno.titulo}</span>
            <span>{t.alumno.texto}</span>
          </Link>
          <Link href="/profesor" className={estilos.entradaSecundaria}>
            <span className={estilos.entradaTitulo}>{t.profesor.titulo}</span>
            <span className={estilos.secundario}>{t.profesor.texto}</span>
          </Link>
        </div>
        <div className={estilos.acciones}>
          <a className={estilos.verDemo} href="#areas-curriculares">{t.verAreas}</a>
          <a className={estilos.verDemo} href="#demostracion">{t.verDemo}</a>
          <Instalar idioma={idioma} valor={t.valorInstalacion} />
        </div>
      </div>
      <figure className={estilos.figura}>
        <Image src={captura} alt={t.altDemo} width={549} height={1126} className={estilos.captura} unoptimized preload />
        <figcaption className={estilos.pieFoto}>{t.pieDemo}</figcaption>
      </figure>
    </section>
  );
}

function AreasCurriculares({ idioma, totalTemas }: { idioma: Idioma; totalTemas: number }) {
  const t = TEXTOS[idioma];
  return (
    <section id="areas-curriculares" aria-labelledby="titulo-areas" tabIndex={-1} className={estilos.areas}>
      <div className={estilos.demoEncabezado}>
        <h2 id="titulo-areas" className={estilos.tituloSeccion}>{t.areasTitulo}</h2>
        <p className={estilos.introduccion}>{t.areasTexto(totalTemas)}</p>
      </div>
      <ul className={estilos.listaAreas}>
        {AREAS.map(({ id, ...nombre }) => (
          <li key={id}>
            <Link className={estilos.enlaceArea} href={`/tutor#area=${id}`}>
              <IconoArea area={id} className={estilos.iconoArea} />
              <span>{nombre[idioma]}</span>
              <svg className={estilos.flechaArea} width="18" height="18" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"
                aria-hidden="true" focusable="false">
                <path d="M5 12h13m-5-5 5 5-5 5" />
              </svg>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Demostracion({ idioma }: { idioma: Idioma }) {
  const t = TEXTOS[idioma];
  return (
    <section id="demostracion" aria-labelledby="demo-titulo" tabIndex={-1} className={estilos.demostracion}>
      <div className={estilos.demoEncabezado}>
        <h2 id="demo-titulo" className={estilos.tituloSeccion}>{t.demoTitulo}</h2>
        <p className={estilos.introduccion}>{t.demoIdioma}</p>
      </div>
      <div className={estilos.demoContenido}>
        <video className={estilos.video} controls playsInline preload="none" poster="/demo/tutor.jpg"
          width={640} height={820} aria-label={t.demoVideo} aria-describedby="demo-relato">
          <source src="/demo/tutor.mp4" type="video/mp4" />
        </video>
        <div className={estilos.demoRelato} id="demo-relato">
          <p>{t.demoRelato}</p>
          <dl className={estilos.transcripcion}>
            <div><dt>{t.demoPregunta}</dt><dd>{t.demoTextoPregunta}</dd></div>
            <div><dt>{t.demoPista}</dt><dd>{t.demoTextoPista}</dd></div>
          </dl>
          <p className={estilos.pieFoto}>{t.demoEdicion}</p>
        </div>
      </div>
    </section>
  );
}

function Problema({ idioma }: { idioma: Idioma }) {
  const t = TEXTOS[idioma];
  return (
    <section className={estilos.seccion} aria-labelledby="problema">
      <h2 id="problema" className={estilos.tituloSeccion}>{t.problemaTitulo}</h2>
      <p className={estilos.introduccion}>{t.problemaTexto}</p>
      <ul className={estilos.rejilla}>
        {t.cifras.map((cifra) => (
          <li key={cifra.valor} className={estilos.tarjeta}>
            <span className={estilos.cifra}>{cifra.valor}</span>
            <span>{cifra.texto}</span>
            <span className={estilos.fuente}>{cifra.fuente}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Pasos({ idioma, nube }: { idioma: Idioma; nube: boolean }) {
  const t = TEXTOS[idioma];
  return (
    <section className={estilos.seccion} aria-labelledby="como-funciona">
      <h2 id="como-funciona" className={estilos.tituloSeccion}>{t.pasosTitulo}</h2>
      <ol className={estilos.rejilla}>
        {t.pasos.map((paso, i) => (
          <li key={paso.titulo} className={estilos.tarjeta}>
            <span className={estilos.numero} aria-hidden="true">{i + 1}</span>
            <h3 className={estilos.tituloTarjeta}>{paso.titulo}</h3>
            <p className={estilos.secundario}>{paso.texto}</p>
          </li>
        ))}
      </ol>
      {nube && <p className={estilos.nota}>{t.pasoNube}</p>}
    </section>
  );
}

function Flujo({ idioma }: { idioma: Idioma }) {
  const t = TEXTOS[idioma];
  return (
    <section className={estilos.seccion} aria-labelledby="flujo">
      <h2 id="flujo" className={estilos.tituloSeccion}>{t.flujoTitulo}</h2>
      <p className={estilos.introduccion}>{t.flujoTexto}</p>
      <div className={estilos.diagrama}>
        {t.rutas.map((ruta) => (
          <div key={ruta.titulo} className={estilos.ruta}>
            <h3 className={estilos.rutaTitulo}>{ruta.titulo}</h3>
            <ol className={estilos.nodos}>
              {ruta.nodos.map((nodo) => (
                <li key={nodo} className={estilos.nodo}>{nodo}</li>
              ))}
            </ol>
          </div>
        ))}
      </div>
      <h3 className={estilos.tituloTarjeta}>{t.tecnicaTitulo}</h3>
      <ul className={`${estilos.rejilla} ${estilos.rejillaAncha}`}>
        {t.tecnica.map((pieza) => (
          <li key={pieza.titulo} className={estilos.tarjeta}>
            <h4 className={estilos.tituloTarjeta}>{pieza.titulo}</h4>
            <p className={estilos.secundario}>{pieza.texto}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function App({ idioma }: { idioma: Idioma }) {
  const t = TEXTOS[idioma];
  return (
    <section className={`${estilos.seccion} ${estilos.app}`} aria-labelledby="app">
      <h2 id="app" className={estilos.tituloSeccion}>{t.appTitulo}</h2>
      <p className={estilos.introduccion}>{t.appTexto}</p>
      <div className={estilos.tiendas}>
        <a href={TIENDAS.apple} className={estilos.tienda} rel="noopener" target="_blank">
          <span className={estilos.tiendaAntes}>{t.appleAntes}</span>
          <span className={estilos.tiendaNombre}>App Store</span>
        </a>
        <a href={TIENDAS.google} className={estilos.tienda} rel="noopener" target="_blank">
          <span className={estilos.tiendaAntes}>{t.googleAntes}</span>
          <span className={estilos.tiendaNombre}>Google Play</span>
        </a>
      </div>
      <p className={estilos.secundario}>{t.appPaises}</p>
    </section>
  );
}

function Aws({ idioma, nube }: { idioma: Idioma; nube: boolean }) {
  const t = TEXTOS[idioma];
  const piezas = nube ? [...t.aws, t.awsNube] : t.aws;
  return (
    <section className={estilos.seccion} aria-labelledby="aws">
      <h2 id="aws" className={estilos.tituloSeccion}>{t.awsTitulo}</h2>
      <p className={estilos.introduccion}>{t.awsTexto}</p>
      <ul className={estilos.rejilla}>
        {piezas.map((pieza) => (
          <li key={pieza.titulo} className={estilos.tarjeta}>
            <h3 className={estilos.tituloTarjeta}>{pieza.titulo}</h3>
            <p className={estilos.secundario}>{pieza.texto}</p>
          </li>
        ))}
      </ul>
      <a href={REPOSITORIO} className={estilos.enlace} rel="noopener" target="_blank">
        {t.repositorio}
      </a>
    </section>
  );
}
