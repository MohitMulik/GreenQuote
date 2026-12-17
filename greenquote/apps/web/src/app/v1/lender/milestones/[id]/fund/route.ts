import { NextRequest } from "next/server";
import { connectDatabase } from "@/server/db";
import { requireAuth, jsonResponse, errorResponse } from "@/server/auth/session";
import { MilestoneModel } from "@/server/modules/milestones/milestone.model";
import { AuditEventModel } from "@/server/modules/admin/audit.model";
import { isRescissionPeriodActive } from "@/server/modules/milestones/rescission";
import { AppError } from "@/server/lib/errors";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = requireAuth(req, ["lender_user", "operations"]);
    const { id } = await params;
    await connectDatabase();

    const milestone = await MilestoneModel.findById(id);
    if (!milestone) {
      throw new AppError(404, "MILESTONE_NOT_FOUND", "Milestone not found.");
    }

    if (milestone.status === "payout_released") {
      return jsonResponse({ milestone });
    }

    if (milestone.rescissionStatus === "rescinded") {
      throw new AppError(409, "LOAN_RESCINDED", "Loan was rescinded by the homeowner.");
    }

    if (isRescissionPeriodActive(milestone.rescissionPeriodEndsAt)) {
      throw new AppError(
        409,
        "RESCISSION_ACTIVE",
        "Payout blocked: the statutory 3-day cooling-off period has not expired yet."
      );
    }

    if (milestone.status !== "confirmed_by_homeowner" && !milestone.homeownerConfirmedAt) {
      throw new AppError(
        409,
        "HOMEOWNER_CONFIRMATION_REQUIRED",
        "Homeowner completion confirmation is required before funds can be released."
      );
    }

    milestone.status = "payout_released";
    milestone.payoutReleasedAt = new Date();
    await milestone.save();

    await AuditEventModel.create({
      actor: { userId: user.userId, role: user.role },
      action: "LENDER_PAYOUT_RELEASED",
      entityType: "milestone",
      entityId: milestone._id.toString(),
      metadata: { loanId: milestone.loanId, amountMinor: milestone.amountMinor },
    });

    return jsonResponse({ milestone });
  } catch (err) {
    return errorResponse(err);
  }
}
