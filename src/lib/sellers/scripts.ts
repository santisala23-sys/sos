/** Guiones listos para pedir un video. En «comillas» va lo que se lee en pantalla al grabar. */
export type VideoScript = {
  key: string;
  title: string;
  /** Cómo se nombra en la lista de guiones del admin, si hay dos con el mismo título. */
  label?: string;
  intro: string;
  steps: { title: string; instruction: string }[];
};

const say = (title: string, instruction: string) => ({ title, instruction });
/**
 * Corte de historia: el título es la indicación corta (qué mostrar, cómo decirlo) y el texto a leer
 * va en «comillas» dentro de la instrucción, porque el título admite solo 120 caracteres y la
 * instrucción hasta 400.
 */
const story = (title: string, line: string) => {
  if (line.length > 380) throw new Error(`Corte demasiado largo (${line.length}): ${line.slice(0, 40)}`);
  return { title, instruction: `«${line}»` };
};

/** Los cortes que empiezan con «Voz:» graban solo audio, sin cámara. */
export const isVoiceStep = (title: string) => /^voz:/i.test(title.trim());

const voice = (line: string) => say(`Voz: «${line}»`, "Solo se graba tu voz. Hablá cerca del celular.");

/**
 * Lo que se lee al grabar: lo que está entre «comillas» del título; si no hay, lo que está entre
 * «comillas» de la instrucción (cortes de historia); si tampoco, el título.
 * `short` es lo que entra en una lista (en los cortes de historia, el título, que es corto).
 */
export function readingOf(step: { title: string; instruction?: string }) {
  const instruction = (step.instruction ?? "").trim();
  const inTitle = step.title.match(/«(.+)»/)?.[1];
  if (inTitle) return { text: inTitle, hint: instruction, short: inTitle };
  const inText = instruction.match(/^«([\s\S]+)»$/)?.[1];
  if (inText) return { text: inText.trim(), hint: "", short: step.title };
  return { text: step.title, hint: instruction, short: step.title };
}

const FOUNDERS = "Son 4 cortes y se graban casi seguidos, como si le contaras la historia a un amigo. Hablá natural, no hace falta memorizar: leé y contalo con tus palabras.";
const KIDS = "Son 5 cortes cortitos, como contar una historia. Leé la frase y decila con tu voz, tranquilo.";

