// El dispositivo del alumno envía aquí los conteos del día. No hay cuenta:
// el código del aula decide a qué aula va el conteo, y solo a esa.
import { fallo, exito } from "@/lib/aula/respuesta";
import { clienteServicio, registrarConteo } from "@/lib/aula/servidor";
import { validarConteo } from "@/lib/aula/validar";

const MAX_BYTES = 2048;

export async function POST(request: Request): Promise<Response> {
  // Content-Length corta antes de leer el cuerpo; la medida del texto cubre
  // los envíos sin esa cabecera.
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BYTES) {
    return fallo(413, "CONTEO_DEMASIADO_GRANDE", "El conteo es demasiado grande.");
  }
  const texto = await request.text();
  if (new TextEncoder().encode(texto).length > MAX_BYTES) {
    return fallo(413, "CONTEO_DEMASIADO_GRANDE", "El conteo es demasiado grande.");
  }
  let cuerpo: unknown;
  try {
    cuerpo = JSON.parse(texto);
  } catch {
    return fallo(400, "CONTEO_INVALIDO", "El conteo no es JSON.");
  }

  const resultado = validarConteo(cuerpo, new Date());
  if (!resultado.ok) {
    return fallo(400, "CONTEO_INVALIDO", `Campo inválido: ${resultado.campo}.`);
  }

  try {
    const registro = await registrarConteo(clienteServicio(), resultado.conteo);
    if (registro === "aula_no_existe") return fallo(404, "AULA_NO_EXISTE", "No hay un aula con ese código.");
    if (registro === "tope_dispositivos") {
      return fallo(429, "DEMASIADOS_DISPOSITIVOS", "El aula ya recibió conteos del máximo de dispositivos hoy.");
    }
    return exito(null);
  } catch (error) {
    console.error("POST /api/v1/conteos falló", error);
    return fallo(500, "ERROR_INTERNO", "No se pudo guardar el conteo.");
  }
}
