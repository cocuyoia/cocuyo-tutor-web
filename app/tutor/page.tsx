import type { Metadata } from "next";
import { estilos } from "../_ui/ui";
import { CabeceraTutor } from "./cabecera-tutor";
import AvisoConexion from "./aviso-conexion";
import AvisoNavegador, { ScriptNavegador } from "./aviso-navegador";
import Tutor from "./tutor";
import estilo from "./preparar.module.css";

export const metadata: Metadata = {
  title: "Cocuyo: tutor escolar de 1.º a 11.º",
  description:
    "Tutor escolar de siete áreas en el navegador. Sin conexión responde el modelo del equipo; con conexión puede responder la nube, que recibe la conversación y no la guarda.",
};

// Cada pantalla de <Tutor /> pone su propio h1.
export default function PaginaTutor() {
  return (
    <main className={`${estilos.pantalla} ${estilo.pantalla}`}>
      <CabeceraTutor />
      <AvisoConexion />
      <AvisoNavegador />
      <div id="tutor-contenido" className={estilos.contenido} suppressHydrationWarning>
        <Tutor />
      </div>
      <ScriptNavegador />
    </main>
  );
}
