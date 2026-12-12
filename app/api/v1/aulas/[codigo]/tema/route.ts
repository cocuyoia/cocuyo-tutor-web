// El dispositivo del alumno lee aquí el tema activo de su aula.
import { fallo, exito } from "@/lib/aula/respuesta";
import { clienteServicio, temaDeAula } from "@/lib/aula/servidor";
import { normalizarCodigo } from "@/lib/aula/validar";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ codigo: string }> },
): Promise<Response> {
  const codigo = normalizarCodigo((await params).codigo);
  if (codigo === null) return fallo(400, "CODIGO_INVALIDO", "El código del aula no es válido.");

  try {
    const aula = await temaDeAula(clienteServicio(), codigo);
    if (aula === null) return fallo(404, "AULA_NO_EXISTE", "No hay un aula con ese código.");
    return exito(aula);
  } catch (error) {
    console.error("GET /api/v1/aulas/[codigo]/tema falló", error);
    return fallo(500, "ERROR_INTERNO", "No se pudo leer el aula.");
  }
}
