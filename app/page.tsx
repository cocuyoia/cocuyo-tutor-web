import catalogo from "@/lib/curriculo/catalogo.json";
import Portada from "./portada/portada";

const HAY_NUBE = Boolean(process.env.NEXT_PUBLIC_NUBE_URL);

// A1. El alumno entra sin cuenta; el profesor entra a su panel con cuenta.
export default function Inicio() {
  return <Portada nube={HAY_NUBE} totalTemas={catalogo.length} />;
}
