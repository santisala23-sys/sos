import { getAppUrl } from "@/lib/utils/app-url";

/** Colores y layout transaccional SOSme (inline styles para clientes de correo). */

export const C = {
  violeta: "#6465fe",
  celeste: "#d1e7ff",
  menta: "#bef3df",
  amarillo: "#fbff48",
  petroleo: "#21505a",
  crema: "#fffff5",
  muted: "#5a7a82",
  faint: "#8aa3aa",
  white: "#ffffff",
} as const;

const FONT =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function brandLogo(): string {
  const iconUrl = `${getAppUrl()}/apple-icon.png`;
  return `<img src="${iconUrl}" width="80" height="80" alt="SOSme" style="display:block;margin:0 auto;border:0;outline:none;text-decoration:none;width:80px;height:80px;border-radius:20px;" />`;
}

export type SosmeEmailLayoutOptions = {
  preheader?: string;
  eyebrow: string;
  bodyHtml: string;
  cta?: { href: string; label: string };
  footerNote?: string;
};

export function sosmeEmailLayout({
  preheader,
  eyebrow,
  bodyHtml,
  cta,
  footerNote,
}: SosmeEmailLayoutOptions): string {
  const preheaderBlock = preheader
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;mso-hide:all;">${escapeHtml(preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>`
    : "";

  const ctaBlock = cta
    ? `<tr><td align="center" style="padding:8px 36px 32px;">
        <table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="border-radius:999px;background:${C.violeta};">
          <a href="${cta.href}" style="display:inline-block;padding:15px 32px;font-family:${FONT};font-size:16px;font-weight:700;color:${C.crema};text-decoration:none;border-radius:999px;">${escapeHtml(cta.label)}</a>
        </td></tr></table>
      </td></tr>`
    : "";

  const footerExtra = footerNote
    ? `<p style="margin:8px 0 0;font-family:${FONT};font-size:12px;line-height:1.5;color:${C.faint};">${footerNote}</p>`
    : "";

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
</head>
<body style="margin:0;padding:0;background-color:${C.celeste};font-family:${FONT};">
  ${preheaderBlock}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:linear-gradient(180deg,${C.celeste} 0%,${C.crema} 45%,${C.crema} 100%);padding:40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background-color:${C.white};border-radius:28px;overflow:hidden;border:1px solid rgba(33,80,90,0.12);box-shadow:0 20px 50px rgba(33,80,90,0.12);">
          <tr>
            <td style="background:${C.celeste};padding:36px 36px 28px;text-align:center;">
              ${brandLogo()}
              <p style="margin:14px 0 0;font-family:${FONT};font-size:12px;font-weight:600;letter-spacing:0.16em;text-transform:uppercase;color:${C.petroleo};opacity:0.85;">${escapeHtml(eyebrow)}</p>
            </td>
          </tr>
          <tr>
            <td style="height:6px;background:${C.amarillo};font-size:0;line-height:0;">&nbsp;</td>
          </tr>
          <tr>
            <td style="padding:36px 36px 8px;font-family:${FONT};color:${C.petroleo};">
              ${bodyHtml}
            </td>
          </tr>
          ${ctaBlock}
          <tr>
            <td style="padding:24px 36px 32px;border-top:1px solid rgba(33,80,90,0.08);background:${C.crema};text-align:center;">
              <p style="margin:0;font-family:${FONT};font-size:13px;font-weight:600;color:${C.petroleo};">Contacto de emergencia con un simple QR</p>
              <p style="margin:6px 0 0;font-family:${FONT};font-size:12px;color:${C.faint};">sosme.com.ar</p>
              ${footerExtra}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function sosmeLead(text: string): string {
  return `<p style="margin:0 0 18px;font-size:17px;line-height:1.55;color:${C.petroleo};font-weight:600;">${text}</p>`;
}

export function sosmeText(html: string): string {
  return `<p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:${C.muted};">${html}</p>`;
}

export function sosmeMuted(html: string): string {
  return `<p style="margin:20px 0 0;font-size:13px;line-height:1.6;color:${C.faint};">${html}</p>`;
}

export function sosmeVerificationCode(code: string): string {
  const spaced = code.split("").join(" ");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;">
    <tr><td align="center">
      <div style="display:inline-block;background:${C.menta};border:2px solid rgba(33,80,90,0.1);border-radius:20px;padding:20px 32px;">
        <span style="font-family:'Courier New',Courier,monospace;font-size:34px;font-weight:800;letter-spacing:12px;color:${C.petroleo};">${escapeHtml(spaced)}</span>
      </div>
    </td></tr>
  </table>`;
}

export function sosmeInfoCard(label: string, title: string, subtitle?: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
    <tr><td style="background:${C.celeste};border-radius:20px;padding:20px 22px;border:1px solid rgba(33,80,90,0.08);">
      <p style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:${C.petroleo};opacity:0.7;">${escapeHtml(label)}</p>
      <p style="margin:0;font-size:20px;font-weight:800;line-height:1.25;color:${C.petroleo};">${escapeHtml(title)}</p>
      ${subtitle ? `<p style="margin:6px 0 0;font-size:14px;line-height:1.5;color:${C.muted};">${escapeHtml(subtitle)}</p>` : ""}
    </td></tr>
  </table>`;
}

export function sosmeHighlightPanel(label: string, content: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;">
    <tr><td style="background:${C.crema};border-radius:18px;padding:16px 18px;border:1px solid rgba(100,101,254,0.25);">
      <p style="margin:0 0 4px;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:${C.violeta};">${escapeHtml(label)}</p>
      <p style="margin:0;font-size:14px;line-height:1.55;color:${C.petroleo};">${escapeHtml(content)}</p>
    </td></tr>
  </table>`;
}

export function sosmeBulletList(items: string[]): string {
  if (items.length === 0) return "";
  const lis = items
    .map(
      (item) =>
        `<tr><td style="padding:6px 0;font-size:14px;line-height:1.5;color:${C.muted};">
          <span style="display:inline-block;width:8px;height:8px;margin-right:10px;border-radius:50%;background:${C.violeta};vertical-align:middle;"></span>
          ${escapeHtml(item)}
        </td></tr>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;">${lis}</table>`;
}

export function sosmeLinkFallback(href: string): string {
  return sosmeMuted(
    `Si el botón no funciona, copiá este enlace:<br /><a href="${href}" style="color:${C.violeta};word-break:break-all;">${escapeHtml(href)}</a>`,
  );
}

/** Párrafos para correos de pedido (primera línea como lead). */
export function sosmeLinesBody(lines: string[]): string {
  return lines
    .map((line, i) => (i === 0 ? sosmeLead(escapeHtml(line)) : sosmeText(escapeHtml(line))))
    .join("");
}