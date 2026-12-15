"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { Boton } from "./ui";
import estilos from "./instalar.module.css";

const MODO_INDEPENDIENTE = "(display-mode: standalone)";
type AvisoInstalacion = Event & { prompt: () => Promise<unknown> };
const oyentes = new Set<() => void>();
let avisoDisponible: AvisoInstalacion | null = null;
let instalada = false;

function avisar() {
  oyentes.forEach((oyente) => oyente());
}

function suscribir(oyente: () => void) {
  oyentes.add(oyente);
  return () => { oyentes.delete(oyente); };
}

// El layout conserva el aviso nativo al navegar entre la portada y el tutor.
export function CapturarInstalacion() {
  useEffect(() => {
    const modo = window.matchMedia(MODO_INDEPENDIENTE);
    function alOfrecer(evento: Event) {
      const aviso = evento as AvisoInstalacion;
      if (typeof aviso.prompt !== "function") return;
      evento.preventDefault();
      avisoDisponible = aviso;
      avisar();
    }
    function alInstalar() {
      instalada = true;
      avisoDisponible = null;
      avisar();
    }

    window.addEventListener("beforeinstallprompt", alOfrecer);
    window.addEventListener("appinstalled", alInstalar);
    modo.addEventListener("change", avisar);
    return () => {
      window.removeEventListener("beforeinstallprompt", alOfrecer);
      window.removeEventListener("appinstalled", alInstalar);
      modo.removeEventListener("change", avisar);
    };
  }, []);
  return null;
}

function estaInstalada() {
  const dispositivo = navigator as Navigator & { standalone?: boolean };
  return instalada || dispositivo.standalone === true || window.matchMedia(MODO_INDEPENDIENTE).matches;
}

export function plataformaInstalacion({ userAgent, maxTouchPoints }: Pick<Navigator, "userAgent" | "maxTouchPoints">) {
  if (/iPhone|iPad|iPod/i.test(userAgent) || (/Macintosh/i.test(userAgent) && maxTouchPoints > 1)) return "ios";
  if (/Android/i.test(userAgent)) return "android";
  return "escritorio";
}

const TEXTOS = {
  es: {
    instalar: "Instalar Cocuyo",
    corto: "Instalar",
    ahora: "Instalar ahora",
    cerrar: "Cerrar",
    opcional: "También puedes usarlo sin instalar.",
    avisoFallido: "No se abrió el aviso de instalación. Sigue estos pasos.",
    manual: {
      ios: [
        "Abre esta página en Safari.",
        <>Toca <strong>Compartir</strong> y elige <strong>Añadir a pantalla de inicio</strong>.</>,
        <>Activa <strong>Abrir como app web</strong> y toca <strong>Añadir</strong>.</>,
      ],
      android: [
        "Abre el menú de Chrome.",
        <>Elige <strong>Instalar aplicación</strong> o <strong>Añadir a pantalla de inicio</strong>.</>,
      ],
      escritorio: [<>En Chrome o Edge, pulsa el <strong>icono de instalación</strong> si aparece en la barra de direcciones.</>],
    },
    sinConexion: "Antes de desconectarte",
    pasos: [
      "Abre Cocuyo desde su icono con internet.",
      "Elige el archivo y espera a que abra el chat.",
      "Cierra Cocuyo y vuelve a abrirlo en modo avión.",
      "Conserva el archivo original.",
    ],
  },
  en: {
    instalar: "Install Cocuyo",
    corto: "Install",
    ahora: "Install now",
    cerrar: "Close",
    opcional: "You can also use Cocuyo without installing it.",
    avisoFallido: "The install prompt did not open. Follow these steps.",
    manual: {
      ios: [
        "Open this page in Safari.",
        <>Tap <strong>Share</strong> and choose <strong>Add to Home Screen</strong>.</>,
        <>Turn on <strong>Open as Web App</strong> and tap <strong>Add</strong>.</>,
      ],
      android: [
        "Open the Chrome menu.",
        <>Choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.</>,
      ],
      escritorio: [<>In Chrome or Edge, select the <strong>install icon</strong> if it appears in the address bar.</>],
    },
    sinConexion: "Before you go offline",
    pasos: [
      "Open Cocuyo from its icon while online.",
      "Choose the file and wait for the chat to open.",
      "Close Cocuyo and reopen it in airplane mode.",
      "Keep the original file.",
    ],
  },
} as const;

