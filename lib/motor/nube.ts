// Cliente del tutor en la nube. Contrato del endpoint (POST con JSON):
//   { ping: true }                      → 200 { listo: true } cuando el modelo está cargado
//   { mensajes: [{ rol, texto }, ...] } → 200 { texto }
// El prompt de sistema vive en el servidor; el cliente envía solo los turnos.

export type EstadoNube = "apagada" | "arrancando" | "lista" | "falla";
export type Turno = { rol: "user" | "assistant"; texto: string };
type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

export class ErrorNube extends Error {
  constructor(mensaje: string, options?: { cause?: unknown }) {
    super(mensaje, options);
    this.name = "ErrorNube";
  }
}

async function postJson(fetchFn: Fetch, url: string, cuerpo: unknown, señal?: AbortSignal): Promise<unknown> {
  let respuesta: Response;
  try {
    respuesta = await fetchFn(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cuerpo),
      signal: señal,
    });
  } catch (error) {
    throw new ErrorNube("La nube no respondió.", { cause: error });
  }
  if (!respuesta.ok) throw new ErrorNube(`La nube respondió ${respuesta.status}.`);
  try {
    return await respuesta.json();
  } catch (error) {
    throw new ErrorNube("La nube envió una respuesta que no es JSON.", { cause: error });
  }
}

type PedidoNube = { url: string; mensajes: Turno[]; fetch: Fetch; tiempoMs?: number };

// Un arranque en frío tarda minutos: pasado el tiempo, el pedido se corta y el
// chat responde con el modelo local.
export async function pedirNube({ url, mensajes, fetch: fetchFn, tiempoMs = 20_000 }: PedidoNube): Promise<string> {
  const datos = await postJson(fetchFn, url, { mensajes }, AbortSignal.timeout(tiempoMs));
  const texto = (datos as { texto?: unknown } | null)?.texto;
  if (typeof texto !== "string" || texto.trim() === "") throw new ErrorNube("La respuesta de la nube no trae texto.");
  return texto.trim();
}

type Vigilancia = {
  url: string | undefined;
  fetch: Fetch;
  alCambio: (estado: EstadoNube) => void;
  reintentoMs?: number;
  maxReintentos?: number;
};

// Sin pedidos periódicos: cada ping cuesta una invocación. Tras una falla se
// vuelve a probar con espera doble cada vez, hasta maxReintentos fallas seguidas.
export function vigilarNube({ url, fetch: fetchFn, alCambio, reintentoMs = 60_000, maxReintentos = 3 }: Vigilancia) {
  let activo = true;
  let fallasSeguidas = 0;
  let reintento: ReturnType<typeof setTimeout> | undefined;
  const control = new AbortController();
  const cambiar = (estado: EstadoNube) => activo && alCambio(estado);

  const programarReintento = () => {
    clearTimeout(reintento);
    fallasSeguidas += 1;
    if (fallasSeguidas > maxReintentos) return;
    reintento = setTimeout(() => void probar(), reintentoMs * 2 ** (fallasSeguidas - 1));
  };

  async function probar() {
    cambiar("arrancando");
    try {
      const datos = await postJson(fetchFn, url!, { ping: true }, control.signal);
      if ((datos as { listo?: unknown } | null)?.listo !== true) throw new ErrorNube("La nube no está lista.");
      fallasSeguidas = 0;
      cambiar("lista");
    } catch {
      if (!activo) return;
      cambiar("falla");
      programarReintento();
    }
  }

  if (url) void probar();
  else alCambio("apagada");

  return {
    parar() {
      activo = false;
      clearTimeout(reintento);
      control.abort();
    },
    avisarFalla() {
      if (!url || !activo) return;
      cambiar("falla");
      programarReintento();
    },
  };
}
