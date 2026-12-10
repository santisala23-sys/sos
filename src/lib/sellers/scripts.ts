/** Guiones listos para pedir un video. En «comillas» va lo que se lee en pantalla al grabar. */
export type VideoScript = {
  key: string;
  title: string;
  intro: string;
  steps: { title: string; instruction: string }[];
};

const say = (title: string, instruction: string) => ({ title, instruction });
const END = [
  say("Leé: «Pueden compartir la ubicación»", "Solo se usa tu voz: en el video se ve el celular."),
  say("Leé: «Y llamarte o escribirte en un toque»", "Solo se usa tu voz: en el video se ve el celular."),
  say("Mirá a la cámara y decí: «¿Viste qué útil?»", "Sonreí. Podés repetirlo."),
];

/** Los cortes que empiezan con «Voz:» graban solo audio, sin cámara. */
export const isVoiceStep = (title: string) => /^voz:/i.test(title.trim());

const voice = (line: string) => say(`Voz: «${line}»`, "Solo se graba tu voz. Hablá cerca del celular.");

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
  {
    key: "me-desoriente",
    title: "Me desorienté",
    intro: "Son 7 videos cortitos. Tené tu pulsera puesta.",
    steps: [
      say("Decí: «Me bajé en otra parada»", "Mirá a la cámara."),
      say("Decí: «Estoy un poco perdida»", "Mirá para los costados y después a la cámara."),
      say("Decí: «Muestro mi pulsera»", "Acercala a la cámara y quedate quieta 5 segundos."),
      say("Decí: «Mi familia sabe dónde estoy»", "Decilo tranquila, sonriendo."),
      ...END,
    ],
  },
  {
    key: "sin-bateria",
    title: "Me quedé sin batería",
    intro: "Son 7 videos cortitos. Tené a mano tu credencial y tu celular.",
    steps: [
      say("Decí: «Me quedé sin batería»", "Mostrá el celular apagado."),
      say("Decí: «No me acuerdo cómo volver»", "Mirá para los costados y después a la cámara."),
      say("Decí: «Pido ayuda y muestro mi credencial»", "Acercala a la cámara y quedate quieto 5 segundos."),
      say("Decí: «Escanean y llaman a mi familia»", "Decilo mirando a la cámara."),
      ...END,
    ],
  },
  {
    key: "caida-bici",
    title: "Me caí de la bici",
    intro: "Son 7 videos cortitos. Tené el casco con el sticker. No te caigas de verdad.",
    steps: [
      say("Decí: «Me caí de la bici»", "Sentate al lado de la bici."),
      say("Decí: «Alguien quiere ayudarme»", "Mirá hacia arriba, como si te hablaran."),
      say("Decí: «Escanea el sticker de mi casco»", "Acercá el sticker a la cámara y quedate quieto 5 segundos."),
      say("Decí: «Ve a quién llamar y mi grupo de sangre»", "Decilo mirando a la cámara."),
      ...END,
    ],
  },
];
