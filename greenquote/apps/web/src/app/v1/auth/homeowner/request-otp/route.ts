import { NextRequest, NextResponse } from "next/server";
import { HomeownerRequestOtpSchema } from "@greenquote/shared";
import { connectDb } from "@/server/db";
import { otpService } from "@/server/modules/auth/otp.service";
import { errorResponse } from "@/server/auth/session";

export async function POST(req: NextRequest) {
  try {
    const { quoteToken, channel } = HomeownerRequestOtpSchema.parse(await req.json());
    await connectDb();

    const result = await otpService.requestQuoteOtp(quoteToken, channel);
    return NextResponse.json(result);
  } catch (err) {
    return errorResponse(err);
  }
}
