import Link from "next/link";
import estilos from "./_ui/ui.module.css";

// El paso de la nube sale solo cuando el build tiene NEXT_PUBLIC_NUBE_URL:
// sin esa variable el tutor responde únicamente en el navegador.
export default function ComoFunciona({ nube }: { nube: boolean }) {
  return (
    <>
      <section className={estilos.lista} aria-labelledby="entrar">
        <h2 id="entrar" className={estilos.subtitulo}>¿Quién eres?</h2>
        <Link href="/tutor" className={estilos.opcion}>
          <span className={estilos.opcionTitulo}>Soy alumno</span>
          <span className={estilos.secundario}>Prepara tu tutor de matemáticas. No necesitas cuenta.</span>
        </Link>
        <Link href="/profesor" className={estilos.opcion}>
          <span className={estilos.opcionTitulo}>Soy profesor</span>
          <span className={estilos.secundario}>Creas tu cuenta y tu aula. Ves los conteos de uso.</span>
        </Link>
      </section>

      <section className={estilos.tarjeta} aria-labelledby="como-funciona">
        <h2 id="como-funciona" className={estilos.subtitulo}>Cómo funciona</h2>
        <ol className={estilos.pasos}>
          <li>El alumno descarga el tutor una sola vez (1,27 GB). El navegador lo guarda.</li>
          <li>Después, el tutor responde en el navegador, también sin conexión.</li>
          {nube && <li>Con conexión, puede responder la nube. La nube recibe la conversación y no la guarda.</li>}
          <li>El profesor crea un aula y reparte su código de 6 letras o números. El alumno escribe el código en el tutor.</li>
          <li>Cuando vuelve la conexión, el tutor envía los conteos de uso al aula. El profesor los ve en su panel.</li>
        </ol>
      </section>

      <section className={estilos.tarjeta} aria-labelledby="datos">
        <h2 id="datos" className={estilos.subtitulo}>Qué datos guarda</h2>
        <p className={estilos.secundario}>
          Cocuyo no guarda lo que escribe el alumno ni sus datos personales. Solo cuenta turnos y lecciones por
          día, con un número al azar por equipo.
        </p>
      </section>
    </>
  );
}
