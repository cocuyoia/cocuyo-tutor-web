import { describe, expect, test, vi } from "vitest";
import { diaLocal, pendiente, sincronizar, type Almacen, type Clave, type Registro } from "./cola";

function almacenEnMemoria(inicial: Registro[] = []): Almacen & { filas: Map<string, Registro> } {
  const id = ({ codigo, dia, motor }: Clave) => `${codigo}|${dia}|${motor}`;
  const filas = new Map(inicial.map((r) => [id(r), { ...r }]));
  return {
    filas,
    async sumarTurno(clave) {
      const r = filas.get(id(clave)) ?? { ...clave, turnos: 0, lecciones: 0, enviadoTurnos: 0, enviadoLecciones: 0 };
      filas.set(id(clave), { ...r, turnos: r.turnos + 1 });
    },
    async registros() {
      return [...filas.values()].map((r) => ({ ...r }));
    },
    async marcarEnviado(clave, turnos, lecciones) {
      const r = filas.get(id(clave));
      if (!r) return;
      r.enviadoTurnos = Math.max(r.enviadoTurnos, turnos);
      r.enviadoLecciones = Math.max(r.enviadoLecciones, lecciones);
    },
    async borrar(clave) {
      filas.delete(id(clave));
    },
    async borrarSiEnviado(clave) {
      const r = filas.get(id(clave));
      if (r && !pendiente(r)) filas.delete(id(clave));
    },
  };
}

const HOY = "2026-12-11";
const AULA = "ABC234";
const DISPOSITIVO = "0b6f3c1e-8a2d-4f7b-9c1e-2d3f4a5b6c7d";
const hoyLocal = { codigo: AULA, dia: HOY, motor: "local" } as const;
const hoyNube = { codigo: AULA, dia: HOY, motor: "nube" } as const;
const ayer = { codigo: AULA, dia: "2026-12-10", motor: "local" } as const;
type Fetch = (url: string, init: RequestInit) => Promise<Response>;
const responde = (status: number) => vi.fn<Fetch>(async () => new Response(null, { status }));
const topeDispositivos = () =>
  new Response(JSON.stringify({ success: false, data: null, error: { code: "DEMASIADOS_DISPOSITIVOS", message: "tope" } }),
    { status: 429, headers: { "content-type": "application/json" } });
const cuerpo = (fetch: ReturnType<typeof vi.fn<Fetch>>, llamada: number) =>
  JSON.parse(fetch.mock.calls[llamada][1].body as string);
const pedido = (almacen: Almacen, fetch: Fetch, codigo = AULA) =>
  sincronizar({ almacen, codigo, dispositivo: DISPOSITIVO, hoy: HOY, fetch });

