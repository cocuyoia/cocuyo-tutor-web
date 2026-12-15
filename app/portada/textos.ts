import type { Idioma } from "../_ui/idioma";
export type { Idioma } from "../_ui/idioma";

export const TIENDAS = {
  apple: "https://apps.apple.com/co/app/id6844223946",
  google: "https://play.google.com/store/apps/details?id=com.cocuyoia.cocuyo",
} as const;

export const REPOSITORIO = "https://github.com/cocuyoia/cocuyo-tutor-web";

type Cifra = { valor: string; texto: string; fuente: string };
type Pieza = { titulo: string; texto: string };

// Una ruta del diagrama: los pasos por los que pasan los datos, en orden.
export type Ruta = { titulo: string; nodos: string[] };

export type Textos = {
  rotulo: string;
  titulo: string;
  bajada: string;
  alumno: Pieza;
  profesor: Pieza;
  valorInstalacion: string;
  altDemo: string;
  pieDemo: string;
  demoTitulo: string;
  demoIdioma: string;
  demoVideo: string;
  demoRelato: string;
  demoPregunta: string;
  demoTextoPregunta: string;
  demoPista: string;
  demoTextoPista: string;
  demoEdicion: string;
  verDemo: string;
  verAreas: string;
  areasTitulo: string;
  areasTexto: (total: number) => string;
  problemaTitulo: string;
  problemaTexto: string;
  cifras: Cifra[];
  pasosTitulo: string;
  pasos: Pieza[];
  pasoNube: string;
  flujoTitulo: string;
  flujoTexto: string;
  rutas: Ruta[];
  tecnicaTitulo: string;
  tecnica: Pieza[];
  appTitulo: string;
  appTexto: string;
  appPaises: string;
  appleAntes: string;
  googleAntes: string;
  awsTitulo: string;
  awsTexto: string;
  aws: Pieza[];
  awsNube: Pieza;
  repositorio: string;
  datosTitulo: string;
  datosTexto: string;
  pie: string;
};

const FUENTE_LEE = "LEE, Pontificia Universidad Javeriana. Informe 98, 2024.";

