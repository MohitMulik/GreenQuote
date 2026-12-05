import { NextRequest } from "next/server";
import { connectDb } from "@/server/db";
import { requireAuth, jsonResponse, errorResponse } from "@/server/auth/session";
import { LenderConfigRequestSchema, lendersService } from "@/server/modules/admin/lenders.service";
import { UserModel } from "@/server/modules/auth/user.model";

export async function POST(req: NextRequest, { params }: { params: Promise<{ lenderId: string }> }) {
  try {
    const user = requireAuth(req, ["operations"]);
    const { lenderId } = await params;
    const input = LenderConfigRequestSchema.parse(await req.json());
    await connectDb();

    const proposer = await UserModel.findById(user.userId).select("fullName").lean<{ fullName?: string }>();
    const lender = await lendersService.proposeChange(lenderId, user.userId, input, proposer?.fullName);
    return jsonResponse({
      message: "Lender configuration update proposed. Awaiting dual-authorization approval.",
      lender,
    });
  } catch (err) {
    return errorResponse(err);
  }
}
