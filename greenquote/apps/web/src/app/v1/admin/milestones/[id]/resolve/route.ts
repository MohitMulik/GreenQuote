import { NextRequest } from "next/server";
import { z } from "zod";
import { connectDatabase } from "@/server/db";
import { requireAuth, jsonResponse, errorResponse } from "@/server/auth/session";
import { MilestoneModel } from "@/server/modules/milestones/milestone.model";
import { AuditEventModel } from "@/server/modules/admin/audit.model";
import { AppError } from "@/server/lib/errors";

const ResolveMilestoneSchema = z.object({
  action: z.enum(["approve", "clarify"]),
  notes: z.string().trim().max(500).optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = requireAuth(req, ["operations"]);
    const { id } = await params;
    const { action, notes } = ResolveMilestoneSchema.parse(await req.json());

    await connectDatabase();
    const milestone = await MilestoneModel.findById(id);
    if (!milestone) {
      throw new AppError(404, "MILESTONE_NOT_FOUND", "Milestone not found.");
    }

    if (action === "approve") {
      milestone.equipmentVerified = true;
      milestone.holdReason = undefined;
    } else {
      milestone.status = "held";
      milestone.holdReason = notes || "Operations requested installer clarification on equipment match.";
    }
    await milestone.save();

    await AuditEventModel.create({
      actor: { userId: user.userId, role: "operations" },
      action: action === "approve" ? "MILESTONE_FLAG_CLEARED" : "MILESTONE_CLARIFICATION_REQUESTED",
      entityType: "milestone",
      entityId: milestone._id.toString(),
      metadata: { loanId: milestone.loanId, action, notes },
    });

    return jsonResponse({ milestone });
  } catch (err) {
    return errorResponse(err);
  }
}
