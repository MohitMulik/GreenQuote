import { NextRequest } from "next/server";
import { connectDatabase } from "@/server/db";
import { requireAuth, jsonResponse, errorResponse } from "@/server/auth/session";
import { lendersService } from "@/server/modules/admin/lenders.service";
import { MilestoneModel } from "@/server/modules/milestones/milestone.model";
import { OfferModel } from "@/server/modules/offers/offer.model";
import { PrequalificationModel } from "@/server/modules/prequal/prequal.model";
import { QuoteModel } from "@/server/modules/quotes/quote.model";
import { ContractorModel } from "@/server/modules/contractors/contractor.model";
import { isRescissionPeriodActive } from "@/server/modules/milestones/rescission";

export async function GET(req: NextRequest) {
  try {
    requireAuth(req, ["lender_user", "operations"]);
    await connectDatabase();

    const url = new URL(req.url);
    const requestedLenderId = url.searchParams.get("lenderId") || "lnd_sbi";

    const lenders = await lendersService.list();
    const activeLender = lenders.find((l) => l.lenderId === requestedLenderId) ?? lenders[0];
    const lenderId = activeLender?.lenderId ?? requestedLenderId;

    const offers = await OfferModel.find({ lenderId, status: "selected" }).lean();
    const offerIds = offers.map((o) => String(o._id));

    const milestones = offerIds.length
      ? await MilestoneModel.find({ loanId: { $in: offerIds } }).sort({ updatedAt: -1 }).lean()
      : await MilestoneModel.find().sort({ updatedAt: -1 }).limit(20).lean();

    const prequalIds = Array.from(new Set(offers.map((o) => String(o.prequalificationId)).filter(Boolean)));
    const prequals = prequalIds.length
      ? await PrequalificationModel.find({ _id: { $in: prequalIds } }).lean()
      : [];
    const quoteIds = Array.from(new Set(prequals.map((p) => String(p.quoteId)).filter(Boolean)));
    const contractorIds = Array.from(new Set(milestones.map((m) => String(m.contractorId)).filter(Boolean)));

    const [quotes, contractors] = await Promise.all([
      quoteIds.length ? QuoteModel.find({ _id: { $in: quoteIds } }).select("_id homeowner options").lean() : [],
      contractorIds.length
        ? ContractorModel.find({ _id: { $in: contractorIds } }).select("_id legalName tradeName").lean()
        : [],
    ]);

    const offerById = new Map(offers.map((o) => [String(o._id), o]));
    const prequalById = new Map(prequals.map((p) => [String(p._id), p]));
    const quoteById = new Map(quotes.map((q) => [String(q._id), q]));
    const contractorById = new Map(contractors.map((c) => [String(c._id), c.tradeName || c.legalName]));

    const nowMs = Date.now();
    const queue = milestones.map((m) => {
      const offer = offerById.get(String(m.loanId));
      const prequal = offer ? prequalById.get(String(offer.prequalificationId)) : undefined;
      const quote = prequal ? quoteById.get(String(prequal.quoteId)) : undefined;
      const selectedOpt = quote?.options?.find((opt: { tier?: string }) => opt.tier === prequal?.selectedTier) ?? quote?.options?.[0];

      const coolingOffActive = isRescissionPeriodActive(m.rescissionPeriodEndsAt);
      const msLeft = m.rescissionPeriodEndsAt ? Math.max(0, new Date(m.rescissionPeriodEndsAt).getTime() - nowMs) : 0;
      const daysRemaining = coolingOffActive ? Math.max(1, Math.ceil(msLeft / (24 * 60 * 60 * 1000))) : 0;

      const status =
        m.status === "payout_released"
          ? "funded"
          : coolingOffActive
            ? "blocked_by_rescission"
            : "pending_lender_review";

      return {
        id: String(m._id),
        loanId: String(m.loanId),
        homeownerName: quote?.homeowner?.fullName || m.homeownerId || "Homeowner",
        contractorName: contractorById.get(String(m.contractorId)) || "Partner Installer",
        systemType: selectedOpt?.title || "Rooftop Solar System",
        milestoneName: m.type === "approval_draw" ? "M1: Approval Draw" : "M2: Commissioning & Net-Meter Sync",
        disbursementAmountCents: m.amountMinor,
        coolingOffStatus: coolingOffActive ? "ACTIVE" : "EXPIRED",
        daysRemaining,
        homeownerConfirmed: Boolean(m.homeownerConfirmedAt) || m.status === "confirmed_by_homeowner" || m.status === "payout_released",
        permitUploaded: (m.evidenceUrls?.length ?? 0) > 0 || m.equipmentVerified,
        status,
      };
    });

    const fundedItems = queue.filter((q) => q.status === "funded");
    const totalDeployedMinor = fundedItems.reduce((sum, q) => sum + q.disbursementAmountCents, 0);

    const rateTiers = (activeLender?.allowedTerms ?? [60, 84, 120]).map((term: number, idx: number) => ({
      id: `tier_${term}`,
      termMonths: term,
      aprPct: Number(((activeLender?.baseAprPct ?? 7.5) + idx * 0.5).toFixed(2)),
      minCibil: (activeLender?.minCreditScore ?? 680) + idx * 20,
      maxDtiPct: Math.max(40, 50 - idx * 4),
      maxLoanAmount: Math.round((activeLender?.maxLoanAmountMinor ?? 100000000) / 100),
      buyDownAllowed: true,
      status: activeLender?.pendingChange ? "pending_peer_approval" : "active",
    }));

    return jsonResponse({
      lenders: lenders.map((l) => ({ lenderId: l.lenderId, name: l.name, baseAprPct: l.baseAprPct })),
      activeLender,
      kpis: {
        capitalDeployedMinor: totalDeployedMinor,
        weightedAvgAprPct: activeLender?.baseAprPct ?? 7.5,
      },
      rateTiers,
      milestones: queue,
      settlementBatches:
        fundedItems.length > 0
          ? [
              {
                batchId: `BTH-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}`,
                settlementDate: `${new Date().toISOString().slice(0, 10)} 17:00 IST`,
                totalDisbursedMinor: totalDeployedMinor,
                loanCount: fundedItems.length,
                achTraceRange: `RBI-ENACH-LIVE-${fundedItems.length}`,
                status: "balanced_matched",
                clearingHouse: "NPCI / eNACH",
              },
            ]
          : [],
    });
  } catch (err) {
    return errorResponse(err);
  }
}
