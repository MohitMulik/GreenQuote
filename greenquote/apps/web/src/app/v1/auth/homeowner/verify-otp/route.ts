import { NextRequest, NextResponse } from "next/server";
import { HomeownerVerifyOtpSchema } from "@greenquote/shared";
import { connectDb } from "@/server/db";
import { otpService } from "@/server/modules/auth/otp.service";
import { setAccessCookie } from "@/server/modules/auth/auth.cookies";
import { errorResponse } from "@/server/auth/session";

export async function POST(req: NextRequest) {
  try {
    const { quoteToken, code } = HomeownerVerifyOtpSchema.parse(await req.json());
    await connectDb();

    const result = await otpService.verifyQuoteOtp(quoteToken, code);
    const isMobile = req.headers.get("x-client") === "mobile";
    const response = NextResponse.json({
      verified: true,
      quoteId: result.quoteId,
      ...(isMobile ? { accessToken: result.accessToken } : {}),
    });
    setAccessCookie(response, result.accessToken);
    return response;
  } catch (err) {
    return errorResponse(err);
  }
}
