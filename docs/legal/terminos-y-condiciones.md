# Términos y Condiciones de Uso — SOSme

**Versión:** 1.8  
**Fecha de vigencia:** 14 de diciembre de 2026  
**Última actualización:** 14 de diciembre de 2026

## Índice

1. [Identificación del prestador](#1-identificación-del-prestador)
2. [Aceptación de los Términos](#2-aceptación-de-los-términos)
3. [Descripción del servicio](#3-descripción-del-servicio)
4. [Naturaleza del servicio: no es emergencia oficial](#4-naturaleza-del-servicio-no-es-emergencia-oficial)
5. [Elegibilidad y cuentas de Tutor](#5-elegibilidad-y-cuentas-de-tutor)
6. [Co-tutoría y perfiles compartidos](#6-co-tutoría-y-perfiles-compartidos)
7. [Perfiles QR y exposición de datos](#7-perfiles-qr-y-exposición-de-datos)
8. [Datos de terceros, menores y legitimación](#8-datos-de-terceros-menores-y-legitimación)
9. [Datos sensibles de salud](#9-datos-sensibles-de-salud)
10. [Escaneo público, ubicación y chat](#10-escaneo-público-ubicación-y-chat)
11. [Notificaciones, push y webhooks](#11-notificaciones-push-y-webhooks)
12. [Planes Base, Plan Pro y suscripción](#12-planes-base-plan-pro-y-suscripción)
13. [Uso permitido y prohibido](#13-uso-permitido-y-prohibido)
14. [Propiedad intelectual](#14-propiedad-intelectual)
15. [Disponibilidad, limitaciones técnicas y responsabilidad](#15-disponibilidad-limitaciones-técnicas-y-responsabilidad)
16. [Suspensión y terminación](#16-suspensión-y-terminación)
17. [Modificaciones y cese del servicio](#17-modificaciones-y-cese-del-servicio)
18. [Ley aplicable y jurisdicción](#18-ley-aplicable-y-jurisdicción)
19. [Compras en la tienda online: pago, envío, cambios y devoluciones](#19-compras-en-la-tienda-online)
20. [Contacto](#20-contacto)

---

## 1. Identificación del prestador

El servicio **SOSme** (en adelante, el **Servicio**) es operado por **{{legal_name}}** (en adelante, el **Operador**), con domicilio en **{{address}}**, CUIT/CUIL **{{cuit}}**.

Contacto general y legal: **{{privacy_email}}**

Sitio web: {{website_url}}

## 2. Aceptación de los Términos

Al registrarte, iniciar sesión (incluido mediante Google OAuth), crear o gestionar perfiles QR, o utilizar cualquier funcionalidad del Servicio, declarás haber leído, comprendido y aceptado estos Términos y Condiciones de Uso (en adelante, los **Términos**), nuestra [Política de Privacidad](/privacidad) y, cuando corresponda, la [Política de Cookies](/cookies).

Si no estás de acuerdo con estos Términos, no debés usar el Servicio.

## 3. Descripción del servicio

SOSme es una aplicación web progresiva (PWA) que permite a personas responsables (**Tutores**) crear y administrar perfiles de emergencia y contacto asociados a códigos QR. Cada perfil tiene una URL pública (`/p/{slug}`) accesible al escanear el QR.

Tipos de perfil soportados:

- **Persona** (incluye datos médicos opcionales)
- **Mascota**
- **Objeto** (equipaje, pertenencias, etc.)

Funcionalidades principales:

- Registro e inicio de sesión con email y contraseña, u OAuth con Google (si está habilitado)
- Creación, edición y desactivación de perfiles QR
- Vista pública al escanear el QR, con contactos, instrucciones y datos médicos según configuración
- Registro de escaneos y alertas SOS
- Geolocalización opcional del escáner
- Chat bidireccional por evento de escaneo entre el escáner y el Tutor
- Notificaciones push (Web Push) al Tutor y, opcionalmente, al escáner
- Webhook configurable por el Operador para integraciones externas (n8n, Make, etc.)
- Panel de administración interno restringido a emails autorizados
- **Co-tutoría:** compartir perfiles QR con otras cuentas de Tutor, con permisos configurables
- **Plan Pro:** funciones ampliadas (co-tutoría, libreta sanitaria y otras según el producto), bonificado al activar productos físicos

## 4. Naturaleza del servicio: no es emergencia oficial

**SOSme NO es un servicio de emergencia oficial** ni reemplaza a los sistemas públicos de atención de emergencias.

El Servicio **no garantiza** la recepción, entrega o lectura oportuna de alertas, notificaciones push, mensajes de chat, webhooks ni datos de ubicación.

En situaciones de riesgo para la vida o la integridad física, **debés contactar de inmediato** a los servicios de emergencia competentes, por ejemplo:

- **911** (emergencias generales en Argentina)
- **107** (SAME / emergencias médicas, según jurisdicción)
- Bomberos, policía u otros servicios locales correspondientes

Consultá el [Descargo de Responsabilidad de Emergencia](/aviso-emergencia) para más detalle.

## 5. Elegibilidad y cuentas de Tutor

Para crear una cuenta de Tutor debés:

- Tener al menos **18 años** o la mayoría de edad legal en tu jurisdicción
- Proporcionar información veraz y actualizada
- Mantener la confidencialidad de tus credenciales
- Notificarnos de accesos no autorizados a tu cuenta

El Operador puede suspender o cancelar cuentas que incumplan estos Términos o que representen riesgo para terceros o para el Servicio.

**Eliminación de cuenta:** el usuario puede solicitar la eliminación definitiva de su cuenta y el borrado de sus datos en cualquier momento, utilizando la opción correspondiente dentro de su panel de control. El procedimiento y los plazos se detallan en la [Política de Retención y Eliminación de Datos](/retencion-datos). También podés escribir a **somososme@gmail.com** si necesitás asistencia.

## 6. Co-tutoría y perfiles compartidos

El Tutor titular de un perfil QR puede **compartirlo** con otras cuentas registradas en SOSme (**Co-tutores**), hasta el límite técnico vigente por perfil (actualmente cuatro cuentas).

### Invitación y aceptación

- La invitación puede realizarse por **correo electrónico** (cuando el destinatario ya tiene cuenta) o mediante un **enlace temporal** (por ejemplo, compartido por WhatsApp).
- El destinatario debe **crear una cuenta gratuita** o **iniciar sesión** y **aceptar** la invitación para acceder al perfil compartido.
- Los enlaces de invitación tienen **vencimiento** si no son utilizados dentro del plazo indicado en la interfaz.

### Permisos

El Tutor titular define, para cada Co-tutor, permisos como: recibir alertas, ver el perfil, editar datos, consultar libreta sanitaria (mascotas) o guardar ubicación (objetos). El titular puede **modificar o revocar** esos permisos en cualquier momento.

### Responsabilidades

- El **Tutor titular** sigue siendo responsable del perfil, de los datos cargados y de decidir con quién compartirlo.
- El **Co-tutor** solo puede actuar dentro de los permisos otorgados y debe usar el Servicio de buena fe.
- Compartir un perfil implica que el Co-tutor accederá a la información del beneficiario según los permisos concedidos; el titular declara contar con legitimación para compartir esos datos.

### Disponibilidad según plan

La co-tutoría es una funcionalidad del **Plan Pro** (ver sección 12). Si el Plan Pro no está activo, pueden aplicarse restricciones para invitar nuevos Co-tutores, sin perjuicio de los accesos ya otorgados según la configuración vigente al momento del cambio de plan.

## 7. Perfiles QR y exposición de datos

Al crear un perfil QR, entendés y aceptás que:

- La URL pública (`/p/{slug}`) es **accesible a cualquier persona** que escanee el QR o conozca el enlace
- Los datos configurados como visibles (nombre, instrucciones, alergias, notas médicas, tipo de sangre, obra social u otros campos públicos según el tipo de perfil) **serán expuestos** a quien acceda al perfil
- Los números de teléfono de contacto **no se muestran en texto plano** en el HTML público; se revelan bajo demanda en el servidor para acciones de llamada o WhatsApp
- El slug es semi-público: aunque no sea adivinable fácilmente, **no constituye autenticación** ni seguridad por oscuridad
- Podés desactivar un perfil (`is_active = false`) para impedir su visualización pública, pero los escaneos previos y logs asociados pueden conservarse según nuestra política de retención

Sos responsable de decidir qué datos incluir en cada perfil y de la colocación física del QR (collar, pulsera, equipaje, etc.).

## 8. Datos de terceros, menores y legitimación

Como Tutor, podés cargar datos de **beneficiarios terceros** (familiares, menores, mascotas u objetos de terceros).

Declarás y garantizás que:

- Tenés **legitimación** para cargar y tratar esos datos (titular, padre/madre/tutor legal, curador, dueño responsable, etc.)
- Informaste al titular o representante legal, cuando corresponda, sobre el uso del Servicio y la exposición vía QR
- No cargarás datos de personas sin base legal que lo autorice

Para perfiles de **menores de edad**, solo podés crearlos si sos su padre, madre o tutor legal, o tenés autorización expresa del responsable legal.

## 9. Datos sensibles de salud

Los perfiles de tipo persona pueden incluir **datos sensibles** según la Ley 25.326 de Protección de Datos Personales de Argentina: alergias, notas médicas / condiciones y medicación, tipo de sangre y obra social / prepaga. El QR de emergencia de mascota no incluye archivo clínico adjunto; el historial veterinario se gestiona en la libreta sanitaria privada del Tutor.

Al cargar estos datos, declarás contar con **consentimiento expreso** del titular o de quien tenga legitimación para otorgarlo, conforme al [Aviso de Datos Sensibles y Consentimiento](/aviso-datos-sensibles).

El Operador trata estos datos únicamente para las finalidades descritas en la Política de Privacidad y no los utiliza para fines publicitarios ni de perfilado comercial.

## 10. Escaneo público, ubicación y chat

Quien escanee un QR (**Escáner**) sin crear cuenta:

- Genera un registro de escaneo (`scan_log`) con User-Agent del navegador y envía una notificación push al Tutor (como máximo una cada 5 minutos por perfil)
- Puede quedar registrada una **zona aproximada** (ciudad o región) inferida de la conexión, si el servicio de hosting la informa. No es GPS, puede faltar y puede ser imprecisa. El Tutor la ve en el panel marcada como aproximada. Si no se informa, el registro queda sin mapa. Esa zona no es la ubicación del celular
- Puede compartir **ubicación GPS exacta** de forma opcional, solo si toca el botón y el dispositivo la autoriza. Ese envío le manda al Tutor otra notificación, con el mapa. Si el GPS falla, está apagado o lo rechaza, se le avisa que la ubicación exacta no se envió. El registro sigue en el panel, con la zona aproximada si hubo o sin mapa, y no se envía la notificación de ubicación
- Puede enviar alertas SOS, notas y mensajes en un chat vinculado al evento. Esos avisos sí se envían aunque no haya GPS
- Recibe un token de sesión de escaneo (48 h) almacenado en localStorage y cookie

El Escáner debe usar el Servicio de buena fe, sin acoso, spam ni suplantación. El Tutor puede ver los mensajes y datos compartidos en su panel.

Consultá el [Aviso para Escáneres Públicos](/aviso-escaneadores-publicos) (también visible en la vista de perfil).

## 11. Notificaciones, push y webhooks

### Web Push

El Tutor puede suscribirse a notificaciones push del navegador. El Escáner puede suscribirse opcionalmente para recibir respuestas del Tutor. Las push dependen del navegador, del sistema operativo y de la conectividad; **no garantizamos su entrega**.

### Webhook

Si el Operador configura `ALERT_WEBHOOK_URL`, ciertos eventos (escaneo, SOS, ubicación, mensajes) pueden enviarse a un servicio externo elegido por el Operador (n8n, Make, etc.). El Tutor que configure integraciones propias en el futuro será responsable de la legalidad del destino y del tratamiento posterior.

Los **Co-tutores** con permiso de alertas pueden recibir notificaciones push vinculadas al perfil compartido, en las mismas condiciones técnicas de entrega descritas arriba.

## 12. Planes Base, Plan Pro y suscripción

SOSme ofrece dos niveles de servicio digital:

### Plan Base (Inicial)

Incluye, como mínimo, las funciones esenciales de **emergencia y contacto** asociadas al perfil QR activado: vista pública del perfil, alertas de escaneo, chat por evento, geolocalización opcional del escáner y gestión básica del perfil en el panel del Tutor.

El **Plan Base no tiene costo de mantenimiento mensual** y **permanece disponible** mientras el Servicio esté operativo, aun cuando el Tutor no renueve funciones ampliadas. **El QR de emergencia y las funciones esenciales del Base no se suspenden** por el solo vencimiento del Plan Pro.

### Plan Pro

Incluye las funcionalidades del Plan Base más capacidades ampliadas, entre ellas —según el tipo de producto y la versión del Servicio— **co-tutoría**, **libreta sanitaria** (mascotas) y otras funciones indicadas en el sitio o en la activación del producto.

### Bonificación de doce (12) meses

La compra y activación de un **producto físico SOSme** (chapita, collar, sticker u otro identificado por el Operador) incluye **doce (12) meses de Plan Pro sin cargo adicional**, contados desde la activación del producto en la cuenta del Tutor, salvo que en la compra o promoción se indique otro plazo.

### Fin del período bonificado y renovación

Al finalizar el período bonificado de Plan Pro, la cuenta **continúa en Plan Base** de forma automática. Las funciones esenciales de emergencia siguen operativas.

La **renovación del Plan Pro** es **opcional**. El Operador podrá ofrecerla al Tutor mediante el panel, correo electrónico u otros medios razonables, con precio, plazo y condiciones informados **antes** de la contratación. Si el Tutor **no renueva**, pierde acceso a las funciones exclusivas del Plan Pro, **sin** que ello implique la desactivación del QR ni de las funciones del Plan Base.

### Producto físico vs servicio digital

El pago inicial por el producto físico corresponde a la adquisición del bien material (chapita, credencial, sticker, etc.). El acceso al Plan Base se bonifica sin costo de mantenimiento. El Plan Pro bonificado por doce meses es un beneficio digital adicional; su vencimiento no genera obligación de pago ni afecta el funcionamiento del Plan Base.

### Planes pagos adicionales

Planes distintos del Base y del Pro bonificado (por ejemplo, **Ampliado** u otros con cobro periódico) se regirán por las condiciones, precios y plazos informados al momento de la contratación. En caso de cese del Servicio, aplicará lo dispuesto en la sección 17 sobre reembolsos proporcionales de planes pagos activos.

## 13. Uso permitido y prohibido

### Uso permitido

- Crear perfiles para emergencia y contacto legítimos
- Responder a escaneos y coordinar asistencia
- Usar alertas SOS de forma responsable ante situaciones reales o potencialmente urgentes

### Uso prohibido

Queda expresamente prohibido:

- Cargar datos falsos, engañosos o de terceros sin legitimación
- Usar el chat o las alertas para acoso, amenazas, spam o bromas malintencionadas
- Intentar acceder a perfiles, PDFs clínicos o paneles admin sin autorización
- Realizar ingeniería inversa, scraping masivo, ataques de denegación de servicio o elusión de rate limits
- Usar el Servicio para fines ilícitos o contrarios al orden público
- Revender o sublicenciar el Servicio sin autorización escrita del Operador

El Operador puede investigar abusos mediante logs de seguridad (IP hasheada, auditoría de eventos) y tomar medidas correctivas.

## 14. Propiedad intelectual

El software, diseño, marca **SOSme**, textos del sitio y documentación son propiedad del Operador o de sus licenciantes. No adquirís derechos de propiedad sobre el Servicio por usarlo.

Conservás la titularidad de los datos que cargues. Nos otorgás una licencia limitada para alojar, procesar y mostrar esos datos según la funcionalidad del Servicio y la Política de Privacidad.

## 15. Disponibilidad, limitaciones técnicas y responsabilidad

El Servicio se ofrece **"tal cual"** y **"según disponibilidad"**, dentro de los límites de la legislación aplicable.

No garantizamos:

- Disponibilidad ininterrumpida (dependemos de Vercel, Neon y terceros)
- Exactitud del GPS (puede ser impreciso o no disponible)
- Entrega de push, webhooks, emails o SMS
- Que un tercero que escanee el QR actúe correctamente o contacte a emergencias

**Limitación de responsabilidad:** en la máxima medida permitida por la ley argentina, el Operador no será responsable por daños indirectos, incidentales, lucro cesante, pérdida de datos o daños derivados de: (a) fallas de red o de terceros; (b) uso indebido del Servicio; (c) falta de contacto con servicios de emergencia oficiales; (d) datos incorrectos cargados por el Tutor; (e) acceso no autorizado derivado de la exposición del QR.

Nada en estos Términos limita derechos irrenunciables del consumidor conforme a la Ley 24.240 de Defensa del Consumidor, cuando resulte aplicable.

## 16. Suspensión y terminación

Podemos suspender o terminar tu acceso si incumplís estos Términos, si hay riesgo de seguridad, o por requerimiento legal.

Podés dejar de usar el Servicio en cualquier momento. La eliminación de datos se rige por la [Política de Retención y Eliminación](/retencion-datos).

## 17. Modificaciones y cese del servicio

SOSme se reserva el derecho de modificar, actualizar, suspender o discontinuar la plataforma digital y sus funcionalidades (total o parcialmente) en cualquier momento, con el fin de mejorar el sistema o por motivos operativos.

También podemos actualizar estos Términos. Publicaremos la versión vigente con su fecha en el sitio. Los cambios materiales serán comunicados por medios razonables (aviso en el sitio, email al Tutor registrado). El uso continuado del Servicio después de la entrada en vigencia de cambios implica aceptación, salvo que la normativa exija consentimiento adicional.

### Cierre definitivo de la plataforma

En el caso excepcional de un cierre definitivo de la plataforma, SOSme se compromete a cumplir con el siguiente protocolo:

**Aviso previo:** Se notificará a todos los usuarios registrados a través del correo electrónico asociado a su cuenta con un mínimo de sesenta (60) días corridos de anticipación a la fecha de baja definitiva.

**Recuperación de datos:** Durante dicho período de gracia de 60 días, los usuarios tendrán garantizado el acceso a su panel para descargar y respaldar cualquier información, historial o archivo que hayan cargado en el sistema.

**Plan Base y hardware:** El pago inicial realizado por el usuario corresponde exclusivamente a la compra del producto físico (chapita, credencial, sticker, etc.). El acceso al **Plan Base** se bonifica sin costo de mantenimiento mensual. Por lo tanto, el cierre definitivo del servicio digital no generará derecho a reclamos, devoluciones ni resarcimientos económicos por el producto físico ni por la interrupción de las funciones del Plan Base.

**Plan Pro y otros planes pagos:** Si al momento de efectuarse el cierre de la plataforma un usuario contara con un **Plan Pro renovado** u otro plan pago activo (por ejemplo, **"Ampliado"** u otro plan con cobro periódico), la empresa procederá a reembolsar el importe equivalente de manera estrictamente proporcional a los meses no utilizados de dicho período de facturación.

## 18. Ley aplicable y jurisdicción

Estos Términos se rigen por las leyes de la **República Argentina**, incluyendo la Ley 25.326 de Protección de Datos Personales, el Decreto Reglamentario 1558/2001 y normativa de la Agencia de Acceso a la Información Pública (AAIP).

Para controversias, las partes se someten a los tribunales ordinarios de **{{jurisdiction}}**, renunciando a cualquier otro fuero, salvo normas imperativas en contrario.

Si tenés domicilio en la Ciudad Autónoma de Buenos Aires o en otra jurisdicción con normativa de defensa del consumidor, conservás los derechos que no puedan ser limitados por acuerdo.

## 19. Compras en la tienda online

Esta sección se aplica a la compra de productos físicos en la tienda de {{website_url}}. No hace falta tener una cuenta para comprar.

### Precios y pedido

- Los precios están expresados en **pesos argentinos**. El detalle del pedido, los descuentos y el costo de envío (o la indicación de que está a cotizar) se muestran antes de confirmar.
- Al confirmar, recibís un número de pedido y un enlace para seguir su estado.

### Medios de pago

- **Transferencia bancaria**, con el descuento que se indique al momento de la compra, calculado sobre los productos y no sobre el envío. Los datos para transferir se muestran con el pedido y el pago se confirma cuando lo verificamos.
- **Mercado Pago**, cuando esté disponible en la tienda. El pago se procesa en la plataforma de Mercado Pago, bajo sus propias condiciones.

### Envío y retiro

- **Retiro sin cargo** en CABA o en Valentín Alsina (provincia de Buenos Aires). El lugar y el horario se coordinan con vos.
- **Envío en CABA:** sin cargo en compras desde **$25.000** en productos. Por debajo de ese monto, se cotiza.
- **Envío fuera de CABA:** se cotiza según el destino.
- Cuando el envío está **a cotizar**, te informamos su costo y el total antes de que pagues. Si no te conviene, podés no continuar con el pedido, sin costo.
- **Plazo de entrega:** hasta **7 días hábiles** en CABA y hasta **21 días hábiles** fuera de CABA, contados desde que se confirma el pago.
- Para el retiro, te avisamos cuando el pedido está listo y coordinamos día y horario.
- Es importante que la dirección y los datos de contacto estén completos y sean correctos.

### Arrepentimiento de compra

- Tenés **diez (10) días corridos**, contados desde que recibís el producto o desde que hacés la compra (lo que ocurra último), para arrepentirte **sin dar motivos** (artículo 34 de la Ley 24.240 y artículos 1110 y siguientes del Código Civil y Comercial).
- Podés pedirlo con el [Botón de arrepentimiento](/arrepentimiento), sin necesidad de tener cuenta. Al enviarlo recibís un código de solicitud.
- Ejercer este derecho **no tiene costo para vos**: los gastos de devolución corren por cuenta del Operador. Coordinamos con vos cómo devolver el producto.
- Te reintegramos lo que hayas pagado, incluido el envío.
- El producto tiene que devolverse en las condiciones en que lo recibiste, salvo el uso necesario para revisarlo.
- Conforme al artículo 1116 del Código Civil y Comercial, salvo pacto en contrario, este derecho no se aplica a productos **confeccionados según tus especificaciones o claramente personalizados** (por ejemplo, una chapita grabada con un nombre). La garantía legal se mantiene.

### Productos fallados, dañados o equivocados

- Si el producto llega dañado, con fallas o no es el que pediste, escribinos a **{{privacy_email}}** o desde [Contacto](/contacto) con tu número de pedido y, si podés, una foto. Lo resolvemos sin costo para vos.

### Garantía legal

- Los productos nuevos tienen una **garantía legal de seis (6) meses** desde la entrega (artículo 11 de la Ley 24.240), por defectos o vicios que afecten su funcionamiento.
- Los gastos de traslado necesarios para la reparación corren por cuenta del responsable de la garantía. Si la reparación no resulta satisfactoria, podés elegir las opciones del artículo 17 de la Ley 24.240: cambio por un producto nuevo, devolución con reintegro del importe o reducción proporcional del precio.
- La garantía no cubre el desgaste normal por el uso ni los daños causados por golpes, mordeduras, modificaciones o un uso distinto del previsto, salvo que se deban a un defecto del producto.

### Reclamos y jurisdicción

Además de nuestros canales de contacto, podés presentar un reclamo ante la autoridad de **Defensa del Consumidor** que corresponda a tu domicilio. En las controversias derivadas de una compra son competentes los tribunales que correspondan según la Ley 24.240, sin que la sección 18 limite ese derecho.

## 20. Contacto

Consultas y reclamos: área de **Atención al Cliente**, lunes a viernes de 9 a 18 h (hora de Argentina), en **somososme@gmail.com** o desde [Contacto](/contacto).

Ejercicio de derechos de protección de datos (ARCO): ver [Política de Privacidad](/privacidad) y [Política de Retención y Eliminación](/retencion-datos).
