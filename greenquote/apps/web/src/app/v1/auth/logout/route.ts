import { NextRequest, NextResponse } from "next/server";
import { connectDb } from "@/server/db";
import { authService } from "@/server/modules/auth/auth.service";
import { REFRESH_COOKIE, clearAuthCookies } from "@/server/modules/auth/auth.cookies";

export async function POST(req: NextRequest) {
  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
  if (refreshToken) {
    try {
      await connectDb();
      await authService.logout(refreshToken);
    } catch {
      // Logging out must always succeed for the browser, even if the database is unreachable.
    }
  }

  const response = NextResponse.json({ success: true, message: "Logged out successfully." });
  clearAuthCookies(response);
  return response;
}
