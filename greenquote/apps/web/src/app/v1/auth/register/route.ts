import { NextRequest, NextResponse } from "next/server";
import { RegisterContractorSchema } from "@greenquote/shared";
import { connectDb } from "@/server/db";
import { authService } from "@/server/modules/auth/auth.service";
import { errorResponse } from "@/server/auth/session";

export async function POST(req: NextRequest) {
  try {
    const validated = RegisterContractorSchema.parse(await req.json());
    await connectDb();

    const ipAddress = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    const result = await authService.registerContractor({
      ...validated,
      platformAgreement: validated.platformAgreement
        ? { version: validated.platformAgreement.version, accepted: true }
        : undefined,
      ipAddress,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}
