import { describe, expect, it } from "vitest";
import catalogo from "./catalogo.json";
import { AREAS, areaDeEnlace, gradosDe, proponerContexto, SIN_CONTEXTO, temasDe, turnosDelContexto } from "./curriculo";

describe("Catálogo escolar", () => {
  it("proyecta los 439 temas únicos en las siete áreas y los grados 1 a 11", () => {
    expect(catalogo).toHaveLength(439);
    expect(new Set(catalogo.map(({ id }) => id)).size).toBe(439);
    expect(new Set(catalogo.map(({ area }) => area))).toEqual(new Set(AREAS.map(({ id }) => id)));
    for (const { id } of AREAS) expect(gradosDe(id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    for (const nodo of catalogo) {
      expect(Object.keys(nodo)).toEqual(["id", "area", "grado_min", "grado_max", "titulo"]);
      expect(nodo.titulo.trim()).not.toBe("");
      expect(nodo.grado_min).toBeGreaterThanOrEqual(1);
      expect(nodo.grado_max).toBeLessThanOrEqual(11);
      expect(nodo.grado_min).toBeLessThanOrEqual(nodo.grado_max);
    }
  });

  it("incluye los temas que cubren un rango y excluye las demás áreas", () => {
    const id = "ciu-gg0103-convivencia-y-paz";
    expect(temasDe("competencias_ciudadanas", 2).map((tema) => tema.id)).toContain(id);
    expect(temasDe("competencias_ciudadanas", 4).map((tema) => tema.id)).not.toContain(id);
    expect(temasDe("lenguaje", 2).map((tema) => tema.id)).not.toContain(id);
  });

  it("precarga solo áreas reconocidas en el fragmento", () => {
    expect(areaDeEnlace("#area=lenguaje")).toBe("lenguaje");
    expect(areaDeEnlace("#area=constructor")).toBeNull();
    expect(areaDeEnlace("#curriculo")).toBeNull();
  });
});

describe("Contexto enviado al tutor", () => {
  it("solo contextualiza mensajes del alumno en el tramo activo", () => {
    const contexto = proponerContexto("competencias_ciudadanas", 2, "ciu-gg0103-convivencia-y-paz");
    const anteriores = [
      { rol: "user", texto: "¿Cuánto es 7 + 5?" },
      { rol: "assistant", texto: "Cuenta cinco más." },
    ] as const;
    const turnos = turnosDelContexto(
      [...anteriores, { rol: "user", texto: "¿Cómo ayudo?" }, { rol: "assistant", texto: "Escucha." }],
      anteriores.length, contexto,
    );
    expect(turnos).toEqual([
      { rol: "user", texto: "Área: Competencias ciudadanas. Grado: 2. Tema: Solidaridad, buen trato y respeto.\n¿Cómo ayudo?" },
      { rol: "assistant", texto: "Escucha." },
    ]);
  });

  it("envía solo el rol y el texto también en pregunta libre", () => {
    const respuesta = { rol: "assistant", texto: "Cuenta.", motor: "local", medicion: { primerTokenMs: 1 } } as const;
    expect(turnosDelContexto([respuesta], 0, SIN_CONTEXTO)).toEqual([{ rol: "assistant", texto: "Cuenta." }]);
  });

  it("normaliza combinaciones inválidas y permite una pregunta libre", () => {
    expect(proponerContexto("lenguaje", 4, "ciu-gg0103-convivencia-y-paz"))
      .toEqual({ area: "lenguaje", grado: 4, tema: null });
    expect(proponerContexto("tecnologia", 99, "ciu-gg0103-convivencia-y-paz"))
      .toEqual({ area: "tecnologia", grado: null, tema: null });
    expect(proponerContexto("deportes", 1, "inventado")).toEqual(SIN_CONTEXTO);
    expect(turnosDelContexto([{ rol: "user", texto: "¿Cómo sumo?" }], 0, SIN_CONTEXTO))
      .toEqual([{ rol: "user", texto: "¿Cómo sumo?" }]);
  });
});
