import { estilos } from "../_ui/ui";

// Corre como script en línea, antes y aparte del JS de Next: un Chrome viejo
// no entiende la sintaxis de ese JS (por ejemplo los bloques estáticos de
// clase, Chrome 94+), la página no pasa de «Comprobando…» y no muestra ningún
// error. Por eso este texto usa solo sintaxis ES5. Sin OPFS el tutor tampoco
// puede guardar el modelo. `new Function` funciona porque el sitio no tiene
// CSP; con una CSP sin 'unsafe-eval' esa comprobación marcaría el navegador
// como viejo.
export const COMPROBAR_NAVEGADOR = `(function () {
  var viejo = !(navigator.storage && navigator.storage.getDirectory);
  if (!viejo) {
    try { new Function("class A{static{}}"); } catch (e) { viejo = true; }
  }
  if (!viejo) return;
  var aviso = document.getElementById("aviso-navegador");
  var tutor = document.getElementById("tutor-contenido");
  if (aviso) aviso.style.display = "";
  if (tutor) tutor.style.display = "none";
})();`;

// El script cambia el estilo antes de que React hidrate; de ahí
// suppressHydrationWarning en este panel y en el contenedor del tutor.
export default function AvisoNavegador() {
  return (
    <section id="aviso-navegador" role="alert" className={estilos.panelError} style={{ display: "none" }}
      suppressHydrationWarning>
      <h1 className={estilos.titulo}>Actualiza tu navegador para usar el tutor</h1>
      <p>Este navegador es muy antiguo para el tutor. Actualiza Chrome desde Play Store, o usa otro navegador actualizado, y vuelve a abrir esta página.</p>
    </section>
  );
}

// Va después del panel y del contenedor del tutor: busca los dos por id
// mientras el navegador lee el HTML.
export function ScriptNavegador() {
  return <script dangerouslySetInnerHTML={{ __html: COMPROBAR_NAVEGADOR }} />;
}
