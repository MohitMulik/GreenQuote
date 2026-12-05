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
  title: {
    default: "GreenQuote — Rooftop solar quotes with the EMI built in",
    template: "%s · GreenQuote",
  },
  description:
    "Installers send Good / Better / Best rooftop solar quotes with the PM Surya Ghar subsidy already deducted and a monthly EMI from partner lenders. Homeowners compare offers and e-sign from their phone.",
  applicationName: "GreenQuote",
  formatDetection: { telephone: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable}`}>
      <body className="selection:bg-brand-600 selection:text-white">{children}</body>
    </html>
  );
}
