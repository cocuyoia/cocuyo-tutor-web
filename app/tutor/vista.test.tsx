import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { MODELO_ESPERADO, NOMBRE_MODELO } from "@/lib/modelo/esperado";
import { formatoGb } from "../_ui/ui";
import Vista, { type Estado } from "./vista";

const conexion = vi.hoisted(() => ({ enLinea: true }));
vi.mock("./aviso-conexion", () => ({ useConexion: () => conexion.enLinea }));

function renderizar(estado: Estado) {
  const props = {
    estado,
    alDescargar: vi.fn(),
    alElegirArchivo: vi.fn(),
    alPausar: vi.fn(),
    alReintentar: vi.fn(),
  };
  return renderToStaticMarkup(<Vista {...props} />);
}

describe("Preparación del tutor", () => {
  it("ofrece un único selector directo, una guía y el tamaño de la descarga", () => {
    const html = renderizar({ tipo: "sin-modelo", guardado: 0 });
    expect(html).toContain("Prepara tu tutor");
    expect(html.match(/type="file"/g)).toHaveLength(1);
    expect(html).toMatch(/<label[^>]*for="([^"]+)"[^>]*>.*Elegir archivo.*<input[^>]*id="\1"/);
    expect(html).toContain("¿Dónde encuentro el archivo?");
    expect(html).toContain(NOMBRE_MODELO);
    expect(html).toContain(formatoGb(MODELO_ESPERADO.tamaño));
    expect(html).toMatch(/Descargar.*internet/);
  });

  it("ofrece los dos QR y conserva un único selector de archivo al preparar el tutor sin internet", () => {
    const html = renderizar({ tipo: "sin-modelo", guardado: 0 });
    expect(html).toMatch(/<summary>Recibir por QR<[/]summary>/);
    expect(html).toContain("QR de Wi-Fi");
    expect(html).toContain("QR de descarga");
    expect(html).toContain("código del aula");
    expect(html).toContain("Mantén la conexión");
    expect(html.match(/type="file"/g)).toHaveLength(1);
    expect(html).not.toContain("Listo para estudiar sin internet");
  });

  it("indica cuánto ha guardado cuando se puede reanudar la descarga", () => {
    const html = renderizar({ tipo: "sin-modelo", guardado: 245_000_000 });
    expect(html).toMatch(/<button[^>]*>.*Reanudar/);
    expect(html).toContain("245 MB");
  });

  it("desactiva la descarga sin conexión y mantiene el selector", () => {
    conexion.enLinea = false;
    try {
      const html = renderizar({ tipo: "sin-modelo", guardado: 0 });
      expect(html).toMatch(/<button[^>]*disabled=""[^>]*>.*Descargar/);
      expect(html).toMatch(/<input(?![^>]*disabled)[^>]*type="file"/);
    } finally {
      conexion.enLinea = true;
    }
  });

  it("permite verificar el archivo completo sin conexión", () => {
    conexion.enLinea = false;
    try {
      const html = renderizar({ tipo: "sin-modelo", guardado: MODELO_ESPERADO.tamaño });
      expect(html).toMatch(/<button(?![^>]*disabled)[^>]*>[^<]*Verificar archivo guardado/);
      expect(html).not.toContain("por internet");
    } finally {
      conexion.enLinea = true;
    }
  });

  it("ofrece descargar desde cero si el archivo guardado supera el tamaño esperado", () => {
    const html = renderizar({ tipo: "sin-modelo", guardado: MODELO_ESPERADO.tamaño + 1 });
    expect(html).toContain("Descargar por internet");
    expect(html).not.toContain("Reanudar");
    expect(html).not.toContain("GB guardados");
  });

  it("permite elegir otro archivo o volver al inicio tras un error de nombre", () => {
    const estado = { tipo: "error", clase: "archivo", codigo: "nombre_distinto", mensaje: "Nombre esperado distinto" } as const;
    const html = renderizar(estado);
    expect(html).toMatch(/<label[^>]*>.*Elegir otro archivo.*type="file"/);
    expect(html).toContain("Revisa el nombre del archivo");
    expect(html).toContain(NOMBRE_MODELO);
    expect(html).toMatch(/<details[^>]*>.*Nombre esperado distinto.*<\/details>/);
    expect(html).toContain("Volver al inicio");
  });
});
