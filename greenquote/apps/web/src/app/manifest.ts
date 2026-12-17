import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "GreenQuote — Rooftop Solar Financing",
    short_name: "GreenQuote",
    description:
      "Good / Better / Best rooftop solar quotes with PM Surya Ghar subsidy deducted upfront and instant bank EMI offers.",
    start_url: "/",
    display: "standalone",
    background_color: "#F7F8F6",
    theme_color: "#0F7A4F",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
