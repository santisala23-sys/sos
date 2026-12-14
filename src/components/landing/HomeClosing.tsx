import Link from "next/link";
import { SosmeLogo } from "@/components/landing/SosmeLogo";
import { botonAmarillo, botonContorno, eyebrow, h2, lead, section, wrap } from "@/components/landing/ui";
import { getContactMailtoUrl, getInstagramUrl, getTikTokUrl } from "@/lib/utils/brand";
import { cn } from "@/lib/utils/cn";
import { buildWhatsAppUrl } from "@/lib/utils/contact";

const PREGUNTAS = [
  ["¿Quien lo escanea tiene que bajarse una app?", "No. Lo abre con la cámara del celular y ve el perfil en el navegador. No se registra ni instala nada."],
  ["¿Tiene GPS?", "No. SOSme no rastrea. Cuando alguien escanea el QR y comparte su ubicación, te llega una alerta con la ubicación exacta."],
  ["¿Qué datos se ven?", "Los que vos elijas cargar: nombre, foto, contactos, salud e instrucciones. Al llamar o escribir por WhatsApp, quien escanea ve el número."],
  ["¿Cuánto cuesta renovar el Plan Pro?", "El primer año viene incluido. Para renovar, cuesta lo mismo que el producto que compraste."],
  ["¿Y si no renuevo el Plan Pro?", "El perfil de emergencia sigue funcionando igual. En personas, con hasta 2 tutores. En mascotas, también con hasta 2 tutores, pero sin la libreta sanitaria."],
];

export function Faq() {
  return (
    <section id="preguntas" className={cn(section, "!pt-0")}>
      <div className={cn(wrap, "grid gap-10 lg:grid-cols-[.8fr_1.2fr] lg:gap-[60px]")}>
        <div>
          <p className={eyebrow}>Preguntas</p>
          <h2 className={h2}>Lo que más <span className="subrayado-marca">nos preguntan</span></h2>
        </div>
        <div>
          {PREGUNTAS.map(([question, answer], i) => (
            <details key={question} open={i === 0} className="group border-t border-petroleo/20 py-[22px] last:border-b">
              <summary className="flex cursor-pointer list-none justify-between gap-5 text-xl font-medium leading-tight [&::-webkit-details-marker]:hidden">
                {question}
                <span className="font-normal text-violeta group-open:hidden" aria-hidden>+</span>
                <span className="hidden font-normal text-violeta group-open:inline" aria-hidden>–</span>
              </summary>
              <p className="mt-3 max-w-[40em] font-light">{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Closing({
  start = "Una forma simple de",
  highlight = "volver a encontrarse",
  text = "Elegí tu QR, lo activás con la cámara y queda listo.",
}: { start?: string; highlight?: string; text?: string }) {
  return (
    <section className="bg-violeta py-[100px] text-center text-crema">
      <div className={wrap}>
        <h2 className={cn(h2, "!mt-0")}>
          {start} <span className="subrayado-marca !decoration-amarillo">{highlight}</span>
        </h2>
        <p className={cn(lead, "mx-auto mb-8 mt-5 text-celeste")}>{text}</p>
        <div className="flex flex-wrap justify-center gap-3">
          <a href="#catalogo" className={botonAmarillo}>Elegí tu QR →</a>
          <Link href="/activar" className={botonContorno}>Activar mi QR</Link>
        </div>
      </div>
    </section>
  );
}

function Column({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <h2 className="mb-4 text-[13px] font-medium uppercase tracking-[0.14em] text-menta">{title}</h2>
      <ul className="grid gap-1 font-light">
        {links.map(([label, href]) => (
          <li key={label}>
            <Link
              href={href}
              className="inline-block py-1 hover:underline"
              {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function HomeFooter({ base = "" }: { base?: string }) {
  return (
    <footer className="bg-petroleo pb-10 pt-16 text-[15px] text-crema">
      <div className={cn(wrap, "grid grid-cols-2 gap-10 lg:grid-cols-[1.4fr_repeat(3,1fr)]")}>
        <div className="col-span-2 lg:col-span-1">
          <SosmeLogo className="h-11 w-auto" />
          <p className="mt-[18px] max-w-[22em] font-light">QR de emergencia para personas y mascotas. Hecho en Argentina.</p>
        </div>
        <Column title="SOSme" links={[["Cómo funciona", `${base}#como-funciona`], ["Tienda", `${base}#catalogo`], ["Activar mi QR", "/activar"], ["Ayuda", "/ayuda"]]} />
        <Column title="Legal" links={[["Términos", "/terminos"], ["Privacidad", "/privacidad"], ["Cookies", "/cookies"], ["Aviso de emergencia", "/aviso-emergencia"]]} />
        <Column title="Contacto" links={[["WhatsApp", buildWhatsAppUrl("Hola SOSme")], ["Instagram", getInstagramUrl()], ["TikTok", getTikTokUrl()], ["Mail", getContactMailtoUrl()]]} />
        <div className="col-span-2 flex flex-wrap items-end justify-between gap-6 lg:col-span-4">
          <Link href="/arrepentimiento" className="inline-flex rounded-full border-2 border-crema px-5 py-2.5 font-medium">
            Botón de arrepentimiento
          </Link>
          {/* Data Fiscal (F960/D): enlace e imagen que entrega ARCA. */}
          <a href="http://qr.afip.gob.ar/?qr=rjtLYuO3mfaglv7GMT0rGw,," target="_blank" rel="noopener noreferrer">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="https://www.afip.gob.ar/images/f960/DATAWEB.jpg" alt="Data Fiscal" width={60} height={82} loading="lazy" />
          </a>
        </div>
        <div className="col-span-2 flex justify-between border-t border-crema/15 pt-[22px] text-[13px] opacity-70 lg:col-span-4">
          <span>© {new Date().getFullYear()} SOSme</span>
          <span>sosme.com.ar</span>
        </div>
      </div>
    </footer>
  );
}

/** En celular la acción principal queda siempre a mano. */
