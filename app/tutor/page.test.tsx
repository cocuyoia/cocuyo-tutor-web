import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import PaginaTutor, { metadata } from "./page";

vi.mock("../_marca/logotipo-oscuro.svg", () => ({
  default: { src: "/logotipo-oscuro.svg", width: 267, height: 63 },
}));

describe("página del tutor", () => {
  it("ofrece instalar Cocuyo junto al logo", () => {
    const html = renderToStaticMarkup(<PaginaTutor />);
    const cabecera = html.match(/<header[^>]*>.*?<\/header>/)?.[0];
    expect(cabecera).toContain('alt="Cocuyo"');
    expect(cabecera).toContain('aria-label="Instalar Cocuyo"');
    expect(cabecera).toContain(">Instalar<");
    expect(cabecera).toContain('aria-label="EN · English. Ver la página en inglés"');
    expect(cabecera).toContain('<span lang="en">EN</span>');
  });

  it("dice que la nube recibe la conversación y no la guarda", () => {
    expect(metadata.description).toBe(
      "Tutor escolar de siete áreas en el navegador. Sin conexión responde el modelo del equipo; con conexión puede responder la nube, que recibe la conversación y no la guarda.",
    );
  });
});
