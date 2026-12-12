import type { Metadata } from "next";
import { Cabecera, estilos } from "../_ui/ui";
import AvisoConexion from "./aviso-conexion";
import AvisoNavegador, { ScriptNavegador } from "./aviso-navegador";
import Tutor from "./tutor";

export const metadata: Metadata = {
  title: "Cocuyo: tutor de matemáticas",
  description:
    "Tutor de matemáticas en el navegador. Sin conexión responde el modelo del equipo; con conexión puede responder la nube, que recibe la conversación y no la guarda.",
};

// Cada pantalla de <Tutor /> pone su propio h1.
export default function PaginaTutor() {
  return (
    <main className={estilos.pantalla}>
      <Cabecera />
      <AvisoConexion />
      <AvisoNavegador />
      <div id="tutor-contenido" className={estilos.contenido} suppressHydrationWarning>
        <Tutor />
      </div>
      <ScriptNavegador />
    </main>
  );
}
