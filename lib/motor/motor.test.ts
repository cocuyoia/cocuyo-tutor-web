import { describe, expect, test, vi } from "vitest";
import { elegirMotor } from "./elegir";
import { ErrorNube, pedirNube, vigilarNube, type EstadoNube } from "./nube";

const URL_NUBE = "https://nube.ejemplo.test/";

describe("elegirMotor", () => {
  test("sin conexión elige local", () => {
    expect(elegirMotor({ enLinea: false, nube: "lista", localListo: true })).toBe("local");
  });

  test("sin conexión y sin modelo local no hay motor", () => {
    expect(elegirMotor({ enLinea: false, nube: "lista", localListo: false })).toBe("ninguno");
  });

  test("con conexión y sin modelo descargado elige nube", () => {
    expect(elegirMotor({ enLinea: true, nube: "arrancando", localListo: false })).toBe("nube");
  });

  test("con la nube apagada nunca elige nube", () => {
    expect(elegirMotor({ enLinea: true, nube: "apagada", localListo: false })).toBe("ninguno");
    expect(elegirMotor({ enLinea: true, nube: "apagada", localListo: true })).toBe("local");
  });

  test("mientras la nube arranca o falla usa el modelo local", () => {
    expect(elegirMotor({ enLinea: true, nube: "arrancando", localListo: true })).toBe("local");
    expect(elegirMotor({ enLinea: true, nube: "falla", localListo: true })).toBe("local");
  });

  test("con la nube lista elige nube", () => {
    expect(elegirMotor({ enLinea: true, nube: "lista", localListo: true })).toBe("nube");
  });
});

function respuestaJson(cuerpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(cuerpo), { status, headers: { "Content-Type": "application/json" } });
}

