/** Estilos compartidos de la home. */
export const wrap = "mx-auto w-full max-w-[1240px] px-5";

const boton =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full border-2 px-6 py-3.5 text-[17px] font-medium leading-none transition-transform hover:-translate-y-0.5";

/** Primario violeta, secundario de contorno y amarillo sobre fondo violeta. */
export const botonPrimario = `${boton} border-violeta bg-violeta text-crema`;
export const botonContorno = `${boton} border-current`;
export const botonAmarillo = `${boton} border-amarillo bg-amarillo text-petroleo`;

export const eyebrow = "text-sm font-medium uppercase tracking-[0.14em]";
export const h2 = "titulo-marca mt-3.5 text-[clamp(42px,5vw,68px)]";
export const lead = "max-w-[34em] text-[clamp(18px,1.6vw,21px)] font-light leading-normal";
export const section = "scroll-mt-16 py-[76px] lg:scroll-mt-[76px] lg:py-[110px]";
