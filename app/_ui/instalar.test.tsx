import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import Instalar, { plataformaInstalacion } from "./instalar";

describe("plataforma de instalación", () => {
  it.each([
    ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)", 5, "ios"],
    ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 5, "ios"],
    ["Mozilla/5.0 (Linux; Android 16; Pixel)", 5, "android"],
    ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 0, "escritorio"],
  ] as const)("elige las instrucciones para %s con %d puntos táctiles", (userAgent, maxTouchPoints, esperada) => {
    expect(plataformaInstalacion({ userAgent, maxTouchPoints })).toBe(esperada);
  });
});

describe("diálogo de instalación", () => {
  it.each([["es", "Cerrar", "Antes de desconectarte"], ["en", "Close", "Before you go offline"]] as const)(
    "sitúa el cierre al principio del diálogo (%s)",
    (idioma, cerrar, titulo) => {
      const html = renderToStaticMarkup(<Instalar idioma={idioma} />);
      const panel = html.slice(html.indexOf("<dialog"));
      expect(panel).toContain('method="dialog"');
      expect(panel).toContain(`aria-label="${cerrar}"`);
      expect(panel.indexOf(`aria-label="${cerrar}"`)).toBeLessThan(panel.indexOf(titulo));
      expect(panel).toContain(titulo);
    },
  );
});
