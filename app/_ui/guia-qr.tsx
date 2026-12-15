import type { Idioma } from "./idioma";
import type { EstadoSinConexion } from "./sin-conexion";
import estilos from "./ui.module.css";

const GUIA = {
  es: {
    titulo: "Repartir el tutor por QR",
    pasosProfesor: [
      "Pide a tus alumnos que abran el tutor web con internet antes de cambiar de red.",
      "Comprueba que el Samsung A17 con el prototipo de Cocuyo tenga el archivo del tutor (.gguf).",
      "Toca Crear la red del aula. Luego toca Encender el servidor.",
      "Toca Mostrar el QR de Wi-Fi y espera a que se conecten los alumnos.",
      "Toca Mostrar QR de descarga. Mantén la red y el servidor activos.",
      "Pide a tus alumnos que descarguen el archivo, vuelvan al tutor web que dejaron abierto y toquen Elegir archivo.",
    ],
    recibir: "Recibir por QR",
    estado: {
      preparando: "Mantén internet mientras Cocuyo prepara el tutor web para cambiar de red.",
      lista: "Puedes cambiar a la red del aula. Mantén abierto el tutor web.",
      "sin-soporte": "Usa un navegador actualizado para preparar el tutor antes de cambiar de red.",
    },
    pasosAlumno: [
      "Abre la cámara del teléfono y escanea el QR de Wi-Fi del profesor. Únete a la red.",
      "Mantén la conexión si el teléfono avisa que la red no tiene internet.",
      "Escanea el QR de descarga con la cámara. Abre la página local y toca Descargar.",
      "Espera a que termine la descarga. Vuelve al tutor web que abriste con internet.",
      "Toca Elegir archivo y selecciona el archivo en Descargas. Espera a que Cocuyo lo verifique y abra el chat.",
    ],
    codigo: "El código del aula se escribe en el chat para asociar los conteos de uso al aula.",
  },
  en: {
    titulo: "Share the tutor by QR",
    pasosProfesor: [
      "Ask students to open the web tutor with internet before they switch networks.",
      "Check that the Samsung A17 with the Cocuyo sharing prototype has the tutor file (.gguf).",
      "Tap Crear la red del aula (create the classroom network). Then tap Encender el servidor (start the server).",
      "Tap Mostrar el QR de Wi-Fi (show the Wi-Fi QR). Wait for students to connect.",
      "Tap Mostrar QR de descarga (show the local download QR). Keep the network and server running.",
      "Ask students to download the file, return to the web tutor they left open and tap Choose file.",
    ],
    recibir: "Receive by QR",
    estado: {
      preparando: "Stay online while Cocuyo prepares the web tutor for the classroom network.",
      lista: "You can switch to the classroom network. Keep the web tutor open.",
      "sin-soporte": "Use an up-to-date browser to prepare the tutor before switching networks.",
    },
    pasosAlumno: [
      "Open your phone’s camera and scan the teacher’s Wi-Fi QR. Join the network.",
      "Stay connected if your phone warns that the network has no internet.",
      "Scan the download QR with the camera. Open the local page and tap Descargar.",
      "Wait for the download to finish. Return to the web tutor you opened with internet.",
      "Tap Choose file and select the file in Downloads. Wait for Cocuyo to verify it and open the chat.",
    ],
    codigo: "Enter the classroom code in the chat to link usage counts to the classroom.",
  },
} as const;

export function GuiaProfesor({ idioma }: { idioma: Idioma }) {
  const { titulo, pasosProfesor, codigo } = GUIA[idioma];
  return (
    <details id="reparto-por-qr" className={estilos.guiaQr}>
      <summary>{titulo}</summary>
      <ol>
        {pasosProfesor.map((paso) => <li key={paso}>{paso}</li>)}
      </ol>
      <p>{codigo}</p>
    </details>
  );
}

export function GuiaAlumno({ idioma, estado }: { idioma: Idioma; estado: EstadoSinConexion }) {
  const { recibir, pasosAlumno, codigo } = GUIA[idioma];
  return (
    <details className={estilos.guiaQr}>
      <summary>{recibir}</summary>
      <p role="status">{GUIA[idioma].estado[estado]}</p>
      <ol>
        {pasosAlumno.map((paso) => <li key={paso}>{paso}</li>)}
      </ol>
      <p>{codigo}</p>
    </details>
  );
}
