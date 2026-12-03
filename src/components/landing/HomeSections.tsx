import Image from "next/image";
import Link from "next/link";
import { botonPrimario, eyebrow, h2, lead, section, wrap } from "@/components/landing/ui";
import { cn } from "@/lib/utils/cn";

const IMG = "/images/landing/nueva";

const PASOS = [
  {
    title: "Activás el QR y cargás el perfil",
    text: "Foto, contactos de emergencia, salud e instrucciones. Lo cambiás cuando quieras.",
    image: "form-mascota-1-foto.png",
    alt: "Formulario para cargar la foto del perfil",
  },
  {
    title: "Alguien lo escanea con la cámara",
    text: "Ve el perfil en el navegador y te contacta con un toque. No necesita registrarse.",
    image: "perfil-persona-contactos.png",
    alt: "Botones para llamar o escribir por WhatsApp a los contactos de emergencia",
  },
  {
    title: "Te llega el aviso con la ubicación",
    text: "Si quien escanea comparte dónde está, te llega una alerta con la ubicación exacta.",
    image: "step-01-location.png",
    alt: "Pantalla que pide compartir la ubicación",
  },
];

export function HowItWorks() {
  return (
    <section id="como-funciona" className={cn(section, "bg-celeste")}>
      <div className={wrap}>
        <div className="mb-[52px] flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
          <div>
            <p className={eyebrow}>Cómo funciona</p>
            <h2 className={h2}>Tres pasos, <span className="subrayado-marca">cero vueltas</span></h2>
          </div>
          <p className={cn(lead, "lg:max-w-[28em]")}>
            Lo activás una vez y queda listo. El día que alguien lo escanea, ya sabe qué hacer.
          </p>
        </div>
        <ol className="grid gap-6 lg:grid-cols-3">
          {PASOS.map((paso, i) => (
            <li key={paso.title} className="flex flex-col gap-3 overflow-hidden rounded-[28px] bg-crema px-7 pt-[30px]">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-violeta font-titulo text-lg font-semibold text-crema" aria-hidden>
                {i + 1}
              </span>
              <h3 className="text-[22px] font-medium leading-tight">{paso.title}</h3>
              <p className="text-[17px] font-light">{paso.text}</p>
              <Image
                src={`${IMG}/${paso.image}`}
                alt={paso.alt}
                width={429}
                height={900}
                className="mx-auto -mb-[90px] mt-auto h-auto w-[62%] max-w-[260px] pt-4 drop-shadow-[0_18px_24px_rgba(33,80,90,.18)] lg:w-[78%]"
              />
            </li>
          ))}
        </ol>
        <p className="mt-7 flex max-w-[60em] items-start gap-2.5 text-[15px]">
          <span className="mt-px grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full border-[1.5px] border-current font-titulo text-[13px] font-semibold" aria-hidden>
            i
          </span>
          SOSme no tiene GPS ni rastrea en tiempo real: la ubicación llega solo cuando la persona que
          escanea decide compartirla.
        </p>
      </div>
    </section>
  );
}

const LINEAS = [
  {
    href: "/servicios/personas",
    eyebrow: "Personas",
    title: "La llevan puesta. Si pasa algo, te enterás vos.",
    items: ["Adultos mayores, chicos, personas con discapacidad", "Datos de salud y medicación a la vista", "Credencial al cuello o sticker en el casco"],
    image: "/images/landing/viejita.jpeg",
    alt: "Adulta mayor sonriendo con la credencial SOSme al cuello",
    color: "bg-violeta text-crema",
  },
  {
    href: "/servicios/mascotas",
    eyebrow: "Mascotas",
    title: "Si se pierde, quien la encuentra sabe a quién llamar.",
    items: ["Chapita resistente al agua", "Instrucciones: si es miedosa, si toma medicación", "Libreta sanitaria digital incluida"],
    image: "/images/landing/use-case-mascotas.jpg",
    alt: "Golden retriever con chapita SOSme en el collar",
    color: "bg-menta text-petroleo",
  },
];

export function ForWhom() {
  return (
    <section id="casos" className={section}>
      <div className={wrap}>
        <div className="mb-[52px]">
          <p className={eyebrow}>Para quién</p>
          <h2 className={h2}>Para quien más <span className="subrayado-marca">te importa</span></h2>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          {LINEAS.map((linea) => (
            <Link key={linea.href} href={linea.href} className={cn("flex flex-col overflow-hidden rounded-[28px]", linea.color)}>
              <div className="relative aspect-square">
                <Image src={linea.image} alt={linea.alt} fill sizes="(min-width: 1024px) 590px, 100vw" className="object-cover" />
              </div>
              <div className="grid gap-3.5 px-7 pb-9 pt-8 lg:px-[34px]">
                <p className={eyebrow}>{linea.eyebrow}</p>
                <h3 className="titulo-marca text-[38px]">{linea.title}</h3>
                <ul className="mt-1.5 list-disc pl-5 font-light">
                  {linea.items.map((item) => <li key={item}>{item}</li>)}
                </ul>
                <span className="mt-2 font-medium">Conocer más →</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

const LIBRETA = [
  ["Cargás vacunas y controles", "Con recordatorio de la próxima dosis."],
  ["Le mostrás un QR al veterinario", "Es otro QR, no el de la chapita, y vence en 24 horas."],
  ["Carga la visita y te avisamos", "Queda guardada en la libreta y te llega una notificación."],
];

const TELEFONOS = [
  { image: "libreta-registrar.png", alt: "Libreta: registrar vacuna o control", pos: "translate-x-[12%] -rotate-[5deg] scale-[.92]" },
  { image: "libreta-qr-veterinario.png", alt: "QR temporal para el veterinario", pos: "relative z-10" },
  { image: "libreta-visita-guardada.png", alt: "Visita veterinaria guardada en la libreta", pos: "-translate-x-[12%] rotate-[5deg] scale-[.92]" },
];

export function HealthBookSection({
  steps = LIBRETA,
  intro,
  cta = { label: "Ver la libreta →", href: "/servicios/mascotas" },
}: {
  steps?: string[][];
  intro?: string;
  cta?: { label: string; href: string };
}) {
  return (
    <section id="libreta-sanitaria" className={cn(section, "overflow-x-clip bg-menta")}>
      <div className={cn(wrap, "grid items-center gap-10 lg:grid-cols-[.9fr_1.1fr] lg:gap-[60px]")}>
        <div>
          <p className={eyebrow}>Libreta sanitaria digital</p>
          <h2 className={h2}>Las vacunas, <span className="subrayado-marca">siempre a mano</span></h2>
          {intro && <p className={cn(lead, "mt-5")}>{intro}</p>}
          <ol className="my-9 grid gap-[22px]">
            {steps.map(([title, text], i) => (
              <li key={title} className="grid grid-cols-[40px_1fr] gap-4">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-petroleo font-titulo text-lg font-semibold text-menta" aria-hidden>
                  {i + 1}
                </span>
                <div>
                  <b className="block text-[19px] font-medium leading-tight">{title}</b>
                  <span className="text-[17px] font-light">{text}</span>
                </div>
              </li>
            ))}
          </ol>
          <Link href={cta.href} className={cn(botonPrimario, "!whitespace-normal text-center")}>{cta.label}</Link>
        </div>
        <div className="flex items-end justify-center">
          {TELEFONOS.map((tel) => (
            <Image
              key={tel.image}
              src={`${IMG}/${tel.image}`}
              alt={tel.alt}
              width={429}
              height={900}
              className={cn("h-auto w-1/3 max-w-[230px] drop-shadow-[0_20px_30px_rgba(33,80,90,.22)]", tel.pos)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
