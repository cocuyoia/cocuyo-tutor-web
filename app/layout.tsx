import type { Metadata } from "next";
import { Andika, Lexend } from "next/font/google";
import "./globals.css";
import { IdiomaDocumento } from "./_ui/idioma";
import { CapturarInstalacion } from "./_ui/instalar";
import RegistroServiceWorker from "./registro-sw";

// next/font descarga las fuentes al compilar y las sirve desde el propio
// sitio: la página abre sin conexión.
const andika = Andika({
  variable: "--cocuyo-familia-texto",
  weight: ["400", "700"],
  style: ["normal"],
  subsets: ["latin"],
});

const lexend = Lexend({
  variable: "--cocuyo-familia-titulos",
  weight: ["700"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Cocuyo",
  description: "Tutor escolar de 1.º a 11.º que funciona en el navegador.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${andika.variable} ${lexend.variable}`}>
      <body>
        {children}
        <IdiomaDocumento />
        <CapturarInstalacion />
        <RegistroServiceWorker />
      </body>
    </html>
  );
}
