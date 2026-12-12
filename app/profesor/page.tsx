import type { Metadata } from "next";
import Profesor from "./profesor";
import css from "./profesor.module.css";

export const metadata: Metadata = {
  title: "Cocuyo: panel del profesor",
  description: "El profesor crea su aula, elige el tema y ve conteos anónimos de uso.",
  robots: { index: false },
};

export default function PaginaProfesor() {
  return (
    <main className={css.pantalla}>
      <Profesor />
    </main>
  );
}
