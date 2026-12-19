/** Aviso discreto en la activación: el Plan Pro es por un año y qué pasa después. */
export function ProPlanIncludedNote({ className = "" }: { className?: string }) {
  return (
    <details className={`group text-sm leading-snug ${className}`}>
      <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
        <span aria-hidden>🎁 </span>
        <strong className="font-semibold">Un año de Plan Pro incluido.</strong>{" "}
        <span className="font-semibold text-violeta underline underline-offset-2">
          Ver qué pasa después
        </span>
      </summary>
      <div className="mt-2 rounded-xl bg-celeste/60 p-3 text-[13px] font-light leading-relaxed">
        <p className="font-semibold">Plan Pro, 12 meses incluido</p>
        <p className="mt-1">
          Suma hasta 4 tutores y, en mascotas, la libreta sanitaria.
        </p>
        <p className="mt-1">
          Después, el perfil de emergencia sigue gratis con hasta 2 tutores y, en mascotas, la
          libreta queda en pausa. Tus datos se conservan. Te avisamos antes del vencimiento.
        </p>
      </div>
    </details>
  );
}
