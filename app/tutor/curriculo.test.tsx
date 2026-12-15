import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { proponerContexto, SIN_CONTEXTO } from "@/lib/curriculo/curriculo";
import SelectorCurricular from "./curriculo";

const idioma = vi.hoisted(() => ({ valor: "es" as "es" | "en" }));

vi.mock("../_ui/idioma", () => ({ useIdioma: () => idioma.valor }));

function resumen(html: string) {
  return html.match(/<summary[^>]*>.*?<[/]summary>/)?.[0] ?? "";
}

afterEach(() => { idioma.valor = "es"; });

describe("Selector curricular", () => {
  it("ofrece los tres controles con etiquetas y permite empezar sin selección", () => {
    const html = renderToStaticMarkup(<SelectorCurricular valor={SIN_CONTEXTO} ocupado={false} alCambiar={vi.fn()} />);
    expect(resumen(html)).toContain("Elegir tema");
    expect(resumen(html)).toContain("Opcional");
    expect(html).toMatch(/<button type="button"[^>]*>Listo<[/]button>/);
    expect(html).toContain('for="curriculo-area"');
    expect(html).toContain('for="curriculo-grado"');
    expect(html).toContain('for="curriculo-tema"');
    expect(html).toContain('value="ciencias_naturales"');
    expect(html).toContain('value="competencias_ciudadanas"');
    expect(html).toContain("Pregunta libre");
  });

  it("muestra el título original y desactiva la selección durante el turno", () => {
    const valor = proponerContexto("competencias_ciudadanas", 3, "ciu-gg0103-convivencia-y-paz");
    const html = renderToStaticMarkup(<SelectorCurricular valor={valor} ocupado alCambiar={vi.fn()} />);
    const visible = resumen(html);
    expect(visible).toContain('data-materia="competencias_ciudadanas"');
    expect(visible).toContain("Competencias ciudadanas");
    expect(visible).toContain("Grado 3");
    expect(visible).toContain("Solidaridad, buen trato y respeto");
    expect(html).not.toMatch(/<details[^>]* open=/);
    expect(html.match(/<select[^>]*disabled=""/g)).toHaveLength(3);
  });

  it("mantiene el área del enlace visible con el panel cerrado", () => {
    const valor = proponerContexto("lenguaje", null, null);
    const html = renderToStaticMarkup(<SelectorCurricular valor={valor} ocupado={false} alCambiar={vi.fn()} />);
    expect(html).not.toMatch(/<details[^>]* open=/);
    expect(resumen(html)).toContain("Lenguaje");
    expect(html).toContain("Volver a pregunta libre");
  });

  it("traduce el resumen y conserva el título del catálogo en español", () => {
    idioma.valor = "en";
    const valor = proponerContexto("competencias_ciudadanas", 3, "ciu-gg0103-convivencia-y-paz");
    const html = renderToStaticMarkup(<SelectorCurricular valor={valor} ocupado={false} alCambiar={vi.fn()} />);
    expect(resumen(html)).toContain("Citizenship skills");
    expect(resumen(html)).toContain("Grade 3");
    expect(resumen(html)).toMatch(/lang="es"[^>]*>Solidaridad, buen trato y respeto/);
    expect(html).toMatch(/<button type="button"[^>]*>Done<[/]button>/);
  });
});
