import { NextRequest, NextResponse } from "next/server";
import { LoginSchema } from "@greenquote/shared";
import { connectDb } from "@/server/db";
import { authService } from "@/server/modules/auth/auth.service";
import { setAuthCookies } from "@/server/modules/auth/auth.cookies";
import { errorResponse } from "@/server/auth/session";

export async function POST(req: NextRequest) {
  try {
    const { email, password } = LoginSchema.parse(await req.json());
    await connectDb();

    const result = await authService.login(email, password);
    if (result.mfaRequired) {
      return NextResponse.json({ mfaRequired: true, mfaToken: result.mfaToken });
    }

    const isMobile = req.headers.get("x-client") === "mobile";
    const response = NextResponse.json({
      success: true,
      mfaRequired: false,
      user: result.user,
      ...(isMobile ? { accessToken: result.accessToken } : {}),
    });
    setAuthCookies(response, result.accessToken, result.refreshToken);
    return response;
  } catch (err) {
    return errorResponse(err);
  }
}
