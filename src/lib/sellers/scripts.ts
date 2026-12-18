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
const DUO = "Los dos en cuadro, con el celular en vertical y luz de ventana. Hablá natural, con tus palabras. Dejá 3 segundos de silencio al final de cada corte.";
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

  // ---- Videos del equipo para redes: frases cortas, se dicen con palabras propias ----
  {
    key: "como-se-te-ocurrio",
    label: "¿Cómo se te ocurrió SOSme? · entrevista (equipo)",
    title: "¿Cómo se te ocurrió SOSme?",
    intro: "Tomi pregunta y Santi responde, como una charla. Cada pregunta con su respuesta es un video aparte. Si Tomi no sale en cuadro, su pregunta va como texto en pantalla. Hablá con tus palabras, sin nombres ni casos de pacientes.",
    steps: [
      story("1 · Tomi pregunta, Santi responde mirando a Tomi", "Tomi: «Santi, ¿cómo se te ocurrió SOSme?» Santi: «Soy musicoterapeuta. Acompañando a mis pacientes escuché situaciones de todo tipo: alguien que se descompone en la calle, alguien que se pierde, a alguien le roban el celular.»"),
      story("2 · Tomi pregunta. Santi responde despacio, con una pausa", "Tomi: «¿Y qué pensaste cuando viste eso?» Santi: «Me pregunté qué pasa si esa persona no puede hablar. Aparece alguien que quiere ayudar, pero no sabe cómo se llama ni a quién avisar. Y el celular, que tendría todo eso, está robado, sin batería o lejos.»"),
      story("3 · Tomi pregunta. Santi muestra la credencial", "Tomi: «¿Y qué es SOSme?» Santi: «Un QR en una credencial, un sticker o una chapita, con los datos que quien ayuda necesita. Se escanea con la cámara del celular, sin bajar ninguna app. Ve los contactos y con un toque llama a la familia.»"),
      story("4 · Tomi pregunta. Santi muestra la chapita", "Tomi: «¿Y por qué también mascotas?» Santi: «Porque a ellas les pasa lo mismo: tampoco pueden decir dónde viven. Por eso también hicimos la chapita.»"),
      story("5 · Tomi pregunta. Santi cierra mirando a cámara", "Tomi: «¿Qué querés lograr con esto?» Santi: «Que la gente pueda reencontrarse con sus seres queridos sin tanta fricción. Y que, si alguien te ayuda, tenga los datos en el momento justo.»"),
    ],
  },
  {
    key: "telefonos-de-memoria",
    label: "¿Cuántos teléfonos te sabés? · equipo",
    title: "¿Cuántos teléfonos te sabés de memoria?",
    intro: DUO,
    steps: [
      story("1 · Santi, a Tom, con cara de curiosidad", "Tom, ¿cuántos teléfonos te sabés de memoria?"),
      story("2 · Tom, pensando", "El mío… y el de mi vieja. Creo."),
      story("3 · Santi", "¿Y si se te apaga el celular?"),
      story("4 · Tom, mostrá la credencial a cámara", "Por eso hicimos esto."),
    ],
  },
  {
    key: "que-ve-quien-te-encuentra",
    label: "Qué ve quien te encuentra · equipo",
    title: "Qué ve quien te encuentra",
    intro: `${DUO} Aparte, grabá la pantalla del celular que escanea, con un perfil de ejemplo.`,
    steps: [
      story("1 · Tom, con la credencial en la mano", "Si me pasa algo y alguien me ayuda…"),
      story("2 · Santi escanea la credencial con la cámara del celular", "…escanea esto con la cámara. Sin bajar nada y sin registrarse."),
      say("3 · Grabá la pantalla de Santi al escanear. Que se vean los contactos y los botones", "Solo pantalla, sin voz. Usá un perfil de ejemplo con solo el nombre, sin apellido."),
      story("4 · Tom, a cámara", "Con un toque llama a mi familia."),
    ],
  },
  {
    key: "sin-bateria-actuada",
    label: "Me quedé sin batería · actuada (equipo)",
    title: "Me quedé sin batería (actuada)",
    intro: `${DUO} Santi hace de quien ayuda. Tom tiene el celular apagado.`,
    steps: [
      story("1 · Tom, mirá el celular apagado", "Se me murió el celular y no me acuerdo ningún número."),
      story("2 · Tom, a Santi. Mostrá la credencial", "¿Me ayudás?"),
      story("3 · Santi escanea con su celular", "Listo, ya llamo a tu familia."),
      story("4 · Tom, a cámara. Sonreí", "Así de simple."),
    ],
  },
  {
    key: "activar-en-60-segundos",
    label: "Activar un QR en 60 segundos · equipo",
    title: "Activamos un QR en 60 segundos",
    intro: "Una sola persona. Grabá la pantalla del celular con un cronómetro visible y contá lo que hacés. Probalo antes: si tarda más, el título pasa a «en 2 minutos».",
    steps: [
      say("1 · Voz: «Vamos a activar un QR con el reloj en marcha»", "Mostrá el cronómetro y la credencial. Con cámara o solo voz."),
      say("2 · Grabá la pantalla: escaneá el QR y creá la cuenta", "Solo pantalla. Hablá contando cada paso, con voz tranquila."),
      say("3 · Grabá la pantalla: cargá el nombre y los contactos", "Solo nombres, sin apellido. Usá datos de ejemplo."),
      story("4 · A cámara, mostrá el cronómetro final", "Eso fue todo."),
    ],
  },
  {
    key: "lo-que-no-hace",
    label: "Lo que SOSme NO hace · equipo",
    title: "Lo que SOSme NO hace",
    intro: "Una persona sola a cámara, o los dos alternando una frase cada uno. Dicho con calma, mirando a cámara.",
    steps: [
      story("1 · A cámara", "SOSme no es un GPS."),
      story("2 · A cámara", "No tenés que bajar ninguna app."),
      story("3 · A cámara", "Y no reemplaza al 911."),
      story("4 · A cámara. Mostrá la credencial", "Es para que quien te encuentre pueda avisarle a tu familia. Nada más, y nada menos."),
    ],
  },
  {
    key: "la-chapita",
    label: "La chapita · equipo",
    title: "La chapita de la mascota",
    intro: "No hace falta perro: poné la chapita en un collar sobre una mesa. Se muestra el collar y la pantalla de quien escanea. La voz va encima, sin dar la cara.",
    steps: [
      say("1 · Plano cerrado del collar con la chapita sobre una mesa", "Dejá la cámara quieta 5 segundos."),
      say("2 · Escaneá la chapita con la cámara del celular", "Que se vea la mano y el celular. Cuidá que el QR no se lea en el video."),
      say("3 · Grabá la pantalla: el perfil de mascota de ejemplo", "Usá solo un nombre, por ejemplo Luna."),
      voice("Si se escapa y alguien la encuentra, escanea la chapita"),
      voice("Ve a quién llamar y le avisa a su familia"),
    ],
  },
  {
    key: "preguntas-rapidas",
    label: "Preguntas que nos hacen · equipo",
    title: "Preguntas que nos hacen",
    intro: `${DUO} Uno pregunta y el otro responde en una frase. Cada pregunta es un video aparte, de unos 15 segundos.`,
    steps: [
      story("1 · Santi pregunta, Tom responde", "¿Hay que bajar una app? No. Se escanea con la cámara del celular y listo."),
      story("2 · Santi pregunta, Tom responde", "¿Qué pasa si no renuevo el Pro? El perfil sigue funcionando, con hasta 2 contactos."),
      story("3 · Santi pregunta, Tom responde", "¿Se ve mi número? Sí: quien llama o escribe lo ve. Pero no tiene que agendarlo ni tipearlo."),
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
