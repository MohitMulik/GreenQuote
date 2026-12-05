/**
 * One codebase, two hosts, no conflicts:
 *
 *   A) Full-stack on Vercel  — leave BACKEND_URL unset. Pages + /v1 API both run on Vercel.
 *   B) Full-stack on Render  — leave BACKEND_URL unset. `next start` serves pages + /v1 API.
 *   C) Vercel UI + Render API — set BACKEND_URL=https://<service>.onrender.com on Vercel only.
 *      Every /v1/* request is proxied to Render *before* the local route handlers are checked,
 *      so the browser stays same-origin (no CORS, auth cookies remain first-party for middleware).
 *
 * BACKEND_URL is read at build time: redeploy after changing it.
 */
const backendUrl = (process.env.BACKEND_URL || "").trim().replace(/\/+$/, "").replace(/\/v1$/, "");

if (backendUrl && !/^https?:\/\//.test(backendUrl)) {
  throw new Error(`BACKEND_URL must start with http:// or https:// (received "${backendUrl}")`);
}

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

/** @type {import("next").NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ["@greenquote/shared", "@greenquote/ui"],
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/v1/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] },
    ];
  },
  async rewrites() {
    if (!backendUrl) return [];
    return {
      beforeFiles: [{ source: "/v1/:path*", destination: `${backendUrl}/v1/:path*` }],
    };
  },
};

export default nextConfig;
