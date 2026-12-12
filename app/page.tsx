import { Cabecera, Consejo, Titular, estilos } from "./_ui/ui";
import ComoFunciona from "./como-funciona";

const HAY_NUBE = Boolean(process.env.NEXT_PUBLIC_NUBE_URL);

// A1. El alumno entra sin cuenta; el profesor entra a su panel con cuenta.
export default function Inicio() {
  return (
    <main className={estilos.pantalla}>
      <Cabecera />
      <div className={estilos.contenido}>
        <Titular titulo="Tutor de matemáticas que funciona sin internet">
          Cocuyo ayuda a niños de primaria con las matemáticas. Corre en el navegador del aula.
        </Titular>
        <ComoFunciona nube={HAY_NUBE} />
        <Consejo>Cocuyo funciona en el navegador. No instalas nada.</Consejo>
      </div>
    </main>
  );
}
