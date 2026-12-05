import { NextRequest } from "next/server";
import { connectDb } from "@/server/db";
import { requireAuth, jsonResponse, errorResponse } from "@/server/auth/session";
import { lendersService } from "@/server/modules/admin/lenders.service";

export async function GET(req: NextRequest) {
  try {
    requireAuth(req, ["operations"]);
    await connectDb();
    const lenders = await lendersService.list();
    return jsonResponse({ lenders });
  } catch (err) {
    return errorResponse(err);
  }
}
