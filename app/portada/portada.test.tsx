import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AREAS } from "@/lib/curriculo/areas";
import catalogo from "@/lib/curriculo/catalogo.json";
import Portada, { ContenidoPortada } from "./portada";
import { TEXTOS, TIENDAS, type Idioma } from "./textos";

const pintar = (idioma: Idioma, nube = false) =>
  renderToStaticMarkup(<ContenidoPortada idioma={idioma} nube={nube} totalTemas={catalogo.length} alCambiarIdioma={() => {}} />);

describe("Portada", () => {
  it("el servidor pinta la página en español", () => {
    const html = renderToStaticMarkup(<Portada nube={false} totalTemas={catalogo.length} />);
    expect(html).toContain('lang="es"');
    expect(html).toContain("Soy alumno");
  });

  it.each(["es", "en"] as const)("enlaza a la entrada del alumno y a la del profesor (%s)", (idioma) => {
    const html = pintar(idioma);
    expect(html).toContain('href="/tutor"');
    expect(html).toContain('href="/profesor"');
  });

  it.each([["es", "Instalar Cocuyo"], ["en", "Install Cocuyo"]] as const)(
    "ofrece instalar Cocuyo después de las dos entradas (%s)",
    (idioma, etiqueta) => {
      const html = pintar(idioma);
      const control = html.indexOf(`aria-label="${etiqueta}"`);
      expect(control).toBeGreaterThan(html.indexOf('href="/profesor"'));
      expect(html).toContain("<dialog");
      expect(html).not.toMatch(/Sin instalar nada|Nothing to install/);
    },
  );

  it.each(["es", "en"] as const)("enlaza a la app en App Store y en Google Play (%s)", (idioma) => {
    const html = pintar(idioma);
    expect(html).toContain(`href="${TIENDAS.apple}"`);
    expect(html).toContain(`href="${TIENDAS.google}"`);
    expect(html).toContain(TEXTOS[idioma].appPaises);
  });

  it.each([["es", "English"], ["en", "Español"]] as const)(
    "incluye la etiqueta visible al inicio del nombre del selector de idioma (%s)",
    (idioma, etiqueta) => {
      const html = pintar(idioma);
      expect(html).toContain(`aria-label="${etiqueta}. Ver la página en`);
    },
  );

  it.each([
    ["es", "Ver demostración", "sin descargar", "QR de Wi-Fi", "QR de descarga", "enseña en español"],
    ["en", "View the demo", "without downloading", "Wi-Fi QR", "download QR", "teaches in Spanish"],
  ] as const)("ofrece una demostración y la guía del profesor (%s)", (idioma, demo, sinDescarga, wifi, descarga, español) => {
    const html = pintar(idioma);
    expect(html).toMatch(new RegExp('href="#demostracion">' + demo));
    expect(html).toContain('id="demostracion"');
    expect(html).toContain(sinDescarga);
    expect(html).toContain(wifi);
    expect(html).toContain(descarga);
    expect(html).toContain(español);
    expect(html).not.toMatch(/turnos y lecciones|turns and lessons/);
  });

  it.each(["es", "en"] as const)("ofrece el video web debajo de la captura móvil (%s)", (idioma) => {
    const html = pintar(idioma);
    const seccion = html.indexOf('id="demostracion"');
    expect(seccion).toBeGreaterThan(html.indexOf("</figure>"));
    expect(seccion).toBeGreaterThan(html.indexOf("</section>"));
    expect(html.slice(seccion)).toMatch(/<video[^>]* controls=""[^>]* preload="none"/);
    expect(html.slice(seccion)).toContain('poster="/demo/tutor.jpg"');
    expect(html.slice(seccion)).toContain('src="/demo/tutor.mp4"');
    expect(html).not.toContain('autoplay=""');
  });

  it.each(["es", "en"] as const)("nombra las acciones del prototipo Samsung A17 (%s)", (idioma) => {
    const html = pintar(idioma);
    expect(html).toContain("Samsung A17");
    expect(html).toContain("Crear la red del aula");
    expect(html).toContain("Encender el servidor");
    expect(html).toContain("Mostrar el QR de Wi-Fi");
  });

  it("cambia todos los textos al inglés", () => {
    const html = pintar("en");
    expect(html).toContain('lang="en"');
    expect(html).toContain("I am a student");
    expect(html).toContain("Built on AWS");
    expect(html).toContain("Español");
    expect(html).not.toContain("Soy alumno");
  });

  it("explica cómo recibir el modelo y usarlo sin conexión", () => {
    const html = pintar("es");
    expect(html).toContain("Cómo funciona");
    expect(html).toContain("Puedes reutilizar una copia guardada");
    expect(html).toContain("sin conexión");
  });

  it("cita la fuente de cada cifra", () => {
    const html = pintar("es");
    for (const cifra of TEXTOS.es.cifras) {
      expect(html).toContain(cifra.valor);
      expect(html).toContain(cifra.fuente);
    }
  });

  it("dice qué datos guarda y cuáles no", () => {
    const html = pintar("es");
    expect(html).toContain("Qué datos guarda");
    expect(html).toContain("no guarda lo que escribe el alumno");
  });

  it.each(["es", "en"] as const)("muestra la nube y Lambda solo cuando la nube existe (%s)", (idioma) => {
    const sinNube = pintar(idioma);
    expect(sinNube).not.toContain(TEXTOS[idioma].pasoNube);
    expect(sinNube).not.toContain("AWS Lambda");
    const conNube = pintar(idioma, true);
    expect(conNube).toContain(TEXTOS[idioma].pasoNube);
    expect(conNube).toContain("AWS Lambda");
  });
});

describe("Diagrama de los datos", () => {
  it.each(["es", "en"] as const)("muestra cada ruta con sus nodos en orden (%s)", (idioma) => {
    const html = pintar(idioma);
    expect(html).toContain(TEXTOS[idioma].flujoTitulo);
    for (const ruta of TEXTOS[idioma].rutas) {
      const posiciones = ruta.nodos.map((nodo) => html.indexOf(nodo, html.indexOf(ruta.titulo)));
      expect(posiciones.every((p) => p > 0)).toBe(true);
      expect([...posiciones].sort((a, b) => a - b)).toEqual(posiciones);
    }
  });

  it("nombra la técnica: Range, sha256, OPFS, WebAssembly e IndexedDB", () => {
    const html = pintar("es");
    for (const termino of ["HTTP Range", "sha256", "OPFS", "WebAssembly", "IndexedDB"]) {
      expect(html).toContain(termino);
    }
  });
});


it.each(["es", "en"] as const)("enlaza las siete áreas desde la portada (%s)", (idioma) => {
  const html = pintar(idioma);
  expect(html).toContain('id="areas-curriculares"');
  expect(html.match(/href="\/tutor#area=[a-z_]+"/g)).toHaveLength(7);
  expect(html).toContain("439");
});


it.each(["es", "en"] as const)("muestra un pictograma decorativo y el nombre completo de cada área (%s)", (idioma) => {
  const html = pintar(idioma);
  const areas = html.match(/<section id="areas-curriculares"[^>]*>.*?<[/]section>/)?.[0] ?? "";
  expect(areas.match(/<svg[^>]*data-materia="/g)).toHaveLength(7);
  for (const area of AREAS) {
    const enlace = areas.split(`href="/tutor#area=${area.id}">`)[1]?.split("</a>")[0];
    expect(enlace).toContain(`data-materia="${area.id}"`);
    expect(enlace).toContain('aria-hidden="true"');
    expect(enlace).toContain(area[idioma]);
  }
});
