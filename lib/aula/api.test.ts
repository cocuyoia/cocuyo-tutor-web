// Tests de integración contra el backend local de `aws amplifygen3 local run`.
// Sin el stack local (sin amplify.local.json) se saltan.
// Corren con Node 22.12 o más nuevo, que exige el SDK del backend.
import { existsSync, readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { createClient, type BackendClient } from "@aws-amplifygen3/backend-client-js";
import { createServerAdmin } from "@aws-amplifygen3/auth-js/server";

const ESTADO_LOCAL = new URL("../../amplify.local.json", import.meta.url);
const endpoint: string | undefined = existsSync(ESTADO_LOCAL)
  ? JSON.parse(readFileSync(ESTADO_LOCAL, "utf8")).local?.endpoint
  : undefined;
const CLAVE_LOCAL = "hpk_v1.local";

type Profesor = { cliente: BackendClient; id: string; aula: { id: string; codigo: string } };

async function profesorConAula(url: string): Promise<Profesor> {
  const cliente = createClient(url, CLAVE_LOCAL);
  const email = `prueba-${randomUUID()}@ejemplo.test`;
  const alta = await cliente.auth.signUp.email({ email, password: randomUUID(), name: "Prueba" });
  if (alta.error || !alta.data?.user) throw new Error(`registro: ${alta.error?.message}`);
  const { data, error } = await cliente.from("aula").insert({ nombre: "Salón 3", tema_activo: "Fracciones" }).select("id, codigo").single();
  if (error) throw new Error(`crear aula: ${error.code} ${error.message}`);
  return { cliente, id: alta.data.user.id, aula: data as { id: string; codigo: string } };
}

function cuerpoConteo(codigo: string): string {
  return JSON.stringify({
    codigo,
    dispositivo: randomUUID(),
    dia: new Date().toISOString().slice(0, 10),
    motor: "local",
    turnos: 3,
    lecciones: 1,
  });
}

describe.skipIf(endpoint === undefined)("API de aulas y conteos (backend local)", () => {
  const url = endpoint as string;
  const profesores: Profesor[] = [];
  let postConteo: (request: Request) => Promise<Response>;

  beforeAll(async () => {
    process.env.AMPLIFY_BACKEND_URL = url;
    ({ POST: postConteo } = await import("@/app/api/v1/conteos/route"));
    profesores.push(await profesorConAula(url), await profesorConAula(url));
  });

  afterAll(async () => {
    const admin = createServerAdmin({ baseUrl: `${url}/auth` });
    for (const { id } of profesores) {
      const { error } = await admin.deleteUser({ userId: id });
      if (error) throw new Error(`borrar usuario de prueba ${id}: ${error.message}`);
    }
  });

  test("rechaza un conteo para un aula que no existe", async () => {
    const codigosUsados = new Set(profesores.map((p) => p.aula.codigo));
    const inexistente = ["ZZZZZZ", "YYYYYY"].find((c) => !codigosUsados.has(c)) as string;
    const respuesta = await postConteo(
      new Request("http://localhost/api/v1/conteos", { method: "POST", body: cuerpoConteo(inexistente) }),
    );
    expect(respuesta.status).toBe(404);
    expect((await respuesta.json()).error.code).toBe("AULA_NO_EXISTE");
  });

  test("un profesor no lee los conteos de otra aula", async () => {
    for (const { aula } of profesores) {
      const respuesta = await postConteo(
        new Request("http://localhost/api/v1/conteos", { method: "POST", body: cuerpoConteo(aula.codigo) }),
      );
      expect(respuesta.status).toBe(200);
    }
    const [a, b] = profesores;
    const deA = await a.cliente.from("conteo").select("aula_id");
    expect(deA.error).toBeNull();
    expect(deA.data).toEqual([{ aula_id: a.aula.id }]);

    const ajenos = await a.cliente.from("conteo").select("id").eq("aula_id", b.aula.id);
    expect(ajenos.data).toEqual([]);
    const aulaAjena = await a.cliente.from("aula").select("id").eq("id", b.aula.id);
    expect(aulaAjena.data).toEqual([]);
  });

  test("el mismo conteo enviado dos veces no suma de nuevo", async () => {
    const [a] = profesores;
    const cuerpo = cuerpoConteo(a.aula.codigo);
    for (let i = 0; i < 2; i++) {
      const respuesta = await postConteo(
        new Request("http://localhost/api/v1/conteos", { method: "POST", body: cuerpo }),
      );
      expect(respuesta.status).toBe(200);
    }
    const { dispositivo } = JSON.parse(cuerpo);
    const { data } = await a.cliente.from("conteo").select("turnos, lecciones").eq("dispositivo_id_aleatorio", dispositivo);
    expect(data).toEqual([{ turnos: 3, lecciones: 1 }]);
  });

  test("un conteo menor que llega tarde no baja el total guardado", async () => {
    const [a] = profesores;
    const base = JSON.parse(cuerpoConteo(a.aula.codigo));
    for (const turnos of [5, 3]) {
      const respuesta = await postConteo(
        new Request("http://localhost/api/v1/conteos", { method: "POST", body: JSON.stringify({ ...base, turnos }) }),
      );
      expect(respuesta.status).toBe(200);
    }
    const { data } = await a.cliente.from("conteo").select("turnos").eq("dispositivo_id_aleatorio", base.dispositivo);
    expect(data).toEqual([{ turnos: 5 }]);
  });

  test("un aula acepta hasta 60 dispositivos por día y los ya registrados siguen enviando", async () => {
    const [, b] = profesores;
    const ayer = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
    const enviar = (dispositivo: string, turnos = 1) =>
      postConteo(
        new Request("http://localhost/api/v1/conteos", {
          method: "POST",
          body: JSON.stringify({ codigo: b.aula.codigo, dispositivo, dia: ayer, motor: "local", turnos, lecciones: 0 }),
        }),
      );
    const dispositivos = Array.from({ length: 60 }, () => randomUUID());
    for (const dispositivo of dispositivos) expect((await enviar(dispositivo)).status).toBe(200);

    const sobrante = await enviar(randomUUID());
    expect(sobrante.status).toBe(429);
    expect((await sobrante.json()).error.code).toBe("DEMASIADOS_DISPOSITIVOS");
    expect((await enviar(dispositivos[0], 2)).status).toBe(200);

    const { count } = await b.cliente.from("conteo").select("id", { count: "exact", head: true }).eq("dia", ayer);
    expect(count).toBe(60);
  });

  test("70 dispositivos nuevos en paralelo dejan exactamente 60", async () => {
    const [, b] = profesores;
    const anteayer = new Date(Date.now() - 2 * 86_400_000).toISOString().slice(0, 10);
    const respuestas = await Promise.all(
      Array.from({ length: 70 }, () =>
        postConteo(
          new Request("http://localhost/api/v1/conteos", {
            method: "POST",
            body: JSON.stringify({
              codigo: b.aula.codigo, dispositivo: randomUUID(), dia: anteayer, motor: "nube", turnos: 1, lecciones: 0,
            }),
          }),
        ),
      ),
    );
    expect(respuestas.filter((r) => r.status === 200)).toHaveLength(60);
    expect(respuestas.filter((r) => r.status === 429)).toHaveLength(10);
    const { count } = await b.cliente.from("conteo").select("id", { count: "exact", head: true }).eq("dia", anteayer);
    expect(count).toBe(60);
  });

  test("el alumno lee el tema activo de su aula por el código", async () => {
    const { GET } = await import("@/app/api/v1/aulas/[codigo]/tema/route");
    const leer = (codigo: string) =>
      GET(new Request(`http://localhost/api/v1/aulas/${codigo}/tema`), { params: Promise.resolve({ codigo }) });

    const existente = await leer(profesores[0].aula.codigo.toLowerCase());
    expect(existente.status).toBe(200);
    expect((await existente.json()).data).toEqual({ tema_activo: "Fracciones" });
    expect((await leer("0000")).status).toBe(400);
  });

  test("un profesor no cambia ni borra el aula de otro", async () => {
    const [a, b] = profesores;
    const cambio = await a.cliente.from("aula").update({ tema_activo: "ajeno" }).eq("id", b.aula.id).select("id");
    expect(cambio.data).toEqual([]);
    const borrado = await a.cliente.from("aula").delete().eq("id", b.aula.id).select("id");
    expect(borrado.data).toEqual([]);
    const deB = await b.cliente.from("aula").select("tema_activo").eq("id", b.aula.id);
    expect(deB.data).toEqual([{ tema_activo: "Fracciones" }]);
  });

  test("el profesor no elige el código ni el dueño del aula", async () => {
    const [a, b] = profesores;
    const conCodigo = await a.cliente.from("aula").insert({ codigo: "ABCDEF", nombre: "x", tema_activo: "x" });
    expect(conCodigo.error).not.toBeNull();
    const conDueno = await a.cliente.from("aula").insert({ profesor_id: b.id, nombre: "x", tema_activo: "x" });
    expect(conDueno.error).not.toBeNull();
  });

  test("el aula exige un nombre de 1 a 60 caracteres y el profesor lo cambia", async () => {
    const [a] = profesores;
    expect((await a.cliente.from("aula").insert({ tema_activo: "x" })).error).not.toBeNull();
    expect((await a.cliente.from("aula").insert({ nombre: " " })).error).not.toBeNull();
    expect((await a.cliente.from("aula").insert({ nombre: "x".repeat(61) })).error).not.toBeNull();
    const cambio = await a.cliente.from("aula").update({ nombre: "Salón 4" }).eq("id", a.aula.id).select("nombre");
    expect(cambio.data).toEqual([{ nombre: "Salón 4" }]);
  });

  test("sin sesión no se lee ni se escribe nada", async () => {
    const anonimo = createClient(url, CLAVE_LOCAL);
    expect((await anonimo.from("aula").select("id")).error?.code).toBe("42501");
    expect((await anonimo.from("conteo").select("id")).error?.code).toBe("42501");
    const rpc = await anonimo.rpc("registrar_conteo", {
      p_codigo: profesores[0].aula.codigo,
      p_dispositivo: randomUUID(),
      p_dia: new Date().toISOString().slice(0, 10),
      p_motor: "local",
      p_turnos: 1,
      p_lecciones: 1,
    });
    expect(rpc.error).not.toBeNull();
  });
});