describe("sincronizar", () => {
  test("sin conexión conserva el conteo y lo envía cuando vuelve la red", async () => {
    const almacen = almacenEnMemoria();
    await almacen.sumarTurno(hoyLocal);
    const sinRed = vi.fn<Fetch>(async () => { throw new TypeError("Failed to fetch"); });
    expect(await pedido(almacen, sinRed)).toBe("sin_conexion");
    expect((await almacen.registros())[0]).toMatchObject({ turnos: 1, enviadoTurnos: 0 });

    const conRed = responde(200);
    expect(await pedido(almacen, conRed)).toBe("al_dia");
    expect(cuerpo(conRed, 0)).toEqual({
      codigo: AULA, dispositivo: DISPOSITIVO, dia: HOY, motor: "local", turnos: 1, lecciones: 0,
    });
  });

  test("envía cada conteo una sola vez aunque la sincronización se repita", async () => {
    const almacen = almacenEnMemoria();
    await almacen.sumarTurno(hoyLocal);
    const fetch = responde(200);
    await pedido(almacen, fetch);
    await pedido(almacen, fetch);
    expect(fetch).toHaveBeenCalledTimes(1);

    await almacen.sumarTurno(hoyLocal);
    await pedido(almacen, fetch);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(cuerpo(fetch, 1).turnos).toBe(2);
  });

  test("conserva la cola cuando el servidor responde 500", async () => {
    const almacen = almacenEnMemoria();
    await almacen.sumarTurno(hoyNube);
    expect(await pedido(almacen, responde(500))).toBe("error");
    expect((await almacen.registros())[0]).toMatchObject({ turnos: 1, enviadoTurnos: 0 });
  });

  test("un código de aula inexistente detiene el envío y conserva la cola", async () => {
    const almacen = almacenEnMemoria();
    await almacen.sumarTurno(hoyLocal);
    await almacen.sumarTurno(hoyNube);
    const fetch = responde(404);
    expect(await pedido(almacen, fetch)).toBe("aula_no_existe");
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(almacen.filas.size).toBe(2);
  });

  test("un turno sumado durante el envío queda pendiente", async () => {
    const almacen = almacenEnMemoria();
    await almacen.sumarTurno(hoyLocal);
    const fetch = vi.fn<Fetch>(async () => {
      await almacen.sumarTurno(hoyLocal);
      return new Response(null, { status: 200 });
    });
    await pedido(almacen, fetch);
    expect((await almacen.registros())[0]).toMatchObject({ turnos: 2, enviadoTurnos: 1 });
  });

  test("con el aula en el tope descarta ese registro, sigue con los otros días y avisa del tope", async () => {
    const almacen = almacenEnMemoria();
    await almacen.sumarTurno(ayer);
    await almacen.sumarTurno(hoyLocal);
    const fetch = vi.fn<Fetch>()
      .mockResolvedValueOnce(topeDispositivos())
      .mockResolvedValueOnce(new Response(null, { status: 200 }));
    expect(await pedido(almacen, fetch)).toBe("tope_aula");
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(almacen.filas.has(`${AULA}|2026-12-10|local`)).toBe(false);
  });

  test("un registro rechazado por el tope no se reenvía", async () => {
    const almacen = almacenEnMemoria();
    await almacen.sumarTurno(hoyLocal);
    const fetch = vi.fn<Fetch>(async () => topeDispositivos());
    expect(await pedido(almacen, fetch)).toBe("tope_aula");
    expect(await pedido(almacen, fetch)).toBe("al_dia");
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  test("un 429 sin el código del tope conserva el registro", async () => {
    const almacen = almacenEnMemoria();
    await almacen.sumarTurno(hoyLocal);
    expect(await pedido(almacen, responde(429))).toBe("tope_aula");
    expect(almacen.filas.get(`${AULA}|${HOY}|local`)).toMatchObject({ turnos: 1, enviadoTurnos: 0 });
  });

  test("borra los días pasados ya enviados y los que el servidor rechaza", async () => {
    const almacen = almacenEnMemoria([
      { codigo: AULA, dia: "2026-12-09", motor: "local", turnos: 2, lecciones: 0, enviadoTurnos: 2, enviadoLecciones: 0 },
      { codigo: AULA, dia: "2026-10-01", motor: "local", turnos: 1, lecciones: 0, enviadoTurnos: 0, enviadoLecciones: 0 },
      { codigo: AULA, dia: "2026-12-10", motor: "nube", turnos: 3, lecciones: 0, enviadoTurnos: 1, enviadoLecciones: 0 },
    ]);
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const fetch = vi.fn<Fetch>(async (_url, init) =>
      new Response(null, { status: JSON.parse(init.body as string).dia === "2026-10-01" ? 400 : 200 }));
    expect(await pedido(almacen, fetch)).toBe("al_dia");
    expect(almacen.filas.size).toBe(0);
    expect(error).toHaveBeenCalledOnce();
    error.mockRestore();
  });

  test("no borra un día pasado si recibió un turno después del envío", async () => {
    const almacen = almacenEnMemoria();
    await almacen.sumarTurno(ayer);
    const marcar = almacen.marcarEnviado.bind(almacen);
    almacen.marcarEnviado = async (...args) => {
      await marcar(...args);
      await almacen.sumarTurno(ayer);
    };
    await pedido(almacen, responde(200));
    expect(almacen.filas.get(`${AULA}|2026-12-10|local`)).toMatchObject({ turnos: 2, enviadoTurnos: 1 });
  });

  test("cada envío tiene un tiempo límite", async () => {
    const almacen = almacenEnMemoria();
    await almacen.sumarTurno(hoyLocal);
    const fetch = responde(200);
    await pedido(almacen, fetch);
    expect(fetch.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
  });

  test("conserva el registro de hoy después de enviarlo", async () => {
    const almacen = almacenEnMemoria();
    await almacen.sumarTurno(hoyLocal);
    await pedido(almacen, responde(200));
    expect(almacen.filas.get(`${AULA}|${HOY}|local`)).toMatchObject({ turnos: 1, enviadoTurnos: 1 });
  });
});

describe("cambio de aula", () => {
  test("cada aula recibe solo los turnos hechos con su código", async () => {
    const almacen = almacenEnMemoria();
    await almacen.sumarTurno({ codigo: "AULAA1", dia: HOY, motor: "local" });
    await almacen.sumarTurno({ codigo: "AULAA1", dia: HOY, motor: "local" });
    await almacen.sumarTurno({ codigo: "AULAB2", dia: HOY, motor: "local" });
    const fetch = responde(200);
    expect(await pedido(almacen, fetch, "AULAB2")).toBe("al_dia");
    const enviados = fetch.mock.calls.map((_, i) => cuerpo(fetch, i)).map((c) => `${c.codigo}:${c.turnos}`);
    expect(enviados.sort()).toEqual(["AULAA1:2", "AULAB2:1"]);
  });

  test("un aula anterior que ya no existe se descarta sin frenar el aula actual", async () => {
    const almacen = almacenEnMemoria();
    await almacen.sumarTurno({ codigo: "AULAA1", dia: HOY, motor: "local" });
    await almacen.sumarTurno({ codigo: "AULAB2", dia: HOY, motor: "local" });
    const fetch = vi.fn<Fetch>(async (_url, init) =>
      new Response(null, { status: JSON.parse(init.body as string).codigo === "AULAA1" ? 404 : 200 }));
    expect(await pedido(almacen, fetch, "AULAB2")).toBe("al_dia");
    expect([...almacen.filas.keys()]).toEqual([`AULAB2|${HOY}|local`]);
  });

  test("el tope de un aula anterior no se muestra como tope del aula actual", async () => {
    const almacen = almacenEnMemoria();
    await almacen.sumarTurno({ codigo: "AULAA1", dia: HOY, motor: "local" });
    const fetch = vi.fn<Fetch>(async () => topeDispositivos());
    expect(await pedido(almacen, fetch, "AULAB2")).toBe("al_dia");
    expect(almacen.filas.size).toBe(0);
  });
});

test("diaLocal usa la fecha local del dispositivo", () => {
  expect(diaLocal(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
});
