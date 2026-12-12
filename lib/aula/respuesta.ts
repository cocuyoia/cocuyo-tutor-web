// Forma única de las respuestas de /api/v1: { success, data, error }.

export function exito(data: unknown, status = 200): Response {
  return Response.json({ success: true, data, error: null }, { status });
}

export function fallo(status: number, code: string, message: string): Response {
  return Response.json({ success: false, data: null, error: { code, message } }, { status });
}
