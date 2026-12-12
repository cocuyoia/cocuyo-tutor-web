// Next genera esta respuesta durante `next build`, cuando .next/static ya
// existe, y la sirve como un archivo estático. Así entra en la salida que el
// adaptador de Amplify empaqueta dentro del mismo build.
import { listaPrecache } from "@/lib/pwa/precache";

export function GET() {
  return Response.json(listaPrecache(process.cwd()));
}