describe("pedirNube", () => {
  test("envía solo los turnos del alumno y del tutor y devuelve el texto", async () => {
    const fetchFalso = vi.fn(async () => respuestaJson({ texto: " Muy bien. " }));
    const texto = await pedirNube({
      url: URL_NUBE,
      mensajes: [{ rol: "user", texto: "¿Cuánto es 2 + 2?" }],
      fetch: fetchFalso,
    });
    expect(texto).toBe("Muy bien.");
    const [url, init] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(URL_NUBE);
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body as string)).toEqual({ mensajes: [{ rol: "user", texto: "¿Cuánto es 2 + 2?" }] });
  });

  test("falla con un estado distinto de 200", async () => {
    const fetchFalso = vi.fn(async () => respuestaJson({}, 502));
    await expect(pedirNube({ url: URL_NUBE, mensajes: [], fetch: fetchFalso })).rejects.toBeInstanceOf(ErrorNube);
  });

  test("falla si la respuesta no trae texto", async () => {
    const fetchFalso = vi.fn(async () => respuestaJson({ otra: 1 }));
    await expect(pedirNube({ url: URL_NUBE, mensajes: [], fetch: fetchFalso })).rejects.toBeInstanceOf(ErrorNube);
  });

  test("falla si el texto llega vacío", async () => {
    const fetchFalso = vi.fn(async () => respuestaJson({ texto: "  " }));
    await expect(pedirNube({ url: URL_NUBE, mensajes: [], fetch: fetchFalso })).rejects.toBeInstanceOf(ErrorNube);
  });

  test("corta el pedido cuando se pasa el tiempo", async () => {
    vi.useFakeTimers();
    try {
      const fetchFalso = vi.fn(
        (_url: string, init?: RequestInit) =>
          new Promise<Response>((_, rechazar) =>
            init?.signal?.addEventListener("abort", () => rechazar(init.signal!.reason)),
          ),
      );
      const pedido = pedirNube({ url: URL_NUBE, mensajes: [], fetch: fetchFalso, tiempoMs: 1000 });
      const esperado = expect(pedido).rejects.toBeInstanceOf(ErrorNube);
      await vi.advanceTimersByTimeAsync(1000);
      await esperado;
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("vigilarNube", () => {
  test("sin URL queda apagada y no hace pedidos", () => {
    const fetchFalso = vi.fn();
    const estados: EstadoNube[] = [];
    const { parar } = vigilarNube({ url: undefined, fetch: fetchFalso, alCambio: (e) => estados.push(e) });
    parar();
    expect(estados).toEqual(["apagada"]);
    expect(fetchFalso).not.toHaveBeenCalled();
  });

  test("pasa de arrancando a lista cuando el ping responde", async () => {
    const fetchFalso = vi.fn(async () => respuestaJson({ listo: true }));
    const estados: EstadoNube[] = [];
    const { parar } = vigilarNube({ url: URL_NUBE, fetch: fetchFalso, alCambio: (e) => estados.push(e) });
    await vi.waitFor(() => expect(estados).toEqual(["arrancando", "lista"]));
    parar();
    const [, init] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(init.body as string)).toEqual({ ping: true });
  });

  test("marca falla y vuelve a probar tras la espera", async () => {
    vi.useFakeTimers();
    try {
      const fetchFalso = vi
        .fn()
        .mockRejectedValueOnce(new TypeError("Failed to fetch"))
        .mockResolvedValueOnce(respuestaJson({ listo: true }));
      const estados: EstadoNube[] = [];
      const { parar } = vigilarNube({
        url: URL_NUBE,
        fetch: fetchFalso,
        alCambio: (e) => estados.push(e),
        reintentoMs: 60_000,
      });
      await vi.advanceTimersByTimeAsync(0);
      expect(estados).toEqual(["arrancando", "falla"]);
      await vi.advanceTimersByTimeAsync(60_000);
      expect(estados).toEqual(["arrancando", "falla", "arrancando", "lista"]);
      parar();
    } finally {
      vi.useRealTimers();
    }
  });

  test("después de parar no avisa más cambios", async () => {
    let soltar: (r: Response) => void = () => {};
    const fetchFalso = vi.fn(() => new Promise<Response>((r) => (soltar = r)));
    const estados: EstadoNube[] = [];
    const { parar } = vigilarNube({ url: URL_NUBE, fetch: fetchFalso, alCambio: (e) => estados.push(e) });
    parar();
    const [, init] = fetchFalso.mock.calls[0] as unknown as [string, RequestInit];
    expect(init.signal?.aborted).toBe(true);
    soltar(respuestaJson({ listo: true }));
    await new Promise((r) => setTimeout(r, 0));
    expect(estados).toEqual(["arrancando"]);
  });

  test("una falla avisada desde el chat marca falla y vuelve a probar", async () => {
    vi.useFakeTimers();
    try {
      const fetchFalso = vi.fn(async () => respuestaJson({ listo: true }));
      const estados: EstadoNube[] = [];
      const vigia = vigilarNube({
        url: URL_NUBE,
        fetch: fetchFalso,
        alCambio: (e) => estados.push(e),
        reintentoMs: 60_000,
      });
      await vi.advanceTimersByTimeAsync(0);
      vigia.avisarFalla();
      expect(estados).toEqual(["arrancando", "lista", "falla"]);
      await vi.advanceTimersByTimeAsync(60_000);
      expect(estados).toEqual(["arrancando", "lista", "falla", "arrancando", "lista"]);
      vigia.parar();
    } finally {
      vi.useRealTimers();
    }
  });

  test("deja de probar tras el tope de fallas seguidas, con espera doble", async () => {
    vi.useFakeTimers();
    try {
      const fetchFalso = vi.fn(async () => respuestaJson({}, 429));
      const { parar } = vigilarNube({
        url: URL_NUBE,
        fetch: fetchFalso,
        alCambio: () => {},
        reintentoMs: 60_000,
        maxReintentos: 3,
      });
      await vi.advanceTimersByTimeAsync(0);
      expect(fetchFalso).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(60_000);
      expect(fetchFalso).toHaveBeenCalledTimes(2);
      await vi.advanceTimersByTimeAsync(119_999);
      expect(fetchFalso).toHaveBeenCalledTimes(2);
      await vi.advanceTimersByTimeAsync(1);
      expect(fetchFalso).toHaveBeenCalledTimes(3);
      await vi.advanceTimersByTimeAsync(3_600_000);
      expect(fetchFalso).toHaveBeenCalledTimes(4);
      parar();
    } finally {
      vi.useRealTimers();
    }
  });
});
