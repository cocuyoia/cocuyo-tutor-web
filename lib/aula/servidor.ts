// Acceso del servidor de la web al backend como service_role (firma SigV4,
// salta RLS). Solo lo importan los route handlers: nunca código del navegador.
import { createClient, type BackendClient } from "@aws-amplifygen3/backend-client-js";
import { defaultChainCredentialsProvider } from "@aws-amplifygen3/auth-js/server";
import type { Conteo } from "./validar";

export function clienteServicio(): BackendClient {
  const url = process.env.AMPLIFY_BACKEND_URL;
  if (!url) throw new Error("AMPLIFY_BACKEND_URL no está definida");
  return createClient(url, {
    awsCredentialsProvider: defaultChainCredentialsProvider("cocuyo-web servidor"),
  });
}

export type ResultadoConteo = "registrado" | "aula_no_existe" | "tope_dispositivos";
const RESULTADOS: readonly string[] = ["registrado", "aula_no_existe", "tope_dispositivos"];

export async function registrarConteo(backend: BackendClient, conteo: Conteo): Promise<ResultadoConteo> {
  const { data, error } = await backend.rpc("registrar_conteo", {
    p_codigo: conteo.codigo,
    p_dispositivo: conteo.dispositivo,
    p_dia: conteo.dia,
    p_motor: conteo.motor,
    p_turnos: conteo.turnos,
    p_lecciones: conteo.lecciones,
  });
  if (error) throw new Error(`registrar_conteo: ${error.code} ${error.message}`);
  if (typeof data !== "string" || !RESULTADOS.includes(data)) {
    throw new Error(`registrar_conteo: resultado desconocido ${JSON.stringify(data)}`);
  }
  return data as ResultadoConteo;
}

/** null cuando el código no corresponde a ningún aula. */
export async function temaDeAula(
  backend: BackendClient,
  codigo: string,
): Promise<{ tema_activo: string | null } | null> {
  const { data, error } = await backend.rpc("tema_de_aula", { p_codigo: codigo });
  if (error) throw new Error(`tema_de_aula: ${error.code} ${error.message}`);
  const filas = data as { tema_activo: string | null }[];
  return filas.length === 0 ? null : { tema_activo: filas[0].tema_activo };
}
