import { FREE_SHIPPING_LABEL } from "@/lib/store/shipping";

export type HelpFaqItem = {
  id: string;
  question: string;
  answer: string;
};

export type HelpManualSubsection = {
  id: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
};

export type HelpManualChapter = {
  id: string;
  title: string;
  summary: string;
  subsections: HelpManualSubsection[];
};

export const HELP_FAQ: HelpFaqItem[] = [
  {
    id: "faq-qr-emergencia-vs-vet",
    question: "¿El QR del veterinario es el mismo que el de emergencias?",
    answer:
      "No. Son cosas completamente distintas. El QR de emergencia es el que imprimís o pegás en la chapita: cualquiera puede escanearlo para avisarte en una urgencia. El QR para veterinario lo generás desde la libreta sanitaria cuando vas al vet: dura 24 horas y solo permite cargar una visita. No sirve para emergencias ni para entrar a tu panel.",
  },
  {
    id: "faq-libreta-acceso",
    question: "¿Cómo entro a la libreta sanitaria de mi mascota?",
    answer:
      "Ingresá a sosme.com.ar con tu cuenta → Panel → sección Mascotas → elegí la mascota → Abrir libreta sanitaria. La libreta no se abre escaneando el QR físico de la chapita.",
  },
  {
    id: "faq-sin-app",
    question: "¿Necesito instalar una app?",
    answer:
      "No. SOSme funciona en el navegador del celular o la computadora. Vos gestionás todo desde el panel web. Quien escanea tu QR también lo hace desde el navegador, sin registrarse.",
  },
  {
    id: "faq-primera-vez",
    question: "¿Qué hago la primera vez que inicio sesión?",
    answer:
      "Creá tu cuenta o iniciá sesión en sosme.com.ar. Después, con la cámara del celular, escaneá el QR del producto que compraste. Completá contactos e instrucciones — o vinculá un perfil que ya tengas. Cada producto SOSme tiene su propio QR; no se crea uno paralelo.",
  },
  {
    id: "faq-alertas",
    question: "¿Cuándo recibo una alerta?",
    answer:
      "Apenas alguien escanea tu QR, aunque no comparta su ubicación. Para no llenarte de notificaciones, de cada perfil te avisamos como máximo un escaneo cada 5 minutos; todos quedan igual registrados en Actividad. También recibís aviso cuando comparten la ubicación exacta del celular, presionan SOS, escriben en el chat o un veterinario carga una visita: esos avisos no tienen esa espera. Activá las notificaciones push desde el panel.",
  },
  {
    id: "faq-perfiles-tipos",
    question: "¿Qué diferencia hay entre Personas y Mascotas?",
    answer:
      "Son dos secciones del mismo panel. Personas muestra en emergencia datos de salud en texto (tipo de sangre, alergias, condiciones/medicación, obra social) y SOS. Mascotas tiene un QR de emergencia con contacto del dueño y, aparte, la libreta sanitaria privada.",
  },
  {
    id: "faq-persona-sin-pdf",
    question: "¿Puedo subir un PDF clínico en un perfil QR?",
    answer:
      "No. El QR de emergencia no incluye PDF. En Personas los datos de salud van solo en texto. En Mascotas el historial clínico se gestiona en la libreta sanitaria (privada), no en el perfil público.",
  },
  {
    id: "faq-obra-social",
    question: "¿Dónde cargo la obra social o prepaga?",
    answer:
      "En un perfil de Persona: Panel → tarjeta del perfil → Editar perfil de emergencia → sección Datos de salud → campo «Obra social / prepaga y N° de socio». Quien escanee el QR lo verá en la página de emergencia.",
  },
  {
    id: "faq-google-contrasena",
    question: "Entré con Google, ¿puedo agregar contraseña después?",
    answer:
      "Sí. Andá a Panel → Perfil → Seguridad y acceso → Crear contraseña. Tu cuenta sigue funcionando con Google y además podés iniciar sesión con tu correo y la contraseña que elijas. No tenés que elegir uno u otro: podés usar los dos.",
  },
  {
    id: "faq-activar-producto",
    question: "Compré una chapita o collar, ¿cómo la activo?",
    answer:
      "Escaneá el QR del collar, chapita o sticker con la cámara de tu celular (no hace falta una app). Entrá al enlace, iniciá sesión si te lo pide y completá el perfil — o vinculalo a uno que ya tengas. El mismo QR del producto queda activo, sin costo de mantenimiento.",
  },
  {
    id: "faq-qr-descargar",
    question: "¿Cómo descargo o imprimo mi QR?",
    answer:
      "Panel → tarjeta del perfil → Editar perfil de emergencia → Ver y descargar QR. Ahí podés descargar PNG o PDF. Ese QR apunta siempre al perfil público de emergencia.",
  },
  {
    id: "faq-perfil-inactivo",
    question: "¿Qué pasa si desactivo un perfil?",
    answer:
      "El perfil queda marcado como Inactivo. Quien escanee el QR verá que el perfil no está disponible. Podés reactivarlo editando el perfil y volviendo a activarlo.",
  },
  {
    id: "faq-vet-expira",
    question: "¿Cuánto dura el enlace para el veterinario?",
    answer:
      "24 horas desde que lo generás. Después expira y el vet ya no puede cargar visitas con ese enlace. Podés generar uno nuevo cuando lo necesites desde la libreta.",
  },
  {
    id: "faq-mas-perfiles",
    question: "¿Puedo tener más de un perfil?",
    answer:
      "Sí, según tu plan. Si llegaste al límite, el panel te avisa y podés contactarnos para ampliar la cuenta desde la página de contacto.",
  },
  {
    id: "faq-cambiar-nombre-tipo",
    question: "¿Puedo cambiar el nombre o el tipo de un QR después de crearlo?",
    answer:
      "No desde el panel: podés editar contactos, instrucciones y el resto de la información, pero no el nombre ni el tipo (Persona o Mascota). Si te equivocaste al crearlos, escribinos por los canales de contacto indicando la razón del cambio y a qué valor querés pasar el nombre o el tipo.",
  },
  {
    id: "faq-co-tutoria",
    question: "¿Qué es la co-tutoría?",
    answer:
      "Es compartir un perfil QR con otra cuenta SOSme (hasta 4 por perfil). La otra persona puede recibir alertas cuando escanean el QR, comparten la ubicación exacta, hay un SOS o un mensaje, ver o editar el perfil y, en mascotas, consultar la libreta sanitaria, según los permisos que vos elijas. Los perfiles compartidos aparecen en su panel en «Compartidos conmigo».",
  },
  {
    id: "faq-co-tutoria-invitar",
    question: "¿Cómo invito a un co-tutor?",
    answer:
      "Panel → tarjeta del perfil → Editar perfil de emergencia → Compartir y gestionar accesos. Elegí permisos y duración del acceso. Podés invitar por email (si ya tiene cuenta SOSme) o generar un link para mandar por WhatsApp: la persona abre el link, crea cuenta o inicia sesión y acepta. Los links de WhatsApp vencen a los 7 días si no los usan.",
  },
  {
    id: "faq-plan-pro",
    question: "¿Qué es el Plan Pro y qué pasa si no lo renuevo?",
    answer:
      "Al activar un producto SOSme incluís 12 meses de Plan Pro sin cargo: hasta 4 co-tutores y, en mascotas, la libreta sanitaria. Para renovar cuesta lo mismo que el producto que compraste. Si no lo renovás, el perfil de emergencia sigue funcionando (QR, alertas, ubicación y chat) con hasta 2 co-tutores; en mascotas la libreta sanitaria queda en pausa y los datos se conservan.",
  },
  {
    id: "faq-comprar",
    question: "¿Cómo compro un producto y cómo lo pago?",
    answer: `En la Tienda agregás los productos al carrito y completás tus datos; no hace falta crear una cuenta. Podés pagar por transferencia o, si está disponible en ese momento, con Mercado Pago. Elegís envío o retiro (en CABA o Valentín Alsina). ${FREE_SHIPPING_LABEL}; en los demás envíos cotizamos el costo y te avisamos el total antes de que pagues.`,
  },
  {
    id: "faq-pedido-seguimiento",
    question: "¿Cómo sigo mi pedido?",
    answer:
      "Con el enlace de tu pedido, que ves al terminar la compra. Guardalo: ahí aparece el estado, el detalle y lo que falte pagar. Si tenés una duda, desde esa misma pantalla podés escribirnos por WhatsApp.",
  },
  {
    id: "faq-arrepentimiento",
    question: "¿Puedo arrepentirme de una compra?",
    answer:
      "Sí. Tenés 10 días corridos desde la compra o desde que recibís el producto, sin dar motivos. Usá el Botón de arrepentimiento, al pie de la página de inicio.",
  },
  {
    id: "faq-veterinaria",
    question: "¿Puedo asociar mi mascota a una veterinaria?",
    answer:
      "Sí, es opcional. Al activar o editar el perfil de la mascota, si hay veterinarias disponibles vas a ver el campo Veterinaria para elegir la tuya.",
  },
  {
    id: "faq-ubicacion",
    question: "¿Siempre llega la ubicación exacta?",
    answer:
      "No. Cuando escanean tu QR te avisamos, pero la ubicación solo llega si quien escanea la comparte. Mientras tanto el panel muestra «Sin ubicación compartida», porque estimarla por internet puede errar por muchos kilómetros. Si comparte, recibís otro aviso, y te indicamos si el teléfono la dio poco precisa.",
  },
  {
    id: "faq-plan-base-siempre",
    question: "Si no renuevo el Pro, ¿deja de funcionar mi QR?",
    answer:
      "No. El Plan Base (emergencia) sigue funcionando siempre: el perfil público, las alertas de escaneo, la ubicación y el chat. Solo dejan de estar disponibles las funciones exclusivas del Plan Pro, como invitar co-tutores o usar la libreta sanitaria, hasta que renueves si lo deseás.",
  },
];

