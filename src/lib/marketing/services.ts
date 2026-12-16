import type { LucideIcon } from "lucide-react";
import {
  Bell,
  HeartPulse,
  MessageCircle,
  PawPrint,
  Phone,
} from "lucide-react";

export type ServiceSlug = "personas" | "mascotas";

export type ServiceHeroSlide = {
  src: string;
  alt: string;
  /** Encuadre con object-cover (p. ej. "50% 25%"). */
  objectPosition?: string;
};

export type ServiceStep = {
  title: string;
  text: string;
};

export type ServiceShare = {
  eyebrow: string;
  title: string;
  text: string;
};

export type ServiceContent = {
  slug: ServiceSlug;
  href: string;
  navLabel: string;
  title: string;
  eyebrow: string;
  heroHeadline: string;
  heroSupport: string;
  image: string;
  imageAlt: string;
  heroImage: string;
  heroImageAlt: string;
  /** Si hay más de una, el hero rota entre ellas. */
  heroSlides?: readonly ServiceHeroSlide[];
  /** Hero solo en /servicios/{slug}; si no está, se usa heroSlides. */
  serviceHeroSlides?: readonly ServiceHeroSlide[];
  accentFrom: string;
  accentTo: string;
  /** Pasos del circuito, antes de los beneficios. */
  steps?: readonly ServiceStep[];
  featuresTitle: string;
  features: { icon: LucideIcon; title: string; text: string }[];
  /** Bloque de tutoría compartida (Plan Pro). */
  share?: ServiceShare;
  scenariosTitle: string;
  scenarios: string[];
  ctaTitle: string;
  ctaText: string;
};

export const SERVICES: Record<ServiceSlug, ServiceContent> = {
  personas: {
    slug: "personas",
    href: "/servicios/personas",
    navLabel: "Personas",
    title: "SOSme para personas",
    eyebrow: "Personas",
    heroHeadline: "La llevan puesta. Si pasa algo, te enterás vos.",
    heroSupport:
      "Armás el perfil de un niño, un adulto mayor, una persona con discapacidad o alguien que sale a la calle. Quien escanea ve a quién llamar y los datos importantes. Te llega una notificación cuando lo escanean, y otra si comparten la ubicación exacta.",
    image: "/images/landing/nueva/elena-parque.jpg",
    imageAlt:
      "Adulta mayor sonriendo con credencial ESCANEAME y código QR SOSme en el cuello",
    heroImage: "/images/landing/nueva/elena-parque.jpg",
    heroImageAlt:
      "Adulta mayor sonriendo con credencial ESCANEAME y código QR SOSme en el cuello",
    heroSlides: [
      {
        src: "/images/landing/nueva/elena-parque.jpg",
        alt: "Adulta mayor sonriendo con credencial ESCANEAME y código QR SOSme en el cuello",
        objectPosition: "50% 40%",
      },
      {
        src: "/images/landing/personas-moto-qr.jpeg",
        alt: "Motociclista con sticker QR violeta SOSme en el casco al atardecer",
        objectPosition: "50% 40%",
      },
    ],
    serviceHeroSlides: [
      {
        src: "/images/landing/nueva/elena-parque.jpg",
        alt: "Adulta mayor sonriendo en el parque con la credencial ESCANEAME SOSme al cuello",
        objectPosition: "65% 50%",
      },
    ],
    accentFrom: "from-rose-600",
    accentTo: "to-orange-700",
    steps: [
      {
        title: "Creás el perfil",
        text: "Nombre, a quién llamar, alergias, medicación e instrucciones. Vos quedás como responsable: en SOSme, el tutor.",
      },
      {
        title: "Lo lleva puesto",
        text: "En el cuello, la mochila, la credencial o el casco.",
      },
      {
        title: "Si lo escanean, te enterás",
        text: "Te llega una notificación, y otra si comparten su ubicación exacta. Además pueden llamarte o escribirte por WhatsApp.",
      },
    ],
    featuresTitle: "Qué pasa cuando escanean",
    features: [
      {
        icon: Bell,
        title: "Te llega la alerta",
        text: "Cuando lo escanean y cuando comparten la ubicación exacta.",
      },
      {
        icon: Phone,
        title: "Contacto al toque",
        text: "Pueden llamarte o escribirte por WhatsApp, sin instalar nada.",
      },
      {
        icon: HeartPulse,
        title: "Si no puede hablar",
        text: "Alergias, medicación, grupo sanguíneo e instrucciones ya están en el perfil.",
      },
      {
        icon: MessageCircle,
        title: "Chat en vivo",
        text: "Podés seguir la conversación con quien escaneó, sin perder el hilo.",
      },
    ],
    scenariosTitle: "Pensado para momentos reales",
    scenarios: [
      "Niños en el colegio, la colonia o un viaje",
      "Adultos mayores que salen solos",
      "Personas con discapacidad o una condición que conviene tener a la mano",
      "En la moto o lejos de casa: el QR en el casco dice quién es y a quién avisar",
    ],
    ctaTitle: "Creá el perfil de quien más importa",
    ctaText:
      "Elegí tu QR, lo activás con la cámara y queda listo.",
  },
  mascotas: {
    slug: "mascotas",
    href: "/servicios/mascotas",
    navLabel: "Mascotas",
    title: "SOSme para mascotas",
    eyebrow: "Mascotas",
    heroHeadline: "Si se pierde, te enterás vos.",
    heroSupport:
      "Cuando escanean la chapita te llega una notificación; quien la escanea puede contactarte y compartir la ubicación exacta. La libreta no se abre con ese QR: vacunas y veterinario quedan en tu panel, con un acceso aparte para el veterinario de 24 horas.",
    image: "/images/landing/use-case-mascotas.jpg",
    imageAlt:
      "Golden retriever con collar violeta y chapita rosa ESCANEAME SOSme en un parque",
    heroImage: "/images/landing/use-case-mascotas.jpg",
    heroImageAlt:
      "Golden retriever con collar violeta y chapita rosa ESCANEAME SOSme en un parque",
    heroSlides: [
      {
        src: "/images/landing/use-case-mascotas.jpg",
        alt: "Golden retriever con collar violeta y chapita rosa ESCANEAME SOSme en un parque",
        objectPosition: "50% 40%",
      },
      {
        src: "/images/landing/perro2.jpeg",
        alt: "Perro atigrado con collar verde y chapita celeste ESCANEAME SOSme en un parque",
        objectPosition: "50% 40%",
      },
    ],
    serviceHeroSlides: [
      {
        src: "/images/landing/nueva/ia-paseo-chapita-celeste.jpg",
        alt: "Perro atigrado paseando en la plaza con chapita celeste SOSme en el collar",
        objectPosition: "40% 55%",
      },
    ],
    accentFrom: "from-teal-600",
    accentTo: "to-emerald-800",
    steps: [
      {
        title: "Creás el perfil",
        text: "Foto, a quién llamar e instrucciones si la encuentran. Vos quedás como responsable: en SOSme, el tutor.",
      },
      {
        title: "El QR va en la chapita",
        text: "En el collar. Quien lo escanea no ve vacunas ni el historial del veterinario.",
      },
      {
        title: "Si lo escanean, te enterás",
        text: "Te llega una notificación, y otra si comparten su ubicación exacta. Además pueden llamarte o escribirte por WhatsApp.",
      },
    ],
    featuresTitle: "Qué pasa cuando escanean la chapita",
    features: [
      {
        icon: Bell,
        title: "Te llega la alerta",
        text: "Cuando lo escanean y cuando comparten la ubicación exacta.",
      },
      {
        icon: Phone,
        title: "Contacto al toque",
        text: "Pueden llamarte o escribirte por WhatsApp, sin instalar nada.",
      },
      {
        icon: PawPrint,
        title: "Solo lo necesario para encontrarla",
        text: "Ven el nombre, cómo acercarse y a quién avisar. La libreta no está en ese QR.",
      },
      {
        icon: MessageCircle,
        title: "Chat en vivo",
        text: "Podés seguir la conversación con quien la encontró, sin perder el hilo.",
      },
    ],
    scenariosTitle: "Pensado para cuando no estás",
    scenarios: [
      "Si se escapa en un paseo o en la calle",
      "En la guardería, un viaje o la casa de alguien",
      "Cuando la encuentra una persona que no te conoce",
      "Si hay que avisar al toque y vos no estás ahí",
    ],
    ctaTitle: "Activá la libreta de tu mascota",
    ctaText:
      "Creá el perfil, cargá vacunas y compartí el acceso con el veterinario cuando haga falta.",
  },
};

