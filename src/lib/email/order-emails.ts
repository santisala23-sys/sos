import type { StoreOrderRow, StoreSettings } from "@/lib/db/queries-orders";
import { sendEmail } from "@/lib/email/send-email";
import { formatOrderNumber, getDeliveryMethod } from "@/lib/store/checkout";
import { formatCentsAsPesos } from "@/lib/store/store-pricing";
import { getAppUrl } from "@/lib/utils/app-url";

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim()).filter(Boolean);
}

async function send(to: string, subject: string, lines: string[], link?: { url: string; label: string }) {
  const html = `<div style="font-family:Arial,sans-serif;color:#21505a;font-size:15px;line-height:1.5">${lines
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join("")}${
    link
      ? `<p><a href="${link.url}" style="display:inline-block;background:#6465fe;color:#fffff5;padding:12px 22px;border-radius:999px;text-decoration:none">${escapeHtml(link.label)}</a></p>`
      : ""
  }</div>`;
  await sendEmail({ to, subject, html, text: [...lines, ...(link ? [link.url] : [])].join("\n") });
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
    send(
      order.customer_email,
      `Recibimos tu pedido ${number} — SOSme`,
      [
        `Hola ${order.customer_name}, recibimos tu pedido ${number}.`,
        ...itemLines(order),
        `Entrega: ${delivery}`,
        totalLine(order),
        ...(order.status === "quoting"
          ? ["Estamos cotizando el envío: te avisamos el total para que puedas pagar."]
          : paymentLines(order, settings)),
      ],
      orderLink(order),
    ),
    ...adminEmails().map((to) =>
      send(
        to,
        `Pedido nuevo ${number}${order.status === "quoting" ? " (cotizar envío)" : ""}`,
        [
          `${order.customer_name} · ${order.customer_email} · ${order.customer_phone}`,
          ...itemLines(order),
          `Entrega: ${delivery}${order.shipping_address ? ` — ${order.shipping_address}` : ""}`,
          totalLine(order),
        ],
        { url: `${getAppUrl()}/admin`, label: "Abrir el panel" },
      ),
    ),
  ]);
}

export async function sendOrderQuotedEmail(order: StoreOrderRow, settings: StoreSettings) {
  const number = formatOrderNumber(order.order_number);
  await send(
    order.customer_email,
    `Tu pedido ${number} ya tiene el envío cotizado — SOSme`,
    [
      `Hola ${order.customer_name}, el envío sale ${formatCentsAsPesos(order.shipping_cents ?? 0)}.`,
      totalLine(order),
      ...paymentLines(order, settings),
    ],
    orderLink(order),
  );
}

export async function sendOrderPaidEmails(order: StoreOrderRow) {
  const number = formatOrderNumber(order.order_number);
  await Promise.all([
    send(
      order.customer_email,
      `Confirmamos el pago de tu pedido ${number} — SOSme`,
      [`Hola ${order.customer_name}, ya registramos tu pago. Vamos a preparar tu pedido y te avisamos.`],
      orderLink(order),
    ),
    ...(order.mp_payment_id
      ? adminEmails().map((to) =>
          send(to, `Pago aprobado: pedido ${number}`, [`${order.customer_name} pagó por Mercado Pago.`, totalLine(order)]),
        )
      : []),
  ]);
}

export async function sendOrderShippedEmail(order: StoreOrderRow) {
  const number = formatOrderNumber(order.order_number);
  await send(
    order.customer_email,
    `Tu pedido ${number} está en camino — SOSme`,
    [`Hola ${order.customer_name}, ya despachamos tu pedido.`],
    orderLink(order),
  );
}

export async function sendWithdrawalEmails(input: { code: string; name: string; email: string; orderReference: string; message: string }) {
  await Promise.all([
    send(input.email, `Recibimos tu arrepentimiento (${input.code}) — SOSme`, [
      `Hola ${input.name}, registramos tu solicitud con el código ${input.code}.`,
      "Nos vamos a contactar para coordinar la devolución.",
    ]),
    ...adminEmails().map((to) =>
      send(to, `Arrepentimiento de compra ${input.code}`, [
        `${input.name} · ${input.email}`,
        `Pedido: ${input.orderReference || "sin indicar"}`,
        input.message || "(sin comentario)",
      ]),
    ),
  ]);
}
