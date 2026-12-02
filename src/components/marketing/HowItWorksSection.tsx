const MEDIA_BASE = "/images/landing/como-funciona";

const VIDEOS = [
  {
    step: "01",
    title: "Activás el producto y cargás el perfil",
    text: "Con la cámara del celular escaneás el QR del collar, creás tu cuenta y completás el perfil de tu perro.",
    src: `${MEDIA_BASE}/crear-cuenta-perro.mp4`,
    poster: `${MEDIA_BASE}/crear-cuenta-perro-poster.jpg`,
  },
  {
    step: "02",
    title: "Escanean el collar",
    text: "Quien encuentra a tu mascota abre el perfil al instante: contactos, ubicación y chat. Sin apps para quien ayuda.",
    src: `${MEDIA_BASE}/escanear-qr.mp4`,
    poster: `${MEDIA_BASE}/escanear-qr-poster.jpg`,
  },
  {
    step: "03",
    title: "Llega la alerta al tutor",
    text: "Cuando alguien escanea el QR, vos recibís la notificación y ves la actividad en el panel de SOSme.",
    src: `${MEDIA_BASE}/alerta-escaneo.mp4`,
    poster: `${MEDIA_BASE}/alerta-escaneo-poster.jpg`,
  },
] as const;

function DemoVideoCard({
  step,
  title,
  text,
  src,
  poster,
}: (typeof VIDEOS)[number]) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-violet-100/90 bg-white/90 shadow-md shadow-violet-500/8">
      <div className="bg-neutral-950/95 p-3 sm:p-4">
        <div className="overflow-hidden rounded-xl border border-white/10 shadow-inner">
          <video
            controls
            playsInline
            preload="metadata"
            poster={poster}
            className="aspect-[9/19] w-full max-h-[min(70vh,520px)] bg-black object-contain"
            aria-label={title}
          >
            <source src={src} type="video/mp4" />
          </video>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <span className="text-3xl font-black tabular-nums leading-none text-violet-600">
          {step}
        </span>
        <h3 className="mt-3 text-lg font-bold leading-snug text-neutral-900">
          {title}
        </h3>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-neutral-600">
          {text}
        </p>
      </div>
    </article>
  );
}

export function HowItWorksSection() {
  return (
    <section
      id="como-funciona"
      className="scroll-mt-32 px-4 pb-16 pt-8 sm:px-6 sm:pb-20 sm:pt-10 lg:px-8 lg:pb-24 lg:pt-12"
    >
      <div className="mx-auto max-w-[88rem]">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-black leading-[1.08] tracking-tight text-neutral-900 sm:text-4xl lg:text-[2.75rem]">
            Cómo{" "}
            <span className="bg-gradient-to-r from-violet-600 via-indigo-600 to-violet-700 bg-clip-text text-transparent">
              funciona
            </span>
          </h2>
          <p className="mt-3 text-lg font-medium leading-snug text-neutral-600 sm:text-xl">
            Así se ve cuando alguien{" "}
            <span className="bg-gradient-to-r from-violet-600 via-indigo-600 to-violet-700 bg-clip-text font-semibold text-transparent">
              escanea tu QR
            </span>
            : tres recorridos reales con el collar de tu mascota.
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:mt-12 sm:grid-cols-2 sm:gap-8 lg:grid-cols-3">
          {VIDEOS.map((video) => (
            <DemoVideoCard key={video.step} {...video} />
          ))}
        </div>
      </div>
    </section>
  );
}