export const SERVICE_LIST = Object.values(SERVICES);

/** Card Personas (home): rotación automática entre estas dos fotos. */
export const USE_CASE_PERSONAS_CARD_IMAGES = [
  "/images/landing/nueva/elena-parque.jpg",
  "/images/landing/personas-moto-qr.jpeg",
] as const;

/** Card Mascotas (home): rotación automática. */
export const USE_CASE_MASCOTAS_CARD_IMAGES = [
  "/images/landing/use-case-mascotas.jpg",
  "/images/landing/perro2.jpeg",
] as const;

/** Cards del home (casos de uso) — banners estilo hero de servicio. */
export const USE_CASE_CARDS = [
  {
    slug: "personas" as const,
    href: SERVICES.personas.href,
    title: "Personas",
    description: "La llevan puesta. Si pasa algo, te enterás vos.",
    detail:
      "Niños, adultos mayores, personas con discapacidad o el QR en el casco.",
    accentFrom: SERVICES.personas.accentFrom,
    accentTo: SERVICES.personas.accentTo,
    bannerSlides: SERVICES.personas.heroSlides ?? [
      { src: SERVICES.personas.heroImage, alt: SERVICES.personas.heroImageAlt },
    ],
    image: SERVICES.personas.image,
    imageAlt: SERVICES.personas.imageAlt,
    images: USE_CASE_PERSONAS_CARD_IMAGES,
    imageWidth: 1024,
    imageHeight: 1024,
  },
  {
    slug: "mascotas" as const,
    href: SERVICES.mascotas.href,
    title: "Mascotas",
    description: "Si se pierde, te enterás vos.",
    detail:
      "Si lo escanean, te llega el aviso. La libreta y el veterinario quedan aparte.",
    accentFrom: SERVICES.mascotas.accentFrom,
    accentTo: SERVICES.mascotas.accentTo,
    bannerSlides: SERVICES.mascotas.heroSlides ?? [
      { src: SERVICES.mascotas.heroImage, alt: SERVICES.mascotas.heroImageAlt },
    ],
    image: SERVICES.mascotas.image,
    imageAlt: SERVICES.mascotas.imageAlt,
    images: USE_CASE_MASCOTAS_CARD_IMAGES,
    imageWidth: 1024,
    imageHeight: 1024,
  },
] as const;
