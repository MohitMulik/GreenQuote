import { NextRequest } from "next/server";
import { z } from "zod";
import { connectDatabase } from "@/server/db";
import { requireAuth, jsonResponse, errorResponse } from "@/server/auth/session";
import { IncentiveProgramModel } from "@/server/modules/incentives/incentive.model";
import { AuditEventModel } from "@/server/modules/admin/audit.model";
import { AppError } from "@/server/lib/errors";

const UpdateIncentiveSchema = z
  .object({
    name: z.string().trim().min(2).max(160).optional(),
    isActive: z.boolean().optional(),
    endDate: z.coerce.date().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one updatable field must be provided.",
  });

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = requireAuth(req, ["operations"]);
    const { id } = await params;
    const body = UpdateIncentiveSchema.parse(await req.json());
    await connectDatabase();

    const updated = await IncentiveProgramModel.findByIdAndUpdate(id, { $set: body }, { new: true }).lean();
    if (!updated) {
      throw new AppError(404, "PROGRAM_NOT_FOUND", "Incentive program not found.");
    }

    await AuditEventModel.create({
      actor: { userId: user.userId, role: "operations" },
      action: "INCENTIVE_PROGRAM_UPDATED",
      entityType: "incentive_program",
      entityId: id,
      metadata: body,
    });

    return jsonResponse({ program: updated });
  } catch (err) {
    return errorResponse(err);
  }
}
