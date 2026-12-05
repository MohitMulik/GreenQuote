/**
 * Browser API client.
 *
 * All requests are same-origin and relative (`/v1/...`). That is what keeps the app free of
 * CORS and third-party-cookie problems on every deployment topology:
 *   - Vercel full-stack or Render full-stack: /v1 is served by the app's own route handlers.
 *   - Vercel frontend + Render backend: next.config.mjs rewrites /v1/* to BACKEND_URL, so the
 *     browser still only talks to the Vercel origin and auth cookies stay first-party.
 *
 * (The old NEXT_PUBLIC_API_URL cross-origin mode is intentionally gone: cookies set by
 * *.onrender.com are never visible to middleware running on *.vercel.app.)
 */

export const API_URL = "";

let refreshInFlight: Promise<boolean> | null = null;

function refreshSession(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = fetch("/v1/auth/refresh", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    })
      .then((res) => {
        void res.body?.cancel(); // body unused: release the stream
        return res.ok;
      })
      .catch(() => false)
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const request = () =>
    fetch(normalizedPath, {
      ...init,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(init.headers ?? {}),
      },
    });

  const response = await request();

  // Access tokens live 15 minutes; transparently rotate once using the refresh cookie.
  const isAuthEndpoint = normalizedPath.startsWith("/v1/auth/");
  if (response.status === 401 && !isAuthEndpoint && typeof window !== "undefined") {
    if (await refreshSession()) {
      void response.body?.cancel(); // discard the 401 body before retrying
      return request();
    }
  }

  return response;
}

/** Reads `{ message }` from an error response, falling back to a friendly default. */
export async function readApiError(response: Response, fallback: string): Promise<string> {
  try {
    const body = (await response.json()) as { message?: unknown };
    if (typeof body.message === "string" && body.message.trim()) return body.message;
  } catch {
    // non-JSON (e.g. a proxy error page)
  }
  if (response.status === 503) return "The server is waking up or the database is unavailable. Please retry in a few seconds.";
  return fallback;
}
