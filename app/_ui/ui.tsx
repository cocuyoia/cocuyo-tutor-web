import Image from "next/image";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import logotipo from "../_marca/logotipo-oscuro.svg";
import type { Idioma } from "./idioma";
import estilos from "./ui.module.css";

export { estilos };

// DESIGN.md: la página usa el archivo del logo, no la palabra con una fuente.
export function Cabecera({ children }: { children?: ReactNode }) {
  return (
    <header className={estilos.cabecera}>
      <Image src={logotipo} alt="Cocuyo" className={estilos.logo} unoptimized preload />
      {children}
    </header>
  );
}

export function Titular({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div className={estilos.titular}>
      <h1 className={estilos.titulo}>{titulo}</h1>
      {children && <p className={estilos.secundario}>{children}</p>}
    </div>
  );
}

type PropsBoton = ButtonHTMLAttributes<HTMLButtonElement> & { variante?: "principal" | "secundario" };

export function Boton({ variante = "principal", className, ...resto }: PropsBoton) {
  const tipo = variante === "principal" ? estilos.principal : estilos.secundarioBoton;
  return <button type="button" {...resto} className={`${estilos.boton} ${tipo} ${className ?? ""}`} />;
}

const formatoNumero = (numero: number, idioma: Idioma, maximumFractionDigits: number) =>
  new Intl.NumberFormat(idioma, { maximumFractionDigits }).format(numero);

export const formatoGb = (bytes: number, idioma: Idioma = "es") =>
  `${formatoNumero(bytes / 1e9, idioma, 2)} GB`;

export const formatoTamaño = (bytes: number, idioma: Idioma = "es") =>
  bytes < 1e9 ? `${formatoNumero(bytes / 1e6, idioma, 0)} MB` : formatoGb(bytes, idioma);

type PropsProgreso = { id: string; etiqueta: string; bytes: number; total: number; idioma: Idioma; children?: ReactNode };

// La cifra va fuera de la barra, como en la BarraProgreso de cocuyo-app:
// sobre la mitad llena y la mitad vacía ningún color de texto cumple 4,5:1.
export function Progreso({ id, etiqueta, bytes, total, idioma, children }: PropsProgreso) {
  const porcentaje = Math.floor((bytes / total) * 100);
  const texto = `${formatoTamaño(bytes, idioma)} ${idioma === "es" ? "de" : "of"} ${formatoGb(total, idioma)}`;
  return (
    <div className={estilos.tarjeta}>
      <div className={estilos.cifras}>
        <span className={estilos.porcentaje}>{porcentaje} %</span>
        <span id={`${id}-texto`} className={`${estilos.etiqueta} ${estilos.secundario}`}>
          {texto}
        </span>
      </div>
      <div
        id={id}
        role="progressbar"
        aria-label={etiqueta}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={porcentaje}
        aria-valuetext={`${porcentaje} %: ${texto}`}
        className={estilos.barra}
      >
        <div className={estilos.relleno} style={{ width: `${porcentaje}%` }} />
      </div>
      {children}
    </div>
  );
}

export function Consejo({ children }: { children: ReactNode }) {
  return (
    <div className={estilos.consejo}>
      <IconoInfo className={`${estilos.icono} ${estilos.iconoConsejo}`} />
      <p>{children}</p>
    </div>
  );
}

export function IconoInfo({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <path d="M12 7.5v.5" />
    </svg>
  );
}