export const VIDEO_SCRIPTS: VideoScript[] = [
  {
    key: "tutorial-mascota",
    title: "Cómo crear la cuenta y el perfil de tu mascota",
    intro: "Primero el video de presentación y después 7 frases cortitas solo con tu voz.",
    steps: [
      say(
        "Decí: «Hola, soy Tomi, de SOSme. Te muestro cómo crear tu cuenta y el perfil de tu mascota»",
        "Con cámara. Mostrá el llaverito al final.",
      ),
      voice("Escaneá el QR del llaverito"),
      voice("Creá tu cuenta"),
      voice("Subí una foto y poné el nombre de tu mascota"),
      voice("Dejá tu teléfono de contacto"),
      voice("Contá qué hacer si la encuentran"),
      voice("¡Listo, ya está activado!"),
      voice("Y quien la encuentre puede llamarte"),
    ],
  },

  // ---- Historias para el equipo: pocos cortes, más texto, tono de story time ----
  {
    key: "sin-bateria-equipo",
    label: "Me quedé sin batería · historia (equipo)",
    title: "Me quedé sin batería",
    intro: FOUNDERS,
    steps: [
      story("1 · Gancho. Mirá a la cámara y mostrá el celular apagado", "Te cuento qué pasa cuando te quedás sin batería y no te acordás ningún número. Imaginate: estás lejos de casa, el celular se apaga y no tenés cómo avisarle a nadie."),
      story("2 · Giro. Mostrá la credencial", "Pero llevás tu credencial de SOSme. Le pedís ayuda a alguien y con la cámara de su celular escanea el QR. Sin bajarse nada y sin registrarse."),
      story("3 · Resolución. Contalo tranquilo", "En ese momento le llega un aviso a tu familia. Quien te ayuda los llama o les escribe por WhatsApp con un toque. Y si comparte su ubicación, también les llega."),
      story("4 · Cierre. Sonreí a la cámara", "SOSme no es un GPS: es que alguien pueda ayudarte a volver. Mirá cómo activar el tuyo en sosme.com.ar."),
    ],
  },
  {
    key: "me-desoriente-equipo",
    label: "Me desorienté · historia (equipo)",
    title: "Me desorienté",
    intro: FOUNDERS,
    steps: [
      story("1 · Gancho. Mirá a la cámara y después a los costados", "Te cuento qué pasa cuando te bajás en otra parada y no reconocés nada. Imaginate: las calles se ven todas iguales, el celular no te ayuda y no sabés para qué lado ir."),
      story("2 · Giro. Mostrá la pulsera", "Pero tenés puesta tu pulsera de SOSme. Le pedís ayuda a alguien que pasa y se la mostrás. Con la cámara de su celular escanea el QR, sin bajarse nada y sin registrarse."),
      story("3 · Resolución. Contalo tranquilo", "En ese momento le llega un aviso a tu familia. Quien te ayuda los llama o les escribe por WhatsApp con un toque. Y si comparte su ubicación, también les llega."),
      story("4 · Cierre. Sonreí a la cámara", "SOSme no es un GPS: es que alguien pueda ayudarte a volver. Mirá cómo activar el tuyo en sosme.com.ar."),
    ],
  },
  {
    key: "caida-bici-equipo",
    label: "Me caí de la bici · historia (equipo)",
    title: "Me caí de la bici",
    intro: FOUNDERS,
    steps: [
      story("1 · Gancho. Sentate al lado de la bici", "Te cuento qué pasa si te caés de la bici y te cuesta hasta agarrar el celular. Imaginate: estás en el piso y alguien se acerca para ayudarte, pero no sabe quién sos ni a quién llamar."),
      story("2 · Giro. Mostrá el casco con el sticker", "Pero tu casco tiene el sticker de SOSme. Quien te ayuda lo escanea con la cámara de su celular. Sin bajarse nada y sin registrarse."),
      story("3 · Resolución. Contalo tranquilo", "Ahí ve tus contactos de emergencia y, si los cargaste, tu tipo de sangre y tus alergias. Los llama o les escribe por WhatsApp con un toque, y a tu familia le llega un aviso."),
      story("4 · Cierre. Sonreí a la cámara", "SOSme no es un GPS: es que alguien pueda ayudarte. Mirá cómo activar el tuyo en sosme.com.ar."),
    ],
  },

  // ---- Historias para los chicos: frases cortas, un paso por corte ----
  {
    key: "sin-bateria",
    label: "Me quedé sin batería · para los chicos",
    title: "Me quedé sin batería",
    intro: `${KIDS} Tené a mano tu credencial y tu celular.`,
    steps: [
      story("1 · Mirá a la cámara. Mostrá el celular apagado", "Les cuento qué hago si me quedo sin batería."),
      story("2 · Mirá para los costados", "Imaginá que salí a pasear y mi celular se apagó. No me acuerdo cómo volver."),
      story("3 · Mostrá la credencial. Quedate quieto 5 segundos", "Pero tengo mi credencial. Le pido ayuda a alguien y se la muestro."),
      story("4 · Mirá a la cámara", "La persona escanea el QR con la cámara y llama a mi familia con un toque."),
      story("5 · Sonreí", "¡Y listo! Mi familia se entera enseguida."),
    ],
  },
  {
    key: "me-desoriente",
    label: "Me desorienté · para los chicos",
    title: "Me desorienté",
    intro: `${KIDS} Tené puesta tu pulsera.`,
    steps: [
      story("1 · Mirá a la cámara", "Les cuento qué hago si me bajo en otra parada."),
      story("2 · Mirá para los costados y después a la cámara", "Imaginá que no reconozco nada y no sé para dónde ir."),
      story("3 · Mostrá la pulsera. Quedate quieto 5 segundos", "Pero tengo mi pulsera puesta. Le pido ayuda a alguien y se la muestro."),
      story("4 · Mirá a la cámara", "La persona escanea el QR con la cámara y llama a mi familia con un toque."),
      story("5 · Sonreí", "¡Y listo! Mi familia se entera enseguida."),
    ],
  },
  {
    key: "caida-bici",
    label: "Me caí de la bici · para los chicos",
    title: "Me caí de la bici",
    intro: `${KIDS} Tené el casco con el sticker. No te caigas de verdad.`,
    steps: [
      story("1 · Mirá a la cámara", "Les cuento qué pasa si me caigo de la bici."),
      story("2 · Sentate al lado de la bici. Mirá hacia arriba", "Imaginá que estoy en el piso y alguien viene a ayudarme."),
      story("3 · Mostrá el sticker del casco. Quedate quieto 5 segundos", "Mi casco tiene el sticker de SOSme. La persona lo escanea con la cámara."),
      story("4 · Mirá a la cámara", "Ve a quién llamar y llama a mi familia con un toque."),
      story("5 · Sonreí", "¡Y listo! Mi familia se entera enseguida."),
    ],
  },
];
