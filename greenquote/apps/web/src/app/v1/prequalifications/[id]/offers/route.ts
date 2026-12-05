import { NextRequest, NextResponse } from "next/server";
import { connectDb } from "@/server/db";
import { prequalService } from "@/server/modules/prequal/prequal.service";
import { PrequalificationModel } from "@/server/modules/prequal/prequal.model";
import { requireAuth, errorResponse } from "@/server/auth/session";
import { AppError } from "@/server/lib/errors";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = requireAuth(req);
    const { id } = await params;
    await connectDb();

    // Homeowners may only read offers generated for their own quote.
    if (user.role === "homeowner") {
      const prequal = await PrequalificationModel.findById(id).select("quoteId").lean<{ quoteId?: string }>();
      if (!prequal || prequal.quoteId !== user.quoteId) {
        throw new AppError(404, "NOT_FOUND", "Prequalification not found.");
      }
    }

    const offers = await prequalService.getOffersForPrequal(id);
    return NextResponse.json({ offers });
  } catch (err) {
    return errorResponse(err);
  }
}
