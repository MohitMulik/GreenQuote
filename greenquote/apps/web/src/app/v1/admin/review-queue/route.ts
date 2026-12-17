import { NextRequest } from "next/server";
import { connectDatabase } from "@/server/db";
import { requireAuth, jsonResponse, errorResponse } from "@/server/auth/session";
import { ContractorModel } from "@/server/modules/contractors/contractor.model";
import { MilestoneModel } from "@/server/modules/milestones/milestone.model";

export async function GET(req: NextRequest) {
  try {
    requireAuth(req, ["operations"]);
    await connectDatabase();

    const [pendingContractors, flaggedMilestones] = await Promise.all([
      ContractorModel.find({ status: "pending_review" }).sort({ createdAt: -1 }).lean(),
      MilestoneModel.find({
        status: "submitted",
        equipmentVerified: false,
      })
        .sort({ updatedAt: -1 })
        .lean(),
    ]);

    const contractorIds = Array.from(
      new Set(
        flaggedMilestones
          .map((m) => String(m.contractorId ?? ""))
          .filter((id) => id.length > 0)
      )
    );
    const contractorsById = new Map<string, string>();
    if (contractorIds.length > 0) {
      const matched = await ContractorModel.find({ _id: { $in: contractorIds } })
        .select("_id legalName tradeName")
        .lean();
      for (const c of matched) {
        contractorsById.set(String(c._id), c.tradeName || c.legalName);
      }
    }

    const enrichedMilestones = flaggedMilestones.map((m) => ({
      ...m,
      contractorName: contractorsById.get(String(m.contractorId)) || String(m.contractorId),
    }));

    return jsonResponse({
      pendingContractors,
      flaggedMilestones: enrichedMilestones,
      summary: {
        contractorReviewCount: pendingContractors.length,
        fraudReviewCount: enrichedMilestones.length,
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
