import { NextRequest } from "next/server";
import { connectDb } from "@/server/db";
import { requireAuth, jsonResponse, errorResponse } from "@/server/auth/session";
import { lendersService } from "@/server/modules/admin/lenders.service";

export async function POST(req: NextRequest, { params }: { params: Promise<{ lenderId: string }> }) {
  try {
    const user = requireAuth(req, ["operations"]);
    const { lenderId } = await params;
    await connectDb();

    const lender = await lendersService.approve(lenderId, user.userId);
    return jsonResponse({
      message: "Configuration update approved and activated successfully under dual-authorization.",
      lender,
    });
  } catch (err) {
    return errorResponse(err);
  }
}
