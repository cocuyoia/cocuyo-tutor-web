import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import AvisoNavegador, { COMPROBAR_NAVEGADOR } from "./aviso-navegador";

type Nodo = { style: { display: string } };

function correr(navegador: object, FunctionFalso: unknown = Function) {
  const aviso: Nodo = { style: { display: "none" } };
  const tutor: Nodo = { style: { display: "" } };
  const documento = {
    getElementById: (id: string) => ({ "aviso-navegador": aviso, "tutor-contenido": tutor })[id] ?? null,
  };
  new Function("document", "navigator", "Function", COMPROBAR_NAVEGADOR)(documento, navegador, FunctionFalso);
  return { aviso: aviso.style.display, tutor: tutor.style.display };
}

const conOpfs = { storage: { getDirectory: () => Promise.resolve() } };

describe("AvisoNavegador", () => {
  it("llega oculto en el HTML y pide actualizar el navegador", () => {
    const html = renderToStaticMarkup(<AvisoNavegador />);
    expect(html).toContain('id="aviso-navegador"');
    expect(html).toContain("display:none");
    expect(html).toContain("Actualiza Chrome");
  });

  it("no usa sintaxis que un Chrome viejo no entiende", () => {
    expect(COMPROBAR_NAVEGADOR).not.toMatch(/=>|\blet\b|\bconst\b|\?\.|\?\?|`|\bclass\b(?!\s*A\{static)/);
  });

  it("deja todo igual en un navegador con OPFS y bloques estáticos de clase", () => {
    expect(correr(conOpfs)).toEqual({ aviso: "none", tutor: "" });
  });

  it("muestra el aviso y oculta el tutor sin OPFS", () => {
    expect(correr({})).toEqual({ aviso: "", tutor: "none" });
    expect(correr({ storage: {} })).toEqual({ aviso: "", tutor: "none" });
  });

  it("muestra el aviso si el navegador no entiende los bloques estáticos de clase", () => {
    const sinBloques = function () {
      throw new SyntaxError("Unexpected token '{'");
    };
    expect(correr(conOpfs, sinBloques)).toEqual({ aviso: "", tutor: "none" });
  });
});
