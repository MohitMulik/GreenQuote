import type { Config } from "tailwindcss";

/**
 * GreenQuote design tokens.
 *  ink   — green-black text, never pure #000
 *  leaf  — primary action / brand (the `brand` scale is the same hue)
 *  sun   — the only warm accent: subsidies, savings, money coming back to the homeowner
 *  mist  — app surface
 *  line  — hairlines and borders
 */
const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "../../packages/ui/src/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "Segoe UI", "Roboto", "sans-serif"],
        display: ["var(--font-display)", "var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        ink: { DEFAULT: "#10231C", soft: "#3D5148", muted: "#62756C" },
        leaf: { DEFAULT: "#0F7A4F", dark: "#0B5E3C", light: "#E8F4EC" },
        sun: { DEFAULT: "#F2A900", dark: "#B97F00", light: "#FFF6DB" },
        mist: "#F4F7F4",
        line: "#DCE5DF",
        brand: {
          50: "#EEF7F1",
          100: "#D5EDDD",
          500: "#1F9D63",
          600: "#0F7A4F",
          700: "#0B5E3C",
          800: "#0A4A30",
          900: "#08382A",
        },
        fintech: {
          navy: "#10231C",
          slate: "#1e293b",
          light: "#F4F7F4",
          accent: "#2563eb",
        },
      },
      spacing: {
        "safe-b": "env(safe-area-inset-bottom)",
      },
    },
  },
  plugins: [],
};

export default config;