export const HELP_MANUAL: HelpManualChapter[] = [
  {
    id: "introduccion",
    title: "1. Introducción",
    summary: "Qué es SOSme para vos como tutor y qué vas a encontrar en el panel.",
    subsections: [
      {
        id: "intro-que-es",
        title: "Qué es SOSme",
        paragraphs: [
          "SOSme vincula un código QR a un perfil de emergencia. Cuando alguien lo escanea, ve cómo contactarte. Te llega una notificación y el escaneo queda en tu panel; si además comparte la ubicación exacta, te avisamos de nuevo.",
          "Como tutor tenés un panel privado en sosme.com.ar donde configurás perfiles, descargás QRs, revisás alertas y —si tenés mascotas— gestionás la libreta sanitaria.",
        ],
      },
      {
        id: "intro-tres-qr",
        title: "Los tres QRs que debés conocer",
        paragraphs: [
          "Confundir estos accesos es el error más común. Cada uno tiene un propósito distinto:",
        ],
        bullets: [
          "QR de emergencia (permanente): va en la chapita/collar/sticker. Lo escanea cualquier persona en una urgencia.",
          "QR de activación de producto (una sola vez): viene en el producto físico que compraste. Solo sirve para vincular ese QR a tu cuenta al activarlo.",
          "QR/enlace para veterinario (temporal, 24 h): se genera desde la libreta sanitaria. Solo el profesional lo usa para cargar una visita.",
        ],
      },
    ],
  },
  {
    id: "acceso-panel",
    title: "2. Cómo entrar al panel",
    summary: "Pasos para iniciar sesión y llegar a tu panel de tutor.",
    subsections: [
      {
        id: "acceso-login",
        title: "Iniciar sesión",
        paragraphs: [
          "Entrá a sosme.com.ar y tocá Mi panel, arriba (en el celular está dentro del menú). Ahí iniciás sesión o creás tu cuenta si todavía no tenés usuario.",
          "Una vez dentro, el menú te lleva a Panel. Esa es tu pantalla principal de tutor.",
        ],
      },
      {
        id: "acceso-primera-vez",
        title: "Primera vez: activar tu producto",
        paragraphs: [
          "Si acabás de registrarte y compraste un producto SOSme, no busques una cámara dentro del panel.",
        ],
        bullets: [
          "Abrí la cámara del celular y apuntá al QR impreso en el colgante, chapita o sticker.",
          "Entrá al enlace. Si ya tenés cuenta, iniciá sesión. Si ya cargaste un perfil (por ejemplo tu mascota), vas a poder vincularlo a este producto.",
          "Si es un perfil nuevo, completá el formulario (nombre, contactos, instrucciones y, en Personas, datos de salud si querés).",
          "Al guardar, el mismo QR del producto queda vinculado a tu cuenta. No se crea un código paralelo.",
        ],
      },
      {
        id: "acceso-navegacion",
        title: "Menú superior del panel",
        paragraphs: [
          "En computadora y celular vas a ver estas opciones principales:",
        ],
        bullets: [
          "Panel: pantalla principal con tus perfiles agrupados por tipo.",
          "Actividad: historial de escaneos, alertas SOS y chat con quien escaneó.",
          "Perfil: datos de tu cuenta, plan, exportar información y solicitar baja.",
          "Ayuda: este centro de preguntas frecuentes y manual.",
        ],
      },
    ],
  },
  {
    id: "estructura-panel",
    title: "3. Estructura del panel principal",
    summary: "Qué significa cada bloque de la pantalla /dashboard.",
    subsections: [
      {
        id: "panel-perfiles",
        title: "Tus perfiles",
        paragraphs: [
          "Lo primero que ves son tus perfiles. Con el botón + te explicamos cómo activar un producto con la cámara del celular.",
        ],
      },
      {
        id: "panel-notificaciones",
        title: "Alertas y notificaciones push",
        paragraphs: [
          "Si hay alertas sin leer, arriba de todo aparece un aviso que te lleva a Actividad. Si no hay, no aparece nada.",
          "Debajo de tus perfiles podés activar las notificaciones push del navegador. Recomendamos hacerlo para enterarte al instante cuando escanean un QR, comparten la ubicación exacta, hay un SOS o cargan una visita veterinaria.",
          "En iPhone, puede que necesites agregar SOSme a la pantalla de inicio para que las push funcionen bien.",
        ],
      },
      {
        id: "panel-tarjetas",
        title: "Las tarjetas",
        paragraphs: [
          "Personas, mascotas y objetos aparecen en una sola lista; cada tipo tiene su color.",
        ],
        bullets: [
          "Cada tarjeta muestra la foto, el nombre y el botón Editar perfil de emergencia.",
          "Las mascotas suman Abrir libreta sanitaria, y los objetos, Guardar ubicación.",
          "Los perfiles que otra cuenta te compartió aparecen en Compartidos conmigo.",
        ],
      },
    ],
  },
  {
    id: "qr-emergencia",
    title: "4. QR de emergencia",
    summary: "Cómo funciona el QR permanente que va en la chapita o sticker.",
    subsections: [
      {
        id: "qr-que-es",
        title: "Qué es y qué NO es",
        paragraphs: [
          "El QR de emergencia es único por perfil y apunta a una página pública (por ejemplo sosme.com.ar/p/tu-perfil).",
          "No abre la libreta sanitaria. No entra al panel del tutor. No es el QR temporal del veterinario.",
        ],
      },
      {
        id: "qr-crear",
        title: "Activar un producto y vincular el QR",
        paragraphs: [
          "Escaneá el QR del producto con la cámara de tu celular (Cámara en iPhone, cámara o Google Lens en Android).",
          "Si ya tenés un perfil del mismo tipo, podés vincularle este producto aunque tenga otros: todos los QR abren el mismo perfil. Si no, completá el formulario con foto, contactos e instrucciones.",
          "En Personas sumá datos de salud en texto; en Mascotas el historial clínico se carga después en la libreta sanitaria.",
          "Al guardar, el QR físico queda activo. Entrando a Editar perfil de emergencia podés ver el código y descargar una copia digital si la necesitás.",
        ],
      },
      {
        id: "qr-publico",
        title: "Qué ve quien escanea",
        paragraphs: [
          "La persona que escanea ve una página de ayuda con:",
        ],
        bullets: [
          "Foto y nombre del beneficiario (persona o mascota).",
          "Botones para llamar o escribir por WhatsApp a los contactos de emergencia (el número no se muestra en texto plano).",
          "En Personas: tipo de sangre, alergias, condiciones/medicación y obra social, si los cargaste.",
          "En Mascotas: contacto del dueño e instrucciones. No la libreta ni el historial del veterinario.",
          "Al abrir la página, el tutor recibe una notificación (como máximo una cada 5 minutos por perfil). Si comparte la ubicación exacta, recibe otra. Si falla, o el teléfono la da poco precisa, se le avisa en esa pantalla. Si no la comparte, el panel muestra «Sin ubicación compartida».",
          "Botón SOS / Necesito ayuda en perfiles de persona.",
          "Chat en vivo para coordinar con la familia.",
        ],
      },
      {
        id: "qr-preview",
        title: "Vista previa vs perfil público real",
        paragraphs: [
          "Ver perfil público (dentro de Editar perfil de emergencia) abre la misma vista que vería un escaneo, pero en modo vista previa: no registra escaneo ni dispara alerta.",
          "Sirve para revisar cómo quedó antes de imprimir el QR.",
        ],
      },
      {
        id: "qr-editar-nombre-tipo",
        title: "Editar un perfil: qué sí y qué no",
        paragraphs: [
          "Desde Editar perfil de emergencia podés actualizar contactos, instrucciones, foto, datos de salud (en Personas) y activar o desactivar el perfil.",
          "El nombre del beneficiario y el tipo de QR (Persona o Mascota) quedan fijos después de crearlo. No se pueden cambiar desde el panel.",
          "Si te equivocaste al cargar el nombre o el tipo, escribinos por los canales de contacto con el requerimiento: indicá la razón del cambio y a qué valor querés pasarlo (nombre nuevo y/o tipo correcto).",
        ],
      },
    ],
  },
  {
    id: "personas",
    title: "5. Perfiles de Personas",
    summary: "Configuración y elementos de un perfil de emergencia para personas.",
    subsections: [
      {
        id: "personas-tarjeta",
        title: "Tarjeta en el panel",
        paragraphs: [
          "Cada persona aparece como una tarjeta con su foto, su nombre y un botón:",
        ],
        bullets: [
          "Editar perfil de emergencia: datos, foto y contactos (no el nombre ni el tipo). Ahí mismo están Ver y descargar QR, Ver perfil público, Compartir y gestionar accesos, y Eliminar.",
        ],
      },
      {
        id: "personas-formulario",
        title: "Campos del formulario",
        paragraphs: [
          "Al crear un perfil de persona cargás tipo, nombre y el resto de los datos. Al editar, el nombre y el tipo ya no se pueden cambiar; sí el resto:",
        ],
        bullets: [
          "Foto de perfil.",
          "Nombre de la persona beneficiaria (solo al crear; después pedilo por contacto si hace falta corregirlo).",
          "Contacto principal y secundario (nombre + teléfono).",
          "Instrucciones de manejo / comportamiento.",
          "Datos de salud en texto: tipo de sangre, alergias, condiciones médicas crónicas / medicación, y obra social / prepaga con N° de socio.",
          "Interruptor Perfil activo: si está apagado, el QR público no funciona.",
        ],
      },
      {
        id: "personas-sin-pdf",
        title: "Sin PDF adjunto en el QR de emergencia",
        paragraphs: [
          "Ni en Personas ni en Mascotas se adjunta un historial en PDF al perfil público. En una emergencia importa leer rápido lo esencial en pantalla.",
          "Para mascotas, el historial clínico (vacunas, visitas e indicaciones) vive en la libreta sanitaria del panel, no en el QR de emergencia.",
        ],
      },
    ],
  },
  {
    id: "mascotas",
    title: "6. Perfiles de Mascotas",
    summary: "Doble función: QR de emergencia si se pierde + libreta sanitaria privada.",
    subsections: [
      {
        id: "mascotas-diferencia",
        title: "Emergencia vs libreta sanitaria",
        paragraphs: [
          "Cada mascota tiene dos mundos separados:",
          "1) QR de emergencia (público): si alguien encuentra a tu mascota, escanea y te contacta.",
          "2) Libreta sanitaria (privada): vacunas, desparasitaciones, visitas e indicaciones. Solo la ves vos logueado en el panel.",
        ],
      },
      {
        id: "mascotas-tarjeta",
        title: "Tarjeta en el panel",
        paragraphs: [
          "La tarjeta de mascota muestra su foto, su nombre y dos botones:",
        ],
        bullets: [
          "Editar perfil de emergencia: datos, foto y contactos (no el nombre ni el tipo). Ahí mismo están Ver y descargar QR, Ver perfil público, Compartir y gestionar accesos, y Eliminar.",
          "Abrir libreta sanitaria: entra al historial clínico completo.",
        ],
      },
      {
        id: "mascotas-publico",
        title: "Qué aparece (y qué no) en el QR público de la mascota",
        paragraphs: [
          "Quien escanea el QR de emergencia de la mascota ve cómo contactarte al dueño y las instrucciones que cargaste.",
          "No ve la libreta sanitaria completa (vacunas, visitas ni el historial del panel). Esa información solo está en tu cuenta, dentro de la libreta.",
        ],
      },
    ],
  },
  {
    id: "libreta",
    title: "7. Libreta sanitaria (pantalla por pantalla)",
    summary: "Guía detallada de /dashboard/perfiles/{id}/libreta.",
    subsections: [
      {
        id: "libreta-acceso",
        title: "Cómo llegar",
        paragraphs: [
          "Panel → Mascotas → tarjeta de la mascota → Abrir libreta sanitaria.",
          "También podés entrar desde el menú móvil (hamburguesa) → Mascotas → nombre → Libreta sanitaria.",
        ],
      },
      {
        id: "libreta-cabecera",
        title: "Cabecera y avisos",
        paragraphs: [
          "Arriba ves la foto y el nombre de la mascota, con raza, edad y último peso si los cargaste. Panel te regresa al inicio y Editar datos abre el formulario del perfil (foto, raza, fecha de nacimiento y contactos).",
          "Debajo aparece lo urgente: en rojo lo vencido y en amarillo lo que vence en los próximos 30 días. Con Marcar como aplicada anotás la fecha y la próxima dosis. Si no hay nada pendiente, te avisa que está al día.",
        ],
      },
      {
        id: "libreta-registrar",
        title: "Botón «Registrar»",
        paragraphs: [
          "Desde un solo botón cargás una vacuna, una desparasitación, un control o cita, una visita al veterinario o el peso. En el celular queda fijo abajo de la pantalla.",
          "Solo el dueño del perfil puede cargar datos en la libreta.",
        ],
      },
      {
        id: "libreta-qr-vet",
        title: "Botón «QR veterinario»",
        paragraphs: [
          "Genera un enlace y QR temporal válido por 24 horas.",
          "Compartilo con el veterinario (WhatsApp, mostrar en pantalla, etc.). El profesional abre el enlace sin necesidad de cuenta SOSme.",
          "Este QR no es el de emergencia. No va en la chapita. Expira solo.",
        ],
      },
      {
        id: "libreta-proximas",
        title: "Pestaña Calendario",
        paragraphs: [
          "Lista las vacunas, desparasitaciones y controles ordenados por próxima fecha. Podés filtrar por tipo.",
          "Tocando un registro ves el historial de todas las aplicaciones, y podés editarlo, quitar una aplicación cargada por error o eliminar el registro.",
        ],
      },
      {
        id: "libreta-visitas",
        title: "Pestaña Visitas",
        paragraphs: [
          "Todas las consultas registradas, de la más nueva a la más vieja.",
          "Cargar visita: podés anotar una visita manualmente (tipo, qué se hizo, indicaciones, archivos).",
          "Si el vet usó el enlace temporal, la visita aparece acá automáticamente y te llega una notificación.",
        ],
      },
      {
        id: "libreta-peso",
        title: "Pestaña Peso",
        paragraphs: [
          "Anotás el peso cuando quieras y ves el historial, con un gráfico a partir del segundo registro.",
        ],
      },
    ],
  },
  {
    id: "veterinario",
    title: "8. Vista del veterinario",
    summary: "Qué ve y qué puede hacer el profesional con el enlace temporal.",
    subsections: [
      {
        id: "vet-acceso",
        title: "Cómo accede el veterinario",
        paragraphs: [
          "Vos generás el QR/enlace desde la libreta. El vet lo abre en su celular o computadora.",
          "No necesita registrarse ni instalar nada. Si el enlace expiró, debe pedirte uno nuevo.",
        ],
      },
      {
        id: "vet-puede",
        title: "Qué puede hacer",
        paragraphs: [
          "El veterinario puede:",
        ],
        bullets: [
          "Ver arriba las alergias, las notas y lo vencido o por vencer.",
          "Recorrer las pestañas Calendario, Visitas y Peso.",
          "Tocar Registrar visita y cargar qué se hizo e indicaciones para el hogar.",
          "Marcar una o varias vacunas o desparasitaciones aplicadas y elegir la próxima fecha; el calendario se actualiza solo.",
          "Programar la próxima visita con su motivo y fecha; queda en el calendario y el tutor recibe un recordatorio.",
          "Sumar peso y adjuntar archivos (imagen o PDF).",
          "Su nombre y matrícula quedan recordados en su dispositivo para la próxima visita.",
        ],
      },
      {
        id: "vet-no-puede",
        title: "Qué NO puede hacer",
        paragraphs: [
          "El veterinario no puede editar tu cuenta, cambiar contactos de emergencia, ver otros perfiles ni acceder al panel del tutor.",
          "Tampoco puede usar ese enlace como QR de emergencia en la chapita.",
        ],
      },
    ],
  },
  {
    id: "actividad",
    title: "9. Actividad y alertas",
    summary: "Cómo revisar escaneos, responder y marcar eventos como leídos.",
    subsections: [
      {
        id: "actividad-lista",
        title: "Lista de actividad",
        paragraphs: [
          "Actividad muestra todos los eventos: escaneos normales, alertas SOS y mensajes.",
          "Los no leídos tienen indicador visual. Tocá uno para abrir el detalle.",
        ],
      },
      {
        id: "actividad-detalle",
        title: "Detalle de un evento",
        paragraphs: [
          "En el detalle podés:",
        ],
        bullets: [
          "Ver el mapa: la ubicación que compartieron, con su margen de error. Si no la compartieron, no hay mapa.",
          "Chatear en vivo con quien escaneó.",
          "Identificar si fue un SOS.",
          "Marcar como leído al revisarlo.",
        ],
      },
    ],
  },
  {
    id: "activar-producto",
    title: "10. Activar un producto físico",
    summary: "Vincular una chapita o collar comprado a tu cuenta.",
    subsections: [
      {
        id: "activar-pasos",
        title: "Pasos",
        paragraphs: [
          "Escaneá el QR del producto con la cámara del celular. No hace falta tipear ningún código.",
          "Entrá al enlace. Si ya tenés cuenta, iniciá sesión. Si ya cargaste el perfil, vinculalo; si no, completá el formulario.",
          "Si el producto es de mascota, el tipo viene bloqueado.",
          "Al terminar, volvés al panel con un mensaje de éxito y el QR del producto ya queda vinculado.",
        ],
      },
      {
        id: "activar-diferencia",
        title: "Activación vs QR de emergencia",
        paragraphs: [
          "El QR impreso en el producto nuevo sirve primero para activarlo (una vez). Después de activar, ese mismo QR pasa a ser tu QR de emergencia permanente.",
          "No confundir con el QR temporal del veterinario, que se genera aparte desde la libreta.",
        ],
      },
    ],
  },
  {
    id: "cuenta",
    title: "11. Mi cuenta y soporte",
    summary: "Perfil de usuario, límites del plan y dónde pedir ayuda.",
    subsections: [
      {
        id: "cuenta-perfil",
        title: "Sección Perfil",
        paragraphs: [
          "En /dashboard/perfil podés exportar todos tus datos en ZIP o solicitar la baja de la cuenta.",
          "También revisás la versión de términos que aceptaste.",
        ],
      },
      {
        id: "cuenta-limites",
        title: "Límite de perfiles",
        paragraphs: [
          "Si intentás crear más y llegaste al tope, aparece un aviso con enlace a contacto para ampliar.",
          "Con el Plan Base tenés las funciones esenciales de emergencia. El Plan Pro amplía capacidades (ver capítulo 13).",
        ],
      },
      {
        id: "cuenta-soporte",
        title: "¿Más dudas?",
        paragraphs: [
          "Si algo no quedó claro o necesitás ayuda con tu cuenta, usá «Reportar un problema» en el panel. Sin sesión iniciada, escribinos desde la página de contacto.",
          "Si necesitás cambiar el nombre o el tipo de un QR porque te equivocaste al crearlo, usá esos mismos canales e indicá la razón y a qué valor querés cambiarlo.",
        ],
      },
    ],
  },
  {
    id: "co-tutoria",
    title: "12. Co-tutoría",
    summary: "Compartí un perfil con familiares u otras cuentas SOSme.",
    subsections: [
      {
        id: "co-tutoria-que-es",
        title: "Qué es y para qué sirve",
        paragraphs: [
          "La co-tutoría permite que otra persona con cuenta SOSme te ayude a cuidar un perfil QR: recibir alertas, revisar actividad, editar datos o consultar la libreta sanitaria.",
          "Vos seguís siendo el dueño del perfil. Podés cambiar permisos o quitar el acceso cuando quieras.",
        ],
      },
      {
        id: "co-tutoria-como-invitar",
        title: "Cómo invitar a alguien",
        paragraphs: [
          "Entrá a Editar perfil de emergencia y tocá Compartir y gestionar accesos. Ahí configurás permisos, duración del acceso e invitás de dos formas:",
        ],
        bullets: [
          "Por email: si la persona ya tiene cuenta SOSme con ese correo, recibe un aviso y el perfil aparece en Compartidos conmigo.",
          "Por WhatsApp: generás un link, se lo mandás por mensaje y cuando lo abre crea cuenta o inicia sesión para aceptar.",
          "El link de WhatsApp vence a los 7 días si no lo usan. El acceso compartido puede ser permanente o hasta una fecha que vos elijas.",
        ],
      },
      {
        id: "co-tutoria-permisos",
        title: "Permisos que podés dar",
        paragraphs: [
          "Al invitar elegís qué puede hacer cada co-tutor:",
        ],
        bullets: [
          "Recibir alertas: push cuando escanean el QR, comparten la ubicación exacta, hay un SOS o un mensaje (viene activado por defecto).",
          "Ver perfil: acceder al detalle y actividad del perfil en el panel.",
          "Editar perfil: modificar contactos, instrucciones y foto.",
          "Ver libreta sanitaria: solo en perfiles de Mascota.",
        ],
      },
      {
        id: "co-tutoria-receptor",
        title: "Qué ve el co-tutor invitado",
        paragraphs: [
          "La persona invitada encuentra el perfil en Panel → Compartidos conmigo.",
          "Las acciones disponibles dependen de los permisos que le diste. No puede eliminar el perfil ni invitar a otros en tu lugar.",
          "Si el acceso vence o lo revocás, deja de ver el perfil al instante.",
        ],
      },
      {
        id: "co-tutoria-limites",
        title: "Límites",
        paragraphs: [
          "Podés compartir cada perfil con hasta 4 cuentas distintas.",
          "Los 4 lugares corresponden al Plan Pro. Si no lo renovás, siguen activos hasta 2 co-tutores (los que sumaste primero); el resto queda en pausa y vuelve al renovar.",
        ],
      },
    ],
  },
  {
    id: "planes",
    title: "13. Plan Base y Plan Pro",
    summary: "Qué incluye cada plan y qué pasa cuando termina el Pro bonificado.",
    subsections: [
      {
        id: "planes-resumen",
        title: "Dos niveles de servicio",
        paragraphs: [
          "SOSme combina un Plan Base (emergencia) con un Plan Pro opcional (funciones ampliadas).",
        ],
        bullets: [
          "Plan Base: perfil QR de emergencia, alertas de escaneo, ubicación, chat, contactos, instrucciones y hasta 2 co-tutores. Sigue activo siempre, sin costo de mantenimiento.",
          "Plan Pro: incluye las funciones del Base más hasta 4 co-tutores y libreta sanitaria (mascotas).",
        ],
      },
      {
        id: "planes-seis-meses",
        title: "Pro incluido al activar",
        paragraphs: [
          "Al activar un producto físico SOSme recibís Plan Pro sin cargo por el plazo que figura en ese producto.",
          "Son 12 meses. En mascotas incluye libreta sanitaria y hasta 4 co-tutores. En personas, hasta 4 co-tutores.",
          "El contador empieza cuando activás el producto en tu cuenta. Para renovar, el Plan Pro cuesta lo mismo que el producto que compraste.",
        ],
      },
      {
        id: "planes-despues-pro",
        title: "Cuando termina el Pro bonificado",
        paragraphs: [
          "Cuando termina el período bonificado de Pro, tu cuenta pasa automáticamente al Plan Base.",
          "Lo esencial de emergencia no se interrumpe: el QR sigue funcionando, recibís alertas y podés usar el chat.",
          "En el panel vas a ver un aviso 30 días antes. La renovación es opcional y se pide por WhatsApp.",
        ],
      },
      {
        id: "planes-sin-renovar",
        title: "Si elegís no renovar el Pro",
        paragraphs: [
          "No perdés el acceso de emergencia ni tus datos cargados en el perfil QR.",
          "Quedan hasta 2 co-tutores y, en mascotas, la libreta sanitaria se pausa (incluidos los recordatorios y el acceso del veterinario). Los datos se conservan y vuelven al renovar.",
          "Podés volver a contratar Pro cuando quieras; el Base no tiene fecha de vencimiento.",
        ],
      },
    ],
  },
];