export const TEXTOS: Record<Idioma, Textos> = {
  es: {
    rotulo: "Tutor escolar de 1.º a 11.º",
    titulo: "La luz que no necesita señal.",
    bajada:
      "Cocuyo da pistas para estudiar en siete áreas. El tutor puede responder sin internet después de cargar el modelo.",
    alumno: { titulo: "Soy alumno", texto: "Prepara tu tutor. No necesitas cuenta." },
    profesor: { titulo: "Soy profesor", texto: "Crea tu aula y ve los conteos de uso." },
    valorInstalacion: "Instala Cocuyo y prepara el tutor antes de desconectarte.",
    altDemo:
      "Captura de la app Cocuyo. El tutor da una pista sobre el área de una tapa. El alumno eligió una opción incorrecta y la app le pide intentar otra vez.",
    pieDemo: "Captura de la app móvil de Cocuyo.",
    verDemo: "Ver demostración",
    verAreas: "Explorar las áreas",
    areasTitulo: "Siete áreas para estudiar",
    areasTexto: (total) => `Explora ${total} temas de 1.º a 11.º. Elige un área o haz una pregunta libre.`,
    demoTitulo: "Una pista de matemáticas sin conexión",
    demoIdioma: "Mira el tutor web sin descargar el modelo. El tutor enseña en español.",
    demoVideo: "Demostración del tutor web sin conexión",
    demoRelato: "La grabación muestra el chat después de cargar el modelo y cortar internet. El tutor responde desde el equipo.",
    demoPregunta: "Pregunta en el chat",
    demoTextoPregunta: "¿Cómo sumo 7 + 5?",
    demoPista: "Pista del tutor",
    demoTextoPista: "Puedes contar con los dedos. Empieza en 7 y cuenta 5 más, uno por uno. ¿En qué número terminas?",
    demoEdicion: "El video acorta la espera antes de la pista.",
    problemaTitulo: "El problema",
    problemaTexto:
      "En el campo colombiano, la mayoría de las escuelas no tiene internet. Un tutor que depende de la nube no llega a esas aulas.",
    cifras: [
      { valor: "69,4 %", texto: "de las sedes educativas rurales no tiene acceso a internet.", fuente: FUENTE_LEE },
      {
        valor: "67 %",
        texto: "de las 55.889 sedes educativas del país está en zonas rurales.",
        fuente: "DANE, censo C600 (datos de 2021), citado por el LEE.",
      },
      {
        valor: "71 %",
        texto: "de los estudiantes de 15 años no alcanzó el nivel mínimo en matemáticas.",
        fuente: "PISA 2025 (nivel 2), OCDE.",
      },
    ],
    pasosTitulo: "Cómo funciona",
    pasos: [
      {
        titulo: "Consigue el archivo",
        texto: "Descarga el archivo del modelo (1,27 GB) o recíbelo por QR. Puedes reutilizar una copia guardada en el navegador.",
      },
      {
        titulo: "Aprende sin conexión",
        texto: "Carga el modelo y espera a que abra el chat. El tutor puede responder en el navegador sin conexión.",
      },
      {
        titulo: "El profesor ve el uso",
        texto:
          "El profesor reparte el código de su aula. Cuando vuelve la conexión, ve los conteos de uso en su panel.",
      },
    ],
    pasoNube: "Con conexión, puede responder la nube. La nube recibe la conversación y no la guarda.",
    flujoTitulo: "Cómo viajan los datos",
    flujoTexto: "Cada equipo recibe el archivo del modelo. El navegador comprueba el archivo antes de cargar el modelo.",
    rutas: [
      { titulo: "Con internet", nodos: ["Amazon S3 + CloudFront", "Descarga por partes (1,27 GB)", "Almacén del navegador (OPFS)"] },
      { titulo: "Sin internet", nodos: ["QR del Wi-Fi del aula o copia por USB", "Comprobación sha256", "Almacén del navegador (OPFS)"] },
      { titulo: "Durante la clase", nodos: ["Almacén del navegador (OPFS)", "Tutor en WebAssembly", "Respuesta en el equipo"] },
      { titulo: "Cuando vuelve la conexión", nodos: ["Conteos en IndexedDB", "API del aula (Amplify)", "Panel del profesor"] },
    ],
    tecnicaTitulo: "La técnica",
    tecnica: [
      { titulo: "Descarga reanudable", texto: "Pide el archivo con HTTP Range. Si la red se corta, sigue desde el último byte guardado." },
      { titulo: "Archivo verificado", texto: "Compara el sha256 del archivo con el valor esperado antes de usarlo." },
      { titulo: "Almacén privado del navegador", texto: "Guarda el modelo en OPFS si hay espacio. El navegador puede borrar esa copia." },
      { titulo: "Motor en el equipo", texto: "wllama corre llama.cpp en WebAssembly con varios hilos, gracias al aislamiento COOP y COEP." },
      { titulo: "Solo conteos", texto: "Una cola en IndexedDB envía conteos de turnos por equipo y día." },
    ],
    appTitulo: "También en el teléfono",
    appTexto: "Cocuyo también es una app para iPhone y Android, con el mismo tutor.",
    appPaises: "Disponible en Colombia y Venezuela.",
    appleAntes: "Descárgalo en el",
    googleAntes: "Disponible en",
    awsTitulo: "Construido en AWS",
    awsTexto: "La página, el panel del profesor y la descarga del modelo corren en AWS.",
    aws: [
      { titulo: "AWS Amplify Gen 3", texto: "Aloja la página y el backend: la cuenta del profesor y los conteos de cada aula." },
      { titulo: "Amazon S3 y CloudFront", texto: "Guardan el modelo de 1,27 GB y lo entregan al navegador." },
    ],
    awsNube: { titulo: "AWS Lambda", texto: "Corre el mismo modelo para responder desde la nube cuando hay conexión." },
    repositorio: "Ver el código en GitHub",
    datosTitulo: "Qué datos guarda",
    datosTexto:
      "Cocuyo no guarda lo que escribe el alumno ni sus datos personales. El panel muestra equipos activos y turnos por día.",
    pie: "Cocuyo IA · Intechchain LLC",
  },
  en: {
    rotulo: "School tutor for grades 1–11",
    titulo: "The light that needs no signal.",
    bajada:
      "Cocuyo gives study hints in seven subjects. The tutor can answer offline once the model loads.",
    alumno: { titulo: "I am a student", texto: "Get your tutor ready. No account needed." },
    profesor: { titulo: "I am a teacher", texto: "Create your classroom and see the usage counts." },
    valorInstalacion: "Install Cocuyo and prepare the tutor before you disconnect.",
    altDemo:
      "Screenshot of the Cocuyo app. The tutor gives a hint about the area of a lid. The student chose a wrong option and the app asks them to try again.",
    pieDemo: "Screenshot from the Cocuyo mobile app.",
    verDemo: "View the demo",
    verAreas: "Explore the subjects",
    areasTitulo: "Seven subjects to explore",
    areasTexto: (total) => `Explore ${total} topics for grades 1–11. Pick a subject or ask an open question.`,
    demoTitulo: "A math hint without internet",
    demoIdioma: "See the web tutor without downloading the model. The tutor teaches in Spanish.",
    demoVideo: "Demonstration of the web tutor offline",
    demoRelato: "The recording shows the chat after the model loads and the internet connection is cut. The tutor answers on the device.",
    demoPregunta: "Question in the chat",
    demoTextoPregunta: "How do I add 7 + 5?",
    demoPista: "Tutor’s hint",
    demoTextoPista: "You can count on your fingers. Start at 7 and count 5 more, one at a time. What number do you end on?",
    demoEdicion: "The video shortens the wait before the hint.",
    problemaTitulo: "The problem",
    problemaTexto:
      "In rural Colombia, most schools have no internet. A tutor that depends on the cloud does not reach those classrooms.",
    cifras: [
      { valor: "69.4%", texto: "of rural schools have no internet access.", fuente: FUENTE_LEE },
      {
        valor: "67%",
        texto: "of the country's 55,889 school sites are in rural areas.",
        fuente: "DANE, C600 census (2021 data), cited by LEE.",
      },
      {
        valor: "71%",
        texto: "of 15-year-old students did not reach the minimum level in math.",
        fuente: "PISA 2025 (level 2), OECD.",
      },
    ],
    pasosTitulo: "How it works",
    pasos: [
      {
        titulo: "Get the model file",
        texto: "Download the model file (1.27 GB) or receive it by QR. You can reuse a copy saved in the browser.",
      },
      {
        titulo: "Learn offline",
        texto: "Load the model and wait for the chat to open. The tutor can answer in the browser offline.",
      },
      {
        titulo: "The teacher sees usage",
        texto:
          "The teacher shares the classroom code. When the connection comes back, the teacher sees the usage counts in the panel.",
      },
    ],
    pasoNube: "With a connection, the cloud can answer. The cloud receives the conversation and does not keep it.",
    flujoTitulo: "How the data moves",
    flujoTexto: "Each device receives the model file. The browser checks the file before loading the model.",
    rutas: [
      { titulo: "With internet", nodos: ["Amazon S3 + CloudFront", "Download in parts (1.27 GB)", "Browser storage (OPFS)"] },
      { titulo: "Without internet", nodos: ["Classroom Wi-Fi QR or USB copy", "sha256 check", "Browser storage (OPFS)"] },
      { titulo: "During class", nodos: ["Browser storage (OPFS)", "Tutor in WebAssembly", "Answer on the device"] },
      { titulo: "When the connection returns", nodos: ["Counts in IndexedDB", "Classroom API (Amplify)", "Teacher panel"] },
    ],
    tecnicaTitulo: "The technique",
    tecnica: [
      { titulo: "Resumable download", texto: "It requests the file with HTTP Range. If the network drops, it continues from the last saved byte." },
      { titulo: "Verified file", texto: "It compares the file's sha256 with the expected value before it uses the file." },
      { titulo: "Private browser storage", texto: "It saves the model in OPFS if space permits. The browser may remove that copy." },
      { titulo: "Engine on the device", texto: "wllama runs llama.cpp in WebAssembly with several threads, thanks to COOP and COEP isolation." },
      { titulo: "Counts only", texto: "A queue in IndexedDB sends turn counts per device and day." },
    ],
    appTitulo: "Also on the phone",
    appTexto: "Cocuyo is also an app for iPhone and Android, with the same tutor.",
    appPaises: "Available in Colombia and Venezuela.",
    appleAntes: "Download on the",
    googleAntes: "Get it on",
    awsTitulo: "Built on AWS",
    awsTexto: "The page, the teacher panel and the model download run on AWS.",
    aws: [
      { titulo: "AWS Amplify Gen 3", texto: "Hosts the page and the backend: the teacher account and the counts of each classroom." },
      { titulo: "Amazon S3 and CloudFront", texto: "Store the 1.27 GB model and deliver it to the browser." },
    ],
    awsNube: { titulo: "AWS Lambda", texto: "Runs the same model to answer from the cloud when there is a connection." },
    repositorio: "See the code on GitHub",
    datosTitulo: "What data it keeps",
    datosTexto:
      "Cocuyo does not keep what the student writes or any personal data. The panel shows active devices and turns per day.",
    pie: "Cocuyo IA · Intechchain LLC",
  },
};
