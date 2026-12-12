import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Aula from "./aula";

const elegir = async () => true;

describe("Aula", () => {
  it("muestra la tarjeta de error cuando el aula no existe", () => {
    const html = renderToStaticMarkup(
      <Aula codigo="ZZZ999" estado="aula_no_existe" tema={null} alElegir={elegir} />,
    );
    expect(html).toContain('role="alert"');
    expect(html).toContain("No encontramos el aula ZZZ999");
    expect(html).toContain("Escribir el código otra vez");
    expect(html).toContain("Sin internet no podemos revisar el código.");
  });

  it("muestra la ficha del aula cuando el código es válido", () => {
    const html = renderToStaticMarkup(
      <Aula codigo="ABC123" estado="al_dia" tema="Fracciones" alElegir={elegir} />,
    );
    expect(html).toContain("Aula ABC123 · Tema: Fracciones");
    expect(html).not.toContain('role="alert"');
  });

  it("avisa cuando el aula llegó al tope de equipos de hoy", () => {
    const html = renderToStaticMarkup(<Aula codigo="ABC123" estado="tope_aula" tema={null} alElegir={elegir} />);
    expect(html).toContain("Tu aula llegó al tope de hoy.");
    expect(html).not.toContain("mañana");
  });

  it("une el campo del código con su ayuda", () => {
    const html = renderToStaticMarkup(<Aula codigo={null} estado="sin_codigo" tema={null} alElegir={elegir} />);
    const ayuda = html.match(/<p id="([^"]+-ayuda)"/)?.[1];
    expect(ayuda).toBeDefined();
    expect(html).toContain(`aria-describedby="${ayuda}"`);
    expect(html).toContain("Tu profesor te da el código. No necesitas cuenta ni correo.");
  });
});
