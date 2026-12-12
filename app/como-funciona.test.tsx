import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ComoFunciona from "./como-funciona";

describe("ComoFunciona", () => {
  it("enlaza a la entrada del alumno y a la del profesor", () => {
    const html = renderToStaticMarkup(<ComoFunciona nube={false} />);
    expect(html).toContain('href="/tutor"');
    expect(html).toContain('href="/profesor"');
  });

  it("explica la descarga única y el uso sin conexión", () => {
    const html = renderToStaticMarkup(<ComoFunciona nube={false} />);
    expect(html).toContain("Cómo funciona");
    expect(html).toContain("una sola vez");
    expect(html).toContain("sin conexión");
  });

  it("dice qué datos guarda y cuáles no", () => {
    const html = renderToStaticMarkup(<ComoFunciona nube={false} />);
    expect(html).toContain("Qué datos guarda");
    expect(html).toContain("no guarda lo que escribe el alumno");
  });

  it("muestra el paso de la nube solo cuando la nube existe", () => {
    expect(renderToStaticMarkup(<ComoFunciona nube={false} />)).not.toContain("la nube");
    const conNube = renderToStaticMarkup(<ComoFunciona nube />);
    expect(conNube).toContain("la nube");
    expect(conNube).toContain("no la guarda");
  });
});
