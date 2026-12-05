import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const ACCESS_COOKIE = "gq_access";
const REFRESH_COOKIE = "gq_refresh";

/**
 * Page-level gate for the staff portals. Runs on the Edge runtime, so it only checks that a
 * session cookie exists; every /v1 API route still verifies the JWT signature and the role.
 *
 * - Access cookie present            → continue.
 * - Only the 7-day refresh cookie    → bounce through GET /v1/auth/refresh, which rotates the
 *                                      session and redirects straight back (no re-login every 15 min).
 * - No session                       → /contractor/login?from=<page>
 */
export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (request.cookies.get(ACCESS_COOKIE)?.value) {
    return NextResponse.next();
  }

  const target = `${pathname}${search}`;
  if (request.cookies.get(REFRESH_COOKIE)?.value) {
    const refreshUrl = new URL("/v1/auth/refresh", request.url);
    refreshUrl.searchParams.set("redirect", target);
    return NextResponse.redirect(refreshUrl);
  }

  const loginUrl = new URL("/contractor/login", request.url);
  loginUrl.searchParams.set("from", target);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    "/contractor/pipeline/:path*",
    "/contractor/quote/:path*",
    "/contractor/milestones/:path*",
    "/lender/:path*",
    "/admin/:path*",
  ],
};
