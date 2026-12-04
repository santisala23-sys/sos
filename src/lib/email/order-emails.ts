import type { StoreOrderRow, StoreSettings } from "@/lib/db/queries-orders";
import { sendEmail } from "@/lib/email/send-email";
import {
  sosmeBulletList,
  sosmeEmailLayout,
  sosmeHighlightPanel,
  sosmeLinesBody,
} from "@/lib/email/sosme-layout";
import { formatOrderNumber, getDeliveryMethod } from "@/lib/store/checkout";
import { formatCentsAsPesos } from "@/lib/store/store-pricing";
import { getAppUrl } from "@/lib/utils/app-url";

function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim()).filter(Boolean);
}

type SendEmailContent = {
  eyebrow: string;
  preheader?: string;
  lines: string[];
  bullets?: string[];
  highlight?: { label: string; text: string };
  link?: { url: string; label: string };
};

async function sendBranded(to: string, subject: string, content: SendEmailContent) {
  const bodyParts = [sosmeLinesBody(content.lines)];
  if (content.bullets?.length) bodyParts.push(sosmeBulletList(content.bullets));
  if (content.highlight) bodyParts.push(sosmeHighlightPanel(content.highlight.label, content.highlight.text));

  const html = sosmeEmailLayout({
    preheader: content.preheader ?? content.lines[0],
    eyebrow: content.eyebrow,
    bodyHtml: bodyParts.join(""),
    cta: content.link ? { href: content.link.url, label: content.link.label } : undefined,
  });

  const text = [
    ...content.lines,
    ...(content.bullets ?? []),
    ...(content.highlight ? [`${content.highlight.label}: ${content.highlight.text}`] : []),
    ...(content.link ? [content.link.url] : []),
  ].join("\n");

  await sendEmail({ to, subject, html, text });
}

function itemLines(order: StoreOrderRow): string[] {
  return order.items.map((i) => `${i.quantity} × ${i.product_name}`);
}

function totalLine(order: StoreOrderRow): string {
  const total = formatCentsAsPesos(order.total_cents ?? 0);
  return order.shipping_cents == null ? `Total sin envío: ${total} (el envío está a cotizar)` : `Total: ${total}`;
}

function orderLink(order: StoreOrderRow) {
  return { url: `${getAppUrl()}/pedido/${order.public_token}`, label: "Ver mi pedido" };
}

function paymentLines(order: StoreOrderRow, settings: StoreSettings): string[] {
  if (order.payment_method !== "transferencia") return ["Podés pagar con Mercado Pago desde tu pedido."];
  if (!settings.transfer_alias && !settings.transfer_cbu) {
    return ["Te vamos a pasar los datos para transferir por WhatsApp."];
  }
  return [
    "Datos para transferir:",
    ...(settings.transfer_alias ? [`Alias: ${settings.transfer_alias}`] : []),
    ...(settings.transfer_cbu ? [`CBU/CVU: ${settings.transfer_cbu}`] : []),
    ...(settings.transfer_holder ? [`Titular: ${settings.transfer_holder}`] : []),
    "Después mandanos el comprobante desde la página de tu pedido.",
  ];
}

export async function sendOrderCreatedEmails(order: StoreOrderRow, settings: StoreSettings) {
  const number = formatOrderNumber(order.order_number);
  const delivery = getDeliveryMethod(order.delivery_method)?.label ?? "";

  await Promise.all([
    sendBranded(order.customer_email, `Recibimos tu pedido ${number} — SOSme`, {
      eyebrow: "Tu pedido",
      preheader: `Pedido ${number} recibido.`,
      lines: [
        `Hola ${order.customer_name}, recibimos tu pedido ${number}.`,
        `Entrega: ${delivery}`,
        totalLine(order),
        ...(order.status === "quoting"
          ? ["Estamos cotizando el envío: te avisamos el total para que puedas pagar."]
          : paymentLines(order, settings)),
      ],
      bullets: itemLines(order),
      link: orderLink(order),
    }),
    ...adminEmails().map((to) =>
      sendBranded(to, `Pedido nuevo ${number}${order.status === "quoting" ? " (cotizar envío)" : ""}`, {
        eyebrow: "Nuevo pedido",
        lines: [
          `${order.customer_name} · ${order.customer_email} · ${order.customer_phone}`,
          `Entrega: ${delivery}${order.shipping_address ? ` — ${order.shipping_address}` : ""}`,
          totalLine(order),
        ],
        bullets: itemLines(order),
        link: { url: `${getAppUrl()}/admin?tab=orders`, label: "Abrir pedidos" },
      }),
    ),
  ]);
}

export async function sendOrderQuotedEmail(order: StoreOrderRow, settings: StoreSettings) {
  const number = formatOrderNumber(order.order_number);
  await sendBranded(order.customer_email, `Tu pedido ${number} ya tiene el envío cotizado — SOSme`, {
    eyebrow: "Envío cotizado",
    lines: [
      `Hola ${order.customer_name}, el envío sale ${formatCentsAsPesos(order.shipping_cents ?? 0)}.`,
      totalLine(order),
      ...paymentLines(order, settings),
    ],
    highlight: { label: "Listo para pagar", text: "Cuando transfieras o pagues, actualizamos el estado del pedido." },
    link: orderLink(order),
  });
}

export async function sendOrderPaidEmails(order: StoreOrderRow) {
  const number = formatOrderNumber(order.order_number);
  await Promise.all([
    sendBranded(order.customer_email, `Confirmamos el pago de tu pedido ${number} — SOSme`, {
      eyebrow: "Pago confirmado",
      lines: [`Hola ${order.customer_name}, ya registramos tu pago. Vamos a preparar tu pedido y te avisamos.`],
      link: orderLink(order),
    }),
    ...(order.mp_payment_id
      ? adminEmails().map((to) =>
          sendBranded(to, `Pago aprobado: pedido ${number}`, {
            eyebrow: "Mercado Pago",
            lines: [`${order.customer_name} pagó por Mercado Pago.`, totalLine(order)],
            link: { url: `${getAppUrl()}/admin?tab=orders`, label: "Ver pedidos" },
          }),
        )
      : []),
  ]);
}

export async function sendOrderShippedEmail(order: StoreOrderRow) {
  const number = formatOrderNumber(order.order_number);
  await sendBranded(order.customer_email, `Tu pedido ${number} está en camino — SOSme`, {
    eyebrow: "En camino",
    lines: [`Hola ${order.customer_name}, ya despachamos tu pedido.`],
    link: orderLink(order),
  });
}

export async function sendWithdrawalEmails(input: {
  code: string;
  name: string;
  email: string;
  orderReference: string;
  message: string;
}) {
  await Promise.all([
    sendBranded(input.email, `Recibimos tu arrepentimiento (${input.code}) — SOSme`, {
      eyebrow: "Arrepentimiento de compra",
      lines: [
        `Hola ${input.name}, registramos tu solicitud con el código ${input.code}.`,
        "Nos vamos a contactar para coordinar la devolución.",
      ],
    }),
    ...adminEmails().map((to) =>
      sendBranded(to, `Arrepentimiento de compra ${input.code}`, {
        eyebrow: "Atención requerida",
        lines: [
          `${input.name} · ${input.email}`,
          `Pedido: ${input.orderReference || "sin indicar"}`,
          input.message || "(sin comentario)",
        ],
        highlight: { label: "Código", text: input.code },
      }),
    ),
  ]);
}