import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { Wllama } from "@wllama/wllama";
import { EstadoPista } from "./chat";
import Profesor from "../profesor/profesor";
import PaginaTutor from "./page";
import Vista, { type Estado } from "./vista";

vi.mock("../_ui/idioma", async (original) => ({
  ...await original<typeof import("../_ui/idioma")>(),
  useIdioma: () => "en",
}));

vi.mock("../_marca/logotipo-oscuro.svg", () => ({
  default: { src: "/logotipo-oscuro.svg", width: 267, height: 63 },
}));

function pintar(estado: Estado) {
  return renderToStaticMarkup(
    <Vista estado={estado} alDescargar={vi.fn()} alElegirArchivo={vi.fn()}
      alPausar={vi.fn()} alReintentar={vi.fn()} />,
  );
}

describe("Interfaz en inglés", () => {
  it("traduce la instalación y la guía QR sin cambiar el selector de archivo", () => {
    const pagina = renderToStaticMarkup(<PaginaTutor />);
    expect(pagina).toContain('aria-label="Install Cocuyo"');
    expect(pagina).toContain('aria-label="ES · Español. Ver la página en español"');
    expect(pagina).toContain('<span lang="es">ES</span>');
    const preparar = pintar({ tipo: "sin-modelo", guardado: 0 });
    expect(preparar).toContain("Receive by QR");
    expect(preparar).toContain("Wi-Fi QR");
    expect(preparar).toContain("download QR");
    expect(preparar).toMatch(/Choose file.*type="file"/);
    expect(preparar).not.toContain("Ready to study offline");
  });

  it("traduce el progreso y el tamaño de la descarga", () => {
    const html = pintar({ tipo: "descargando", bytes: 245_000_000 });
    expect(html).toContain('aria-label="Tutor download"');
    expect(html).toContain("245 MB of 1.27 GB");
    expect(html).toContain("Pause download");
  });

  it("ofrece el chat en inglés y anuncia el alcance sin service worker", () => {
    const wllama = { isMultithread: () => true } as Wllama;
    const html = pintar({ tipo: "listo", wllama, prompt: "", cargaS: 1, aviso: "solo-sesion" });
    expect(html).toContain("Talk to the tutor");
    expect(html).toContain("You can study offline in this session");
    expect(html).toContain("Choose the file again when you reopen it.");
    expect(html).toContain("The tutor explains hints in Spanish.");
    expect(html).toContain("Classroom code");
    expect(html).not.toContain("Ready to study offline");
  });

  it("anuncia el progreso y un rechazo de pista con un mensaje en inglés", () => {
    const progreso = renderToStaticMarkup(<EstadoPista enCurso fallo={null} />);
    expect(progreso).toContain('role="status" id="respuesta-en-curso" data-generando="true"');
    expect(progreso).toContain("Preparing a hint…");
    const rechazo = renderToStaticMarkup(<EstadoPista enCurso={false} fallo="pista" />);
    expect(rechazo).toContain('role="alert" id="pista-rechazada"');
    expect(rechazo).toContain("The tutor could not give a safe hint. Change your question and send it again.");
    expect(rechazo).not.toContain("Preparing a hint…");
    expect(rechazo).not.toContain("data-primer-token-ms");
  });

  it("ofrece la demostración y la guía del profesor antes del inicio de sesión", () => {
    const html = renderToStaticMarkup(<Profesor />);
    expect(html).toContain('href="/#demostracion">View the demo');
    expect(html).toContain("<summary>Share the tutor by QR</summary>");
    expect(html).toContain("Checking your session…");
  });
});
