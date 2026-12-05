import { NextRequest } from "next/server";
import { connectDb } from "@/server/db";
import { requireAuth, jsonResponse, errorResponse } from "@/server/auth/session";
import { LenderRejectSchema, lendersService } from "@/server/modules/admin/lenders.service";

export async function POST(req: NextRequest, { params }: { params: Promise<{ lenderId: string }> }) {
  try {
    const user = requireAuth(req, ["operations"]);
    const { lenderId } = await params;
    const { reason } = LenderRejectSchema.parse(await req.json().catch(() => ({})));
    await connectDb();

    const result = await lendersService.reject(lenderId, user.userId, reason ?? "Rejected by compliance officer");
    return jsonResponse({
      message: "Lender configuration change rejected. Previous parameters preserved.",
      ...result,
    });
  } catch (err) {
    return errorResponse(err);
  }
}
