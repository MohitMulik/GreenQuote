import { NextRequest } from "next/server";
import { connectDatabase } from "@/server/db";
import { requireAuth, jsonResponse, errorResponse } from "@/server/auth/session";
import { milestonesService } from "@/server/modules/milestones/milestones.service";

export async function GET(req: NextRequest, { params }: { params: Promise<{ loanId: string }> }) {
  try {
    const user = requireAuth(req, ["contractor_owner", "contractor_advisor", "operations"]);
    const { loanId } = await params;

    await connectDatabase();
    // Contractors only see milestones for their own organisation; operations see everything.
    const contractorId = user.role === "operations" ? undefined : user.contractorId ?? "__none__";
    const milestones = await milestonesService.getMilestonesByLoan(loanId, contractorId);
    return jsonResponse(milestones);
  } catch (err) {
    return errorResponse(err);
  }
}
