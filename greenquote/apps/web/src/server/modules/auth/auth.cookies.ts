import type { NextResponse } from "next/server";
import { config } from "../../config";

export const ACCESS_COOKIE = "gq_access";
export const REFRESH_COOKIE = "gq_refresh";

/**
 * Cookies are first-party on whatever host serves the page (Vercel or Render).
 * When the Vercel frontend proxies /v1/* to a Render backend (BACKEND_URL), the browser still
 * only talks to the Vercel origin, so `SameSite=Lax` works and middleware can read the cookies.
 *
 * The refresh cookie uses path "/" (not "/v1/auth") so that middleware can see it and silently
 * renew an expired 15-minute access token instead of bouncing the user back to the login page.
 */
function baseCookie() {
  return {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: "lax" as const,
    path: "/",
  };
}

export function setAccessCookie(res: NextResponse, accessToken: string): void {
  res.cookies.set(ACCESS_COOKIE, accessToken, {
    ...baseCookie(),
    maxAge: config.accessTokenMaxAgeSec,
  });
}

export function setAuthCookies(res: NextResponse, accessToken: string, refreshToken: string): void {
  setAccessCookie(res, accessToken);
  res.cookies.set(REFRESH_COOKIE, refreshToken, {
    ...baseCookie(),
    maxAge: config.refreshTokenMaxAgeSec,
  });
}

export function clearAuthCookies(res: NextResponse): void {
  res.cookies.set(ACCESS_COOKIE, "", { ...baseCookie(), maxAge: 0 });
  res.cookies.set(REFRESH_COOKIE, "", { ...baseCookie(), maxAge: 0 });
  // Also expire the legacy refresh cookie that older builds scoped to /v1/auth.
  // (ResponseCookies is keyed by name, so this one must be appended as a raw header.)
  res.headers.append(
    "Set-Cookie",
    `${REFRESH_COOKIE}=; Path=/v1/auth; Max-Age=0; HttpOnly; SameSite=Lax${config.isProduction ? "; Secure" : ""}`
  );
}
