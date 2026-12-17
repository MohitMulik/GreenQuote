import { NextRequest } from "next/server";
import { z } from "zod";
import { connectDatabase } from "@/server/db";
import { requireAuth, jsonResponse, errorResponse } from "@/server/auth/session";
import { IncentiveProgramModel } from "@/server/modules/incentives/incentive.model";
import { AuditEventModel } from "@/server/modules/admin/audit.model";

const CreateIncentiveSchema = z.object({
  name: z.string().trim().min(2).max(160),
  authorityType: z.enum(["federal", "state", "utility", "municipal"]).default("state"),
  state: z.string().trim().min(2).max(40).default("NATIONAL"),
  utilityProvider: z.string().trim().max(100).optional(),
  rules: z
    .object({
      equipmentCategories: z.array(z.string()).default(["solar_panel", "solar_pv", "inverter"]),
      minSeer2: z.number().optional(),
      minHspf2: z.number().optional(),
      requireColdClimate: z.boolean().optional(),
      incomeQualifiedMaxAmiPct: z.number().optional(),
    })
    .default({ equipmentCategories: ["solar_panel", "solar_pv", "inverter"] }),
  amountStructure: z.object({
    type: z.enum(["fixed", "percentage"]).default("fixed"),
    valueMinor: z.number().int().nonnegative(),
    maxCapMinor: z.number().int().nonnegative().optional(),
  }),
  paymentTiming: z.enum(["instant", "after_installation"]).default("instant"),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  isActive: z.boolean().default(true),
});

export async function GET(req: NextRequest) {
  try {
    requireAuth(req, ["operations"]);
    await connectDatabase();
    const programs = await IncentiveProgramModel.find().sort({ isActive: -1, name: 1 }).lean();
    return jsonResponse({ programs });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = requireAuth(req, ["operations"]);
    await connectDatabase();
    const body = CreateIncentiveSchema.parse(await req.json());

    const program = await IncentiveProgramModel.create({
      ...body,
      state: body.state.toUpperCase(),
      startDate: body.startDate ?? new Date(),
    });

    await AuditEventModel.create({
      actor: { userId: user.userId, role: "operations" },
      action: "INCENTIVE_PROGRAM_CREATED",
      entityType: "incentive_program",
      entityId: program._id.toString(),
      metadata: { name: program.name, state: program.state },
    });

    return jsonResponse({ program }, 201);
  } catch (err) {
    return errorResponse(err);
  }
}