type Props = { idioma?: keyof typeof TEXTOS; compacto?: boolean; valor?: string };

export default function Instalar({ idioma = "es", compacto = false, valor }: Props) {
  const instalada = useSyncExternalStore(suscribir, estaInstalada, () => false);
  const dialogo = useRef<HTMLDialogElement>(null);
  const t = TEXTOS[idioma];
  if (instalada) return null;

  function abrir() {
    const panel = dialogo.current;
    if (!panel) return;
    panel.showModal();
    panel.scrollTop = 0;
  }

  return (
    <div className={compacto ? estilos.compacto : estilos.entrada}>
      <button type="button" aria-label={t.instalar} aria-haspopup="dialog" className={estilos.invitacion}
        onClick={abrir}>
        <IconoInstalar />
        <span>{compacto ? t.corto : t.instalar}</span>
      </button>
      {valor && <p className={estilos.valor}>{valor}</p>}
      <DialogoInstalacion idioma={idioma} dialogo={dialogo} />
    </div>
  );
}

type PropsDialogo = {
  idioma: keyof typeof TEXTOS;
  dialogo: React.RefObject<HTMLDialogElement | null>;
};

function DialogoInstalacion({ idioma, dialogo }: PropsDialogo) {
  const titulo = useId();
  const cerrar = useRef<HTMLButtonElement>(null);
  const [estadoAviso, setEstadoAviso] = useState<"listo" | "esperando" | "fallo">("listo");
  const aviso = useSyncExternalStore(suscribir, () => avisoDisponible, () => null);
  const plataforma = useSyncExternalStore(suscribir, () => plataformaInstalacion(navigator), () => "escritorio" as const);
  const t = TEXTOS[idioma];

  async function instalar() {
    const aviso = avisoDisponible;
    if (!aviso) return;
    avisoDisponible = null;
    setEstadoAviso("esperando");
    avisar();
    try {
      await aviso.prompt();
      setEstadoAviso("listo");
    } catch {
      setEstadoAviso("fallo");
    } finally {
      if (dialogo.current?.open) cerrar.current?.focus({ preventScroll: true });
    }
  }

  return (
    <dialog ref={dialogo} aria-labelledby={titulo} className={estilos.dialogo} lang={idioma}>
      <div className={estilos.panel}>
        <CabeceraDialogo id={titulo} titulo={t.instalar} cerrar={t.cerrar} control={cerrar} />
        <p>{t.opcional}</p>
        {aviso || estadoAviso === "esperando" ? (
          <Boton onClick={instalar} disabled={estadoAviso === "esperando"}>{t.ahora}</Boton>
        ) : (
          <>
            {estadoAviso === "fallo" && <p role="status">{t.avisoFallido}</p>}
            {t.manual[plataforma].map((paso, i) => <p key={i}>{paso}</p>)}
          </>
        )}
        <Preparacion titulo={t.sinConexion} pasos={t.pasos} />
      </div>
    </dialog>
  );
}

function CabeceraDialogo({ id, titulo, cerrar, control }: {
  id: string;
  titulo: string;
  cerrar: string;
  control: React.RefObject<HTMLButtonElement | null>;
}) {
  return (
    <div className={estilos.cabecera}>
      <form method="dialog">
        <button type="submit" ref={control} className={estilos.cerrar} aria-label={cerrar}>
          <IconoCerrar />
        </button>
      </form>
      <h2 id={id}><IconoInstalar />{titulo}</h2>
    </div>
  );
}

function Preparacion({ titulo, pasos }: { titulo: string; pasos: readonly string[] }) {
  return (
    <div className={estilos.preparacion}>
      <h3>{titulo}</h3>
      <ol>{pasos.map((paso) => <li key={paso}>{paso}</li>)}</ol>
    </div>
  );
}

function IconoInstalar() {
  return (
    <svg className={estilos.icono} aria-hidden="true" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v12m-4-4 4 4 4-4M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
    </svg>
  );
}

function IconoCerrar() {
  return (
    <svg className={estilos.icono} aria-hidden="true" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}
