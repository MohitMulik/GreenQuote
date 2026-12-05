import { z } from "zod";
import { AppError } from "../../lib/errors";
import { AuditEventModel } from "./audit.model";
import { LenderConfigModel } from "./lender-config.model";
import { defaultLenders } from "./lenders.data";

export const LenderConfigRequestSchema = z.object({
  newBaseAprPct: z.number().min(0).max(40),
  newMaxLoanAmountMinor: z.number().int().positive(),
});

export const LenderRejectSchema = z.object({
  reason: z.string().trim().min(3).max(300).optional(),
});

/** Inserts the default lender panel on first use without overwriting later edits. */
async function ensureDefaultLenders(): Promise<void> {
  await LenderConfigModel.bulkWrite(
    Object.values(defaultLenders).map((lender) => ({
      updateOne: {
        filter: { lenderId: lender.lenderId },
        update: { $setOnInsert: lender },
        upsert: true,
      },
    })),
    { ordered: false }
  );
}

async function getLenderOrThrow(lenderId: string) {
  await ensureDefaultLenders();
  const lender = await LenderConfigModel.findOne({ lenderId });
  if (!lender) {
    throw new AppError(404, "LENDER_NOT_FOUND", "Lender not found.");
  }
  return lender;
}

export const lendersService = {
  async list() {
    await ensureDefaultLenders();
    return LenderConfigModel.find().sort({ name: 1 }).lean();
  },

  async proposeChange(
    lenderId: string,
    proposedBy: string,
    input: z.infer<typeof LenderConfigRequestSchema>,
    proposedByName?: string
  ) {
    const lender = await getLenderOrThrow(lenderId);
    const previousValues = {
      baseAprPct: lender.baseAprPct,
      maxLoanAmountMinor: lender.maxLoanAmountMinor,
    };

    const updated = await LenderConfigModel.findOneAndUpdate(
      { lenderId },
      {
        $set: {
          pendingChange: {
            proposedBy,
            proposedByName,
            proposedAt: new Date(),
            newBaseAprPct: input.newBaseAprPct,
            newMaxLoanAmountMinor: input.newMaxLoanAmountMinor,
            previousValues,
          },
        },
      },
      { new: true }
    ).lean();

    await AuditEventModel.create({
      actor: { userId: proposedBy, role: "operations" },
      action: "LENDER_CONFIG_PROPOSED",
      entityType: "lender",
      entityId: lenderId,
      metadata: { proposedBy, previousValues, updatedValues: input },
    });

    return updated;
  },

  async approve(lenderId: string, approverId: string) {
    const lender = await getLenderOrThrow(lenderId);
    const pending = lender.pendingChange;
    if (!pending) {
      throw new AppError(400, "NO_PENDING_CHANGE", "No pending configuration changes found for this lender.");
    }

    // Four-eyes control: the approver must be a different officer from the proposer (FR-1002).
    if (pending.proposedBy === approverId) {
      await AuditEventModel.create({
        actor: { userId: approverId, role: "operations" },
        action: "LENDER_CONFIG_APPROVAL_FAILED",
        entityType: "lender",
        entityId: lenderId,
        metadata: { reason: "DUAL_AUTHORIZATION_VIOLATION_SELF_APPROVAL", proposedBy: pending.proposedBy, approverId },
      }).catch(() => undefined);
      throw new AppError(
        403,
        "DUAL_AUTHORIZATION_VIOLATION",
        "Dual-authorization policy violation: the approving officer cannot be the officer who requested the change (FR-1002)."
      );
    }

    // Guard on proposedAt so a change re-proposed in the meantime is not approved by accident.
    const updated = await LenderConfigModel.findOneAndUpdate(
      { lenderId, "pendingChange.proposedAt": pending.proposedAt },
      {
        $set: { baseAprPct: pending.newBaseAprPct, maxLoanAmountMinor: pending.newMaxLoanAmountMinor },
        $unset: { pendingChange: 1 },
      },
      { new: true }
    ).lean();
    if (!updated) {
      throw new AppError(409, "PENDING_CHANGE_MODIFIED", "The pending change was modified. Reload and try again.");
    }

    await AuditEventModel.create({
      actor: { userId: approverId, role: "operations" },
      action: "LENDER_CONFIG_APPROVED",
      entityType: "lender",
      entityId: lenderId,
      metadata: {
        approvedBy: approverId,
        proposedBy: pending.proposedBy,
        previousValues: pending.previousValues,
        updatedValues: { baseAprPct: pending.newBaseAprPct, maxLoanAmountMinor: pending.newMaxLoanAmountMinor },
      },
    });

    return updated;
  },

  async reject(lenderId: string, rejectorId: string, reason: string) {
    const lender = await getLenderOrThrow(lenderId);
    const pending = lender.pendingChange;
    if (!pending) {
      throw new AppError(400, "NO_PENDING_CHANGE", "No pending configuration changes found for this lender.");
    }

    const updated = await LenderConfigModel.findOneAndUpdate(
      { lenderId },
      { $unset: { pendingChange: 1 } },
      { new: true }
    ).lean();

    await AuditEventModel.create({
      actor: { userId: rejectorId, role: "operations" },
      action: "LENDER_CONFIG_REJECTED",
      entityType: "lender",
      entityId: lenderId,
      metadata: {
        rejectedBy: rejectorId,
        proposedBy: pending.proposedBy,
        reason,
        previousValues: pending.previousValues,
        proposedValues: {
          newBaseAprPct: pending.newBaseAprPct,
          newMaxLoanAmountMinor: pending.newMaxLoanAmountMinor,
        },
      },
    });

    return {
      lender: updated,
      rejectedChange: {
        proposedBy: pending.proposedBy,
        proposedAt: pending.proposedAt,
        newBaseAprPct: pending.newBaseAprPct,
        newMaxLoanAmountMinor: pending.newMaxLoanAmountMinor,
        previousValues: pending.previousValues,
      },
    };
  },
};
