import { NextRequest, NextResponse } from "next/server";
import { connectDb } from "@/server/db";
import { authService } from "@/server/modules/auth/auth.service";
import { REFRESH_COOKIE, clearAuthCookies, setAuthCookies } from "@/server/modules/auth/auth.cookies";
import { errorResponse } from "@/server/auth/session";
import { safeRedirectPath } from "@/lib/redirect";

/**
 * POST: used by the browser API client when an access token expires mid-session.
 * The refresh token is read from the httpOnly cookie (a body token is accepted for API clients).
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as { refreshToken?: unknown };
    const refreshToken =
      (typeof body.refreshToken === "string" ? body.refreshToken : undefined) ||
      req.cookies.get(REFRESH_COOKIE)?.value;

    if (!refreshToken) {
      return NextResponse.json({ code: "TOKEN_REQUIRED", message: "Refresh token is required." }, { status: 401 });
    }

    await connectDb();
    const session = await authService.refresh(refreshToken);

    const response = NextResponse.json({ success: true, user: session.user });
    setAuthCookies(response, session.accessToken, session.refreshToken);
    return response;
  } catch (err) {
    const response = errorResponse(err);
    if (response.status === 401) clearAuthCookies(response);
    return response;
  }
}

/**
 * GET: used by middleware when a protected page is opened with an expired access token but a
 * valid refresh cookie. Rotates the session and redirects back to the requested page.
 */
export async function GET(req: NextRequest) {
  const target = safeRedirectPath(req.nextUrl.searchParams.get("redirect"));
  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;

  if (refreshToken) {
    try {
      await connectDb();
      const session = await authService.refresh(refreshToken);
      const response = relativeRedirect(target);
      setAuthCookies(response, session.accessToken, session.refreshToken);
      return response;
    } catch {
      // fall through to the login page
    }
  }

  const response = relativeRedirect(`/contractor/login?from=${encodeURIComponent(target)}`);
  clearAuthCookies(response);
  return response;
}

/**
 * Relative `Location` on purpose: when Vercel proxies /v1/* to Render (BACKEND_URL), an absolute
 * URL built from req.url would point at the *.onrender.com host instead of the Vercel site.
 */
function relativeRedirect(location: string): NextResponse {
  return new NextResponse(null, {
    status: 307,
    headers: { Location: location, "Cache-Control": "no-store" },
  });
}
