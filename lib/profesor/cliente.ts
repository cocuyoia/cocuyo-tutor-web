// Cliente del backend para el navegador del profesor. Se crea en el primer
// uso: llamarlo solo desde efectos o manejadores de 'use client'.
import { createClient } from "@aws-amplifygen3/backend-client-js";

let cliente: ReturnType<typeof createClient> | undefined;

export function backend() {
  cliente ??= createClient(process.env.AMPLIFY_BACKEND_URL!, process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY!);
  return cliente;
}
