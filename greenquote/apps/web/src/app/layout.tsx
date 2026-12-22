import type { Metadata, Viewport } from "next";
import { Anek_Latin, Mukta } from "next/font/google";
import "./globals.css";

// Both from Ek Type (Mumbai). Mukta covers Latin + Devanagari (Hindi toggle) and the ₹ sign.
const sans = Mukta({
  subsets: ["latin", "devanagari"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

const display = Anek_Latin({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-display",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#0F7A4F",
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://greenquote.in"),
  title: {
    default: "GreenQuote — Rooftop solar quotes with the EMI built in",
    template: "%s · GreenQuote",
  },
  description:
    "Installers send Good / Better / Best rooftop solar quotes with the PM Surya Ghar subsidy already deducted and a monthly EMI from partner lenders. Homeowners compare offers and e-sign from their phone.",
  applicationName: "GreenQuote",
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "GreenQuote — Rooftop solar quotes with the EMI built in",
    description:
      "PM Surya Ghar subsidy deducted upfront, multi-lender soft CIBIL offers, and RBI KFS e-Sign.",
    images: [{ url: "/og-banner.png", width: 1200, height: 630, alt: "GreenQuote Solar Financing" }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable}`}>
      <body className="selection:bg-brand-600 selection:text-white">{children}</body>
    </html>
  );
}
