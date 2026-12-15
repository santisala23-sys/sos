import type { Metadata, Viewport } from "next";
import "./globals.css";

import { GoogleTagManager } from "@/components/analytics/GoogleTagManager";
import { getAppUrl } from "@/lib/utils/app-url";
import { CookieConsentBanner } from "@/components/legal/CookieConsentBanner";
import { FloatingWhatsAppButton } from "@/components/shared/FloatingWhatsAppButton";
import { MobileNavigationLoading } from "@/components/shared/MobileNavigationLoading";
import { clash, pramukh } from "@/components/landing/fonts";

export const metadata: Metadata = {
  metadataBase: new URL(getAppUrl()),
  title: {
    default: "SOSme — Tu QR personal de emergencia y contacto",
    template: "%s | SOSme",
  },
  description:
    "Creá perfiles QR para personas y mascotas. Contacto directo y alerta cuando comparten la ubicación exacta.",
  applicationName: "SOSme",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/icon.png", sizes: "512x512", type: "image/png" },
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-48.png", sizes: "48x48", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
    shortcut: "/favicon.ico",
  },
  openGraph: {
    type: "website",
    locale: "es_AR",
    siteName: "SOSme",
    title: "SOSme — Tu QR personal de emergencia y contacto",
    description:
      "SOSme vincula un código QR a tu perfil de emergencia. Quien lo escanea sabe cómo contactarte y recibís la alerta cuando comparte la ubicación exacta.",
    images: [
      {
        url: "/icon.png",
        width: 512,
        height: 512,
        alt: "SOSme",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "SOSme — Tu QR personal de emergencia y contacto",
    description:
      "SOSme vincula un código QR a tu perfil de emergencia. Quien lo escanea sabe cómo contactarte y recibís la alerta cuando comparte la ubicación exacta.",
    images: ["/icon.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fffff5",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`h-full ${clash.variable} ${pramukh.variable}`}>
      <body className="min-h-full flex flex-col bg-background font-sans text-foreground antialiased">
        <div className="relative flex min-h-dvh flex-1 flex-col overflow-clip">
          <GoogleTagManager />
          {children}
          <MobileNavigationLoading />
          <FloatingWhatsAppButton />
          <CookieConsentBanner />
        </div>
      </body>
    </html>
  );
}
