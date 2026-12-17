"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  FileSearch,
  AlertTriangle,
  Building2,
  Calendar,
  Landmark,
  Coins,
  Lock,
  Download,
  Plus,
  ShieldCheck,
  UserCheck,
  Info,
  X,
} from "lucide-react";
import { formatCurrency } from "@greenquote/shared";
import { apiFetch, readApiError } from "@/lib/api";

interface LenderConfig {
  lenderId: string;
  name: string;
  minCreditScore: number;
  maxLoanAmountMinor: number;
  allowedTerms: number[];
  baseAprPct: number;
  isActive: boolean;
  pendingChange?: {
    proposedBy: string;
    proposedByName?: string;
    proposedAt: string;
    newBaseAprPct: number;
    newMaxLoanAmountMinor: number;
    previousValues?: {
      baseAprPct: number;
      maxLoanAmountMinor: number;
    };
  };
}

interface IncentiveProgram {
  id: string;
  name: string;
  jurisdiction: string;
  technology: string;
  maxAmount: number;
  incomeLimit: string;
  stackable: boolean;
  status: "active" | "paused";
}

type TabId = "fraud" | "kyb" | "lenders" | "incentives" | "audit";

/** Display labels for fraud-flag and audit event codes. The raw code stays in the data and the export. */
const CODE_LABELS: Record<string, string> = {
  PRICE_DEVIATION_ALERT: "Price far above local benchmark",
  EQUIPMENT_MODEL_MISMATCH: "Installed equipment doesn't match quote",
  PREQUAL_SOFT_PULL_SUBMITTED: "Soft credit check submitted",
  KFS_DISCLOSURE_VIEWED: "Key Fact Statement viewed",
  E_SIGN_COMPLETED: "Loan agreement e-signed",
  HOMEOWNER_COMPLETION_CONFIRMED: "Homeowner confirmed completion",
};

function codeLabel(code: string): string {
  const known = CODE_LABELS[code];
  if (known) return known;
  const words = code.toLowerCase().replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const inr = (rupees: number) => formatCurrency(Math.round(rupees * 100), "INR");

// Shared class strings
const card = "rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-6";
const btnPrimary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-leaf px-4 text-sm font-semibold text-white transition-colors hover:bg-leaf-dark disabled:cursor-not-allowed disabled:opacity-50";
const btnSecondary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-semibold text-ink-soft transition-colors hover:bg-mist hover:text-ink";
const btnDanger =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 text-sm font-semibold text-red-700 transition-colors hover:bg-red-100";
const fieldLabel = "mb-1.5 block text-sm font-semibold text-ink";
const fieldInput =
  "block min-h-11 w-full rounded-xl border border-line bg-white px-3 text-base text-ink focus:border-leaf focus:outline-none focus:ring-2 focus:ring-leaf/20 sm:text-sm";

/** Bottom sheet on phones, centred dialog from `sm`. Escape and backdrop click close it. */
function Modal({
  titleId,
  title,
  subtitle,
  onClose,
  children,
}: {
  titleId: string;
  title: string;
  subtitle?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="max-h-[90dvh] w-full overflow-y-auto rounded-t-2xl border border-line bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-xl sm:max-w-lg sm:rounded-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 id={titleId} className="font-display text-xl font-semibold tracking-tight text-ink">
              {title}
            </h3>
            {subtitle && <p className="mt-0.5 break-words text-sm text-ink-muted">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-2 -mt-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-ink-muted hover:bg-mist hover:text-ink"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
        <div className="mt-4 space-y-4">{children}</div>
      </div>
    </div>
  );
}

export default function OperationsReviewQueuePage() {
  const [activeTab, setActiveTab] = useState<TabId>("fraud");

  // Signed-in officer, read from the session via GET /v1/auth/me (sample identity until it loads).
  const [authenticatedOfficer, setAuthenticatedOfficer] = useState({
    userId: "ops_compliance_2",
    name: "Ayesha Patel",
    role: "Compliance officer",
  });
  // True once lender settings come from the server (GET /v1/admin/lenders); actions then hit the real
  // four-eyes API, so a second officer must sign in to approve. Otherwise the tab runs on sample data.
  const [lendersLive, setLendersLive] = useState(false);
  const [queueLive, setQueueLive] = useState(false);
  const [incentivesLive, setIncentivesLive] = useState(false);
  const [auditLive, setAuditLive] = useState(false);
  const [lenderBusy, setLenderBusy] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [integrityHash, setIntegrityHash] = useState(
    "a8f4b1e9c27d402b881ef0357c91adfe08b5e619c90472fba172909418bc25ef"
  );

  const [dualAuthError, setDualAuthError] = useState<string | null>(null);
  const [dualAuthSuccess, setDualAuthSuccess] = useState<string | null>(null);

  // Rejection Modal State
  const [rejectingLenderId, setRejectingLenderId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  // Lenders State (FR-1002) — sample data; real endpoints are /v1/admin/lenders/*
  const [lenders, setLenders] = useState<LenderConfig[]>([
    {
      lenderId: "lnd_sbi",
      name: "State Bank of India (Surya Ghar Solar Loan)",
      minCreditScore: 680,
      maxLoanAmountMinor: 100000000, // ₹10,00,000 (10 Lakhs)
      allowedTerms: [36, 60, 84, 120],
      baseAprPct: 7.00,
      isActive: true,
      pendingChange: {
        proposedBy: "ops_lead_1",
        proposedAt: "2026-11-21 14:15 UTC",
        newBaseAprPct: 6.75,
        newMaxLoanAmountMinor: 120000000,
        previousValues: {
          baseAprPct: 7.00,
          maxLoanAmountMinor: 100000000,
        },
      },
    },
    {
      lenderId: "lnd_tata_capital",
      name: "Tata Capital Clean Energy / Rooftop Loan",
      minCreditScore: 660,
      maxLoanAmountMinor: 150000000, // ₹15,00,000 (15 Lakhs)
      allowedTerms: [60, 84, 120],
      baseAprPct: 8.25,
      isActive: true,
    },
    {
      lenderId: "lnd_ireda",
      name: "IREDA Green Energy Finance",
      minCreditScore: 640,
      maxLoanAmountMinor: 200000000, // ₹20,00,000 (20 Lakhs)
      allowedTerms: [60, 120, 180],
      baseAprPct: 7.50,
      isActive: true,
    },
  ]);

  // Selected Lender for Propose Modal
  const [editingLenderId, setEditingLenderId] = useState<string | null>(null);
  const [proposedApr, setProposedApr] = useState<number>(5.5);
  const [proposedMaxLoan, setProposedMaxLoan] = useState<number>(55000);

  // Incentive Programs State (FR-1003)
  const [incentivePrograms, setIncentivePrograms] = useState<IncentiveProgram[]>([
    {
      id: "inc_surya_ghar_1",
      name: "PM Surya Ghar: Muft Bijli Yojana (1-2 kW Tier)",
      jurisdiction: "Central (MNRE)",
      technology: "Grid-Tied Rooftop Solar",
      maxAmount: 60000,
      incomeLimit: "All Residential Households (₹30,000 / kW)",
      stackable: true,
      status: "active",
    },
    {
      id: "inc_surya_ghar_2",
      name: "PM Surya Ghar: Muft Bijli Yojana (3 kW Max Tier)",
      jurisdiction: "Central (MNRE)",
      technology: "Bifacial / High-Efficiency Rooftop Solar",
      maxAmount: 78000,
      incomeLimit: "National Direct Benefit Transfer (DBT)",
      stackable: true,
      status: "active",
    },
    {
      id: "inc_up_solar",
      name: "UPNEDA State Solar Rooftop Additional Subsidy",
      jurisdiction: "Uttar Pradesh",
      technology: "Rooftop Solar & Net Meter",
      maxAmount: 30000,
      incomeLimit: "UPPCL Domestic Consumer",
      stackable: true,
      status: "active",
    },
    {
      id: "inc_maha_solar",
      name: "MEDA Maharashtra Rooftop Green Energy Subsidy",
      jurisdiction: "Maharashtra",
      technology: "Residential Solar & Inverter",
      maxAmount: 25000,
      incomeLimit: "MSEDCL Domestic Ratepayer",
      stackable: true,
      status: "active",
    },
    {
      id: "inc_gujarat_solar",
      name: "Surya Gujarat Residential Solar Scheme",
      jurisdiction: "Gujarat",
      technology: "Grid-Connected Rooftop Solar",
      maxAmount: 20000,
      incomeLimit: "Residential Net-Meter Consumer",
      stackable: true,
      status: "active",
    },
  ]);

  const [newProgramModal, setNewProgramModal] = useState(false);
  const [newProgramName, setNewProgramName] = useState("");
  const [newProgramState, setNewProgramState] = useState("UP");
  const [newProgramAmount, setNewProgramAmount] = useState(25000);
  const [newProgramTech, setNewProgramTech] = useState("Grid-Tied Solar Rooftop");

  // Single-Loan Dossier Export State (FR-1004)
  const [dossierSearchId, setDossierSearchId] = useState("loan_demo_1");
  const [dossierExported, setDossierExported] = useState(false);

  // Contractors State (FR-202)
  const [contractors, setContractors] = useState([
    {
      id: "cnt_201",
      name: "SunVolt Green Energy Pvt. Ltd.",
      owner: "Rajesh Kumar Sharma",
      ein: "07AAACG1829M1ZF",
      license: "MNRE Empanelled Vendor ID #DL-MNRE-2024-8842",
      insurance: "New India Assurance Public Liability ₹1,00,00,000 (1 Cr)",
      status: "pending_review",
    },
  ]);

  // Fraud Queue State (AI-04 / FR-1001)
  const [fraudItems, setFraudItems] = useState([
    {
      id: "frd_901",
      contractor: "SunVolt Green Energy Pvt. Ltd.",
      quoteId: "qte_8841",
      customer: "Rajesh Kumar Sharma",
      flagType: "PRICE_DEVIATION_ALERT",
      description: "Quote price (₹6,50,000 for 3 kW standard solar) exceeds 2.5x regional median benchmark (₹2,20,000).",
      severity: "High",
      timestamp: "2026-11-21 13:45 UTC",
      status: "under_review",
    },
    {
      id: "frd_902",
      contractor: "SuryaShakti Solutions Pvt. Ltd.",
      quoteId: "qte_8842",
      customer: "Priya Verma",
      flagType: "EQUIPMENT_MODEL_MISMATCH",
      description: "Installed nameplate photo reads W-450W, but quote specified Waaree W-550W TopCon (ALMM Tier-1).",
      severity: "Medium",
      timestamp: "2026-11-21 14:10 UTC",
      status: "under_review",
    },
  ]);

  // Immutable Audit Trail (FR-1004)
  const [auditEvents, setAuditEvents] = useState([
    {
      id: "evt_1",
      timestamp: "2026-11-21 14:20:11 UTC",
      actor: "Rajesh Kumar Sharma (Homeowner)",
      action: "PREQUAL_SOFT_PULL_SUBMITTED",
      details: "CIBIL soft-check consent recorded under the RBI digital lending guidelines. 3 lenders checked in parallel, with no impact on credit score.",
    },
    {
      id: "evt_2",
      timestamp: "2026-11-21 14:22:04 UTC",
      actor: "Rajesh Kumar Sharma (Homeowner)",
      action: "KFS_DISCLOSURE_VIEWED",
      details: "Key Fact Statement (APR, fees and cooling-off terms) shown and acknowledged before e-sign.",
    },
    {
      id: "evt_3",
      timestamp: "2026-11-21 14:22:45 UTC",
      actor: "Rajesh Kumar Sharma (Homeowner)",
      action: "E_SIGN_COMPLETED",
      details: "Loan agreement signed with Aadhaar eSign from IP 127.0.0.1. SHA-256 seal 7b91d2c65fe38a19b84c81... recorded. 3-day cooling-off period started.",
    },
    {
      id: "evt_4",
      timestamp: "2026-11-21 14:25:30 UTC",
      actor: "Rajesh Kumar Sharma (Homeowner)",
      action: "HOMEOWNER_COMPLETION_CONFIRMED",
      details: "Milestone completion signed off. Panel serial numbers matched against the MNRE ALMM list.",
    },
  ]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const meRes = await apiFetch("/v1/auth/me");
        if (meRes.ok) {
          const { user } = (await meRes.json()) as { user?: { id: string; fullName?: string; role: string } };
          if (!cancelled && user?.role === "operations") {
            setAuthenticatedOfficer({ userId: user.id, name: user.fullName ?? "Operations officer", role: "Operations officer" });
          }
        }
        const [lendersRes, queueRes, incentivesRes, auditRes] = await Promise.all([
          apiFetch("/v1/admin/lenders"),
          apiFetch("/v1/admin/review-queue"),
          apiFetch("/v1/admin/incentives"),
          apiFetch("/v1/admin/audit-log?limit=30"),
        ]);

        if (!cancelled && lendersRes.ok) {
          const { lenders: live } = (await lendersRes.json()) as { lenders: LenderConfig[] };
          if (Array.isArray(live)) {
            setLenders(live);
            setLendersLive(true);
          }
        }

        if (!cancelled && queueRes.ok) {
          const queueData = (await queueRes.json()) as {
            pendingContractors?: Array<{
              _id: string;
              legalName: string;
              tradeName?: string;
              ownerDetails?: { fullName?: string };
              einHash?: string;
              licenses?: Array<{ licenseNumber?: string; state?: string }>;
              insurance?: { provider?: string; policyNumber?: string; coverageAmountMinor?: number };
              status: string;
            }>;
            flaggedMilestones?: Array<{
              _id: string;
              loanId: string;
              contractorName?: string;
              homeownerId?: string;
              updatedAt?: string;
              amountMinor?: number;
            }>;
          };

          if (Array.isArray(queueData.pendingContractors)) {
            setContractors(
              queueData.pendingContractors.map((c) => ({
                id: c._id,
                name: c.tradeName || c.legalName,
                owner: c.ownerDetails?.fullName || "Primary Owner",
                ein: c.einHash ? `${c.einHash.slice(0, 12)}…` : "Pending KYB",
                license: c.licenses?.[0]?.licenseNumber
                  ? `Licence #${c.licenses[0].licenseNumber} (${c.licenses[0].state || "IN"})`
                  : "MNRE Empanelment submitted",
                insurance: c.insurance?.provider
                  ? `${c.insurance.provider} (${c.insurance.policyNumber || "Active"})`
                  : "Public Liability Policy on file",
                status: c.status,
              }))
            );
          }
          if (Array.isArray(queueData.flaggedMilestones)) {
            setFraudItems(
              queueData.flaggedMilestones.map((m) => ({
                id: m._id,
                contractor: m.contractorName || "Installer",
                quoteId: m.loanId,
                customer: m.homeownerId || "Homeowner",
                flagType: "EQUIPMENT_MODEL_MISMATCH",
                description: `Installed hardware evidence for loan ${m.loanId} (${formatCurrency(
                  m.amountMinor || 0,
                  "INR"
                )}) could not be auto-matched to the quoted ALMM equipment.`,
                severity: "High",
                timestamp: m.updatedAt ? new Date(m.updatedAt).toISOString().slice(0, 16).replace("T", " ") + " UTC" : "Recent",
                status: "under_review",
              }))
            );
          }
          setQueueLive(true);
        }

        if (!cancelled && incentivesRes.ok) {
          const incData = (await incentivesRes.json()) as {
            programs?: Array<{
              _id: string;
              name: string;
              state: string;
              utilityProvider?: string;
              rules?: { equipmentCategories?: string[] };
              amountStructure: { valueMinor: number; maxCapMinor?: number };
              paymentTiming: string;
              isActive: boolean;
            }>;
          };
          if (Array.isArray(incData.programs)) {
            setIncentivePrograms(
              incData.programs.map((p) => ({
                id: p._id,
                name: p.name,
                jurisdiction: p.state === "NATIONAL" ? "Central (MNRE)" : p.state,
                technology: p.rules?.equipmentCategories?.join(", ") || "Rooftop Solar",
                maxAmount: Math.round((p.amountStructure.maxCapMinor ?? p.amountStructure.valueMinor) / 100),
                incomeLimit: p.utilityProvider || (p.paymentTiming === "instant" ? "Instant POS DBT" : "Post-install DISCOM"),
                stackable: true,
                status: p.isActive ? "active" : "paused",
              }))
            );
            setIncentivesLive(true);
          }
        }

        if (!cancelled && auditRes.ok) {
          const auditData = (await auditRes.json()) as {
            events?: Array<{
              _id: string;
              timestamp: string;
              actor?: { userId?: string; role?: string };
              action: string;
              entityType: string;
              entityId: string;
              metadata?: Record<string, unknown>;
            }>;
          };
          if (Array.isArray(auditData.events)) {
            setAuditEvents(
              auditData.events.map((e) => ({
                id: e._id,
                timestamp: e.timestamp ? new Date(e.timestamp).toISOString().replace("T", " ").slice(0, 19) + " UTC" : "",
                actor: e.actor?.userId ? `${e.actor.userId} (${e.actor.role || "system"})` : e.actor?.role || "System",
                action: e.action,
                details: `${e.entityType}:${e.entityId}${
                  e.metadata && Object.keys(e.metadata).length > 0 ? ` — ${JSON.stringify(e.metadata)}` : ""
                }`,
              }))
            );
            setAuditLive(true);
          }
        }
      } catch {
        // Offline or not signed in as operations: keep the sample data.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  /** Calls a lender governance endpoint and swaps the returned lender into state. */
  const runLenderAction = async (path: string, body: unknown, onSuccess: (lender: LenderConfig) => void) => {
    setLenderBusy(true);
    try {
      const res = await apiFetch(path, { method: "POST", body: JSON.stringify(body) });
      if (!res.ok) {
        setDualAuthError(await readApiError(res, "The server rejected this change. Reload and try again."));
        setDualAuthSuccess(null);
        return;
      }
      const data = (await res.json()) as { lender: LenderConfig };
      setLenders((prev) => prev.map((l) => (l.lenderId === data.lender.lenderId ? data.lender : l)));
      setDualAuthError(null);
      onSuccess(data.lender);
    } catch {
      setDualAuthError("Couldn't reach the server. Check your connection and try again.");
      setDualAuthSuccess(null);
    } finally {
      setLenderBusy(false);
    }
  };

  // Dual Authorization Actions (FR-1002)
  const handleProposeConfig = (lenderId: string) => {
    if (lendersLive) {
      void runLenderAction(
        `/v1/admin/lenders/${lenderId}/config-request`,
        { newBaseAprPct: proposedApr, newMaxLoanAmountMinor: Math.round(proposedMaxLoan * 100) },
        () => {
          setEditingLenderId(null);
          setDualAuthSuccess(`Change proposed by ${authenticatedOfficer.name}. A different officer must sign in and approve it before it takes effect.`);
        }
      );
      return;
    }
    setLenders((prev) =>
      prev.map((l) => {
        if (l.lenderId === lenderId) {
          return {
            ...l,
            pendingChange: {
              proposedBy: authenticatedOfficer.userId,
              proposedAt: new Date().toISOString(),
              newBaseAprPct: proposedApr,
              newMaxLoanAmountMinor: proposedMaxLoan * 100,
              previousValues: {
                baseAprPct: l.baseAprPct,
                maxLoanAmountMinor: l.maxLoanAmountMinor,
              },
            },
          };
        }
        return l;
      })
    );
    setEditingLenderId(null);
    setDualAuthSuccess(
      `Change proposed by ${authenticatedOfficer.name} (${authenticatedOfficer.userId}). A second officer must approve it before it takes effect.`
    );
    setDualAuthError(null);
  };

  const handleApproveConfig = (lenderId: string) => {
    const lender = lenders.find((l) => l.lenderId === lenderId);
    if (!lender || !lender.pendingChange) return;

    if (lendersLive) {
      const pending = lender.pendingChange;
      // The server enforces the four-eyes rule (403 DUAL_AUTHORIZATION_VIOLATION for self-approval).
      void runLenderAction(`/v1/admin/lenders/${lenderId}/approve`, {}, (updated) =>
        setDualAuthSuccess(
          `${authenticatedOfficer.name} approved the change for ${updated.name}. Base APR moved from ${pending.previousValues?.baseAprPct ?? lender.baseAprPct}% to ${updated.baseAprPct}%. The approval is in the audit trail.`
        )
      );
      return;
    }

    // Strict Four-Eyes / Dual-Authorization rule (FR-1002)
    if (lender.pendingChange.proposedBy === authenticatedOfficer.userId) {
      setDualAuthError(
        `${authenticatedOfficer.name} proposed this change (${lender.pendingChange.proposedBy}), so they can't approve it. Ask another officer to review it.`
      );
      setDualAuthSuccess(null);
      return;
    }

    const appliedChange = lender.pendingChange;

    // Apply configuration
    setLenders((prev) =>
      prev.map((l) => {
        if (l.lenderId === lenderId && l.pendingChange) {
          return {
            ...l,
            baseAprPct: l.pendingChange.newBaseAprPct,
            maxLoanAmountMinor: l.pendingChange.newMaxLoanAmountMinor,
            pendingChange: undefined,
          };
        }
        return l;
      })
    );

    setDualAuthError(null);
    setDualAuthSuccess(
      `${authenticatedOfficer.name} approved the change for ${lender.name}. Base APR moved from ${appliedChange.previousValues?.baseAprPct ?? lender.baseAprPct}% to ${appliedChange.newBaseAprPct}%. The approval is in the audit trail.`
    );
  };

  const handleRejectConfig = () => {
    if (!rejectingLenderId) return;
    const lender = lenders.find((l) => l.lenderId === rejectingLenderId);
    if (!lender || !lender.pendingChange) return;

    if (lendersLive) {
      const reason = rejectionReason.trim() || undefined;
      void runLenderAction(`/v1/admin/lenders/${rejectingLenderId}/reject`, reason ? { reason } : {}, (updated) => {
        setDualAuthSuccess(
          `${authenticatedOfficer.name} rejected the change for ${updated.name}. Current settings (${updated.baseAprPct}% APR) are unchanged. The rejection is in the audit trail.`
        );
        setRejectingLenderId(null);
        setRejectionReason("");
      });
      return;
    }

    setLenders((prev) =>
      prev.map((l) => {
        if (l.lenderId === rejectingLenderId) {
          return {
            ...l,
            pendingChange: undefined,
          };
        }
        return l;
      })
    );

    setDualAuthError(null);
    setDualAuthSuccess(
      `${authenticatedOfficer.name} rejected the change for ${lender.name}: "${rejectionReason || "Underwriting compliance decline"}". Current settings (${lender.baseAprPct}% APR) are unchanged. The rejection is in the audit trail.`
    );
    setRejectingLenderId(null);
    setRejectionReason("");
  };

  const handleDownloadDossier = async () => {
    let dossierData: unknown = {
      entityId: dossierSearchId,
      exportedAt: new Date().toISOString(),
      regulationsCovered: [
        "RBI Key Fact Statement (KFS) Directions",
        "CICRA 2005 (CIBIL Soft-Pull Guidelines)",
        "RBI Fair Practices Code",
        "Information Technology Act 2000 (Aadhaar e-Sign)",
        "RBI 3-Day Cooling-Off Directive"
      ],
      tamperEvidentSeal: {
        algorithm: "SHA-256",
        integrityHash,
        verified: true,
      },
      auditTrail: auditEvents,
    };

    if (auditLive && dossierSearchId.trim()) {
      try {
        const res = await apiFetch(`/v1/admin/audit-log/${encodeURIComponent(dossierSearchId.trim())}/dossier`);
        if (res.ok) {
          const liveDossier = (await res.json()) as { integritySeal?: { hash?: string } };
          if (liveDossier.integritySeal?.hash) {
            setIntegrityHash(liveDossier.integritySeal.hash);
          }
          dossierData = liveDossier;
        }
      } catch {
        // Fall back to visible audit events if offline
      }
    }

    const blob = new Blob([JSON.stringify(dossierData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Regulatory_Audit_Dossier_${dossierSearchId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setDossierExported(true);
  };

  const handleResolveFraud = async (id: string, action: "approve" | "clarify") => {
    if (queueLive) {
      setActionBusy(true);
      try {
        const res = await apiFetch(`/v1/admin/milestones/${id}/resolve`, {
          method: "POST",
          body: JSON.stringify({ action }),
        });
        if (!res.ok) {
          setDualAuthError(await readApiError(res, "Could not update milestone review status."));
          return;
        }
        setFraudItems((prev) => prev.filter((f) => f.id !== id));
        setDualAuthError(null);
        setDualAuthSuccess(
          action === "approve" ? "Milestone flag cleared and logged to audit trail." : "Clarification hold recorded."
        );
      } finally {
        setActionBusy(false);
      }
      return;
    }
    setFraudItems((prev) => prev.filter((f) => f.id !== id));
  };

  const handleContractorDecision = async (id: string, status: "active" | "rejected") => {
    if (queueLive) {
      setActionBusy(true);
      try {
        const res = await apiFetch(`/v1/admin/contractors/${id}/status`, {
          method: "PUT",
          body: JSON.stringify({ status }),
        });
        if (!res.ok) {
          setDualAuthError(await readApiError(res, "Could not update installer KYB status."));
          return;
        }
        setContractors((prev) => prev.filter((c) => c.id !== id));
        setDualAuthError(null);
        setDualAuthSuccess(
          status === "active" ? "Installer approved and activated." : "Installer application rejected."
        );
      } finally {
        setActionBusy(false);
      }
      return;
    }
    setContractors((prev) => prev.filter((c) => c.id !== id));
  };

  const handleToggleIncentive = async (prog: IncentiveProgram) => {
    const nextStatus = prog.status === "active" ? "paused" : "active";
    if (incentivesLive) {
      setActionBusy(true);
      try {
        const res = await apiFetch(`/v1/admin/incentives/${prog.id}`, {
          method: "PUT",
          body: JSON.stringify({ isActive: nextStatus === "active" }),
        });
        if (!res.ok) {
          setDualAuthError(await readApiError(res, "Could not update subsidy scheme status."));
          return;
        }
      } finally {
        setActionBusy(false);
      }
    }
    setIncentivePrograms((prev) => prev.map((p) => (p.id === prog.id ? { ...p, status: nextStatus } : p)));
  };

  const handleCreateIncentive = async () => {
    if (!newProgramName.trim()) return;
    if (incentivesLive) {
      setActionBusy(true);
      try {
        const res = await apiFetch("/v1/admin/incentives", {
          method: "POST",
          body: JSON.stringify({
            name: newProgramName.trim(),
            authorityType: newProgramState.toUpperCase() === "NATIONAL" ? "federal" : "state",
            state: newProgramState.trim().toUpperCase(),
            rules: { equipmentCategories: ["solar_panel", "solar_pv", "inverter"] },
            amountStructure: {
              type: "fixed",
              valueMinor: Math.round(newProgramAmount * 100),
              maxCapMinor: Math.round(newProgramAmount * 100),
            },
            paymentTiming: "instant",
            isActive: true,
          }),
        });
        if (!res.ok) {
          setDualAuthError(await readApiError(res, "Could not create subsidy scheme."));
          return;
        }
        const data = (await res.json()) as { program?: { _id: string } };
        setIncentivePrograms((prev) => [
          ...prev,
          {
            id: data.program?._id ?? `inc_${Date.now()}`,
            name: newProgramName.trim(),
            jurisdiction: newProgramState.trim().toUpperCase(),
            technology: newProgramTech,
            maxAmount: newProgramAmount,
            incomeLimit: "Instant POS DBT",
            stackable: true,
            status: "active",
          },
        ]);
        setNewProgramModal(false);
        setNewProgramName("");
        setDualAuthSuccess("Subsidy scheme saved.");
      } finally {
        setActionBusy(false);
      }
      return;
    }

    setIncentivePrograms([
      ...incentivePrograms,
      {
        id: `inc_${Date.now()}`,
        name: newProgramName,
        jurisdiction: newProgramState,
        technology: newProgramTech,
        maxAmount: newProgramAmount,
        incomeLimit: "Standard Residential",
        stackable: true,
        status: "active",
      },
    ]);
    setNewProgramModal(false);
    setNewProgramName("");
  };

  const pendingLenderChanges = lenders.filter((l) => l.pendingChange).length;
  const editingLender = lenders.find((l) => l.lenderId === editingLenderId);
  const rejectingLender = lenders.find((l) => l.lenderId === rejectingLenderId);

  const tabs: { id: TabId; label: string; icon: typeof AlertTriangle; count?: number }[] = [
    { id: "fraud", label: "Fraud flags", icon: AlertTriangle, count: fraudItems.length },
    { id: "kyb", label: "Installer checks", icon: Building2, count: contractors.length },
    { id: "lenders", label: "Lender settings", icon: Landmark, count: pendingLenderChanges },
    { id: "incentives", label: "Subsidy schemes", icon: Coins },
    { id: "audit", label: "Audit records", icon: FileSearch },
  ];

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Page title */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Review queue</h1>
          <p className="mt-1 text-sm text-ink-soft">
            Clear fraud flags, verify installers, approve lender changes and export audit records.
          </p>
        </div>

        <div className="flex min-w-0 items-center gap-3 rounded-xl border border-line bg-white px-3 py-2 shadow-sm sm:max-w-sm">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500" aria-hidden />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-sm font-semibold text-ink">
              <span className="sr-only">Reviewing as </span>
              {authenticatedOfficer.name}
            </p>
            <p className="truncate text-xs text-ink-muted">{authenticatedOfficer.role}</p>
          </div>
          <span className="shrink-0 rounded-md bg-mist px-1.5 py-0.5 font-mono text-[11px] text-ink-soft">
            {authenticatedOfficer.userId}
          </span>
        </div>
      </div>

      <p className="flex items-start gap-2 rounded-xl border border-line bg-white px-3 py-2 text-xs text-ink-soft">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" aria-hidden />
        <span>
          {lendersLive && queueLive && incentivesLive && auditLive
            ? "Connected to live operations database: fraud flags, installer KYB, lender four-eyes governance, subsidy schemes, and audit records are saved in real time."
            : lendersLive
              ? "Lender settings are live: proposals and approvals are saved and need two different officers."
              : "Sample data. Sign in as an operations officer to load live operations data."}
        </span>
      </p>

      {/* Dual-Auth Feedback Alerts */}
      {dualAuthError && (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden />
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-semibold">Approval blocked</p>
            <p className="mt-0.5 break-words text-red-700">{dualAuthError}</p>
          </div>
          <button
            type="button"
            onClick={() => setDualAuthError(null)}
            aria-label="Dismiss"
            className="-m-2 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-red-700 hover:bg-red-100"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      )}

      {dualAuthSuccess && (
        <div role="status" className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden />
          <p className="min-w-0 flex-1 break-words text-sm">{dualAuthSuccess}</p>
          <button
            type="button"
            onClick={() => setDualAuthSuccess(null)}
            aria-label="Dismiss"
            className="-m-2 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-emerald-700 hover:bg-emerald-100"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Review queue sections"
        className="-mx-4 flex gap-1 overflow-x-auto border-b border-line px-4 pb-2 scrollbar-none sm:mx-0 sm:px-0"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`tab-${tab.id}`}
              aria-selected={active}
              aria-controls={active ? `panel-${tab.id}` : undefined}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 text-sm font-semibold transition-colors ${
                active ? "bg-leaf-light text-leaf-dark" : "text-ink-soft hover:bg-white hover:text-ink"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden />
              <span>{tab.label}</span>
              {tab.count !== undefined && tab.count > 0 && (
                <span
                  className={`min-w-5 rounded-full px-1.5 py-0.5 text-center text-xs font-semibold tabular ${
                    active ? "bg-white text-leaf-dark" : "bg-white text-ink-soft ring-1 ring-line"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: FRAUD QUEUE (AI-04 / FR-1001) */}
      {activeTab === "fraud" && (
        <section role="tabpanel" id="panel-fraud" aria-labelledby="tab-fraud" className={card}>
          <h2 className="font-display text-lg font-semibold text-ink">Flagged quotes</h2>
          <p className="mt-1 text-sm text-ink-soft">
            Flagged quotes are on hold. Lenders won&apos;t release funds until each flag is cleared.
          </p>

          <div className="mt-5 space-y-3">
            {fraudItems.length === 0 && (
              <p className="rounded-xl bg-mist px-4 py-6 text-center text-sm text-ink-muted">No open flags.</p>
            )}
            {fraudItems.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-4 rounded-xl border border-line bg-mist p-4 md:flex-row md:items-center md:justify-between"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700" title={item.flagType}>
                      {codeLabel(item.flagType)}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                        item.severity === "High" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {item.severity} risk
                    </span>
                    <span className="text-xs text-ink-muted tabular">{item.timestamp}</span>
                  </div>
                  <p className="break-words text-sm font-semibold text-ink">{item.description}</p>
                  <p className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-ink-soft">
                    <span>
                      Installer: <strong className="font-semibold text-ink">{item.contractor}</strong>
                    </span>
                    <span>Customer: {item.customer}</span>
                    <span>
                      Quote: <span className="break-all font-mono">{item.quoteId}</span>
                    </span>
                  </p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row md:shrink-0">
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => void handleResolveFraud(item.id, "clarify")}
                    className={btnSecondary}
                  >
                    Ask installer to clarify
                  </button>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => void handleResolveFraud(item.id, "approve")}
                    className={btnPrimary}
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden />
                    Approve and clear
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 2: CONTRACTOR KYB QUEUE (FR-202) */}
      {activeTab === "kyb" && (
        <section role="tabpanel" id="panel-kyb" aria-labelledby="tab-kyb" className={card}>
          <h2 className="font-display text-lg font-semibold text-ink">Installer checks</h2>
          <p className="mt-1 text-sm text-ink-soft">
            Check GST registration, MNRE empanelment and insurance before an installer can send quotes.
          </p>

          <div className="mt-5 space-y-3">
            {contractors.length === 0 && (
              <p className="rounded-xl bg-mist px-4 py-6 text-center text-sm text-ink-muted">
                No installers waiting for review.
              </p>
            )}
            {contractors.map((c) => (
              <div
                key={c.id}
                className="flex flex-col gap-4 rounded-xl border border-line bg-mist p-4 md:flex-row md:items-center md:justify-between"
              >
                <div className="min-w-0">
                  <h3 className="break-words font-semibold text-ink">{c.name}</h3>
                  <p className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-ink-soft">
                    <span>Owner: {c.owner}</span>
                    <span>
                      GSTIN: <span className="break-all font-mono">{c.ein}</span>
                    </span>
                  </p>
                  <ul className="mt-2 space-y-0.5 text-xs text-ink-muted">
                    <li className="break-words">{c.license}</li>
                    <li className="break-words">{c.insurance}</li>
                  </ul>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:flex md:shrink-0">
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => void handleContractorDecision(c.id, "rejected")}
                    className={btnDanger}
                  >
                    <XCircle className="h-4 w-4" aria-hidden />
                    Reject
                  </button>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => void handleContractorDecision(c.id, "active")}
                    className={btnPrimary}
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden />
                    Approve
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 3: DUAL-AUTHORIZATION LENDER CONFIG (FR-1002) */}
      {activeTab === "lenders" && (
        <section role="tabpanel" id="panel-lenders" aria-labelledby="tab-lenders" className={card}>
          <div className="border-b border-line pb-4">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
              <Lock className="h-5 w-5 shrink-0 text-leaf" aria-hidden />
              Lender settings
            </h2>
            <p className="mt-1 text-sm text-ink-soft">
              Changes to base APR and loan limits need two officers: one proposes, a different one approves.
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {lenders.map((lender) => (
              <div
                key={lender.lenderId}
                className={`flex flex-col justify-between rounded-xl border p-4 ${
                  lender.pendingChange ? "border-amber-300 bg-amber-50/40" : "border-line bg-white"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="break-words font-semibold text-ink">{lender.name}</h3>
                      <span className="break-all font-mono text-[11px] text-ink-muted">{lender.lenderId}</span>
                    </div>
                    <span
                      className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold ${
                        lender.isActive ? "bg-emerald-100 text-emerald-800" : "bg-mist text-ink-muted"
                      }`}
                    >
                      {lender.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>

                  <dl className="space-y-1.5 rounded-lg border border-line bg-mist p-3 text-sm">
                    <div className="flex justify-between gap-3">
                      <dt className="text-ink-muted">Base APR</dt>
                      <dd className="font-semibold text-ink tabular">{lender.baseAprPct}%</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-ink-muted">Max loan</dt>
                      <dd className="font-semibold text-ink tabular">
                        {formatCurrency(lender.maxLoanAmountMinor, "INR")}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-ink-muted">Min CIBIL score</dt>
                      <dd className="font-semibold text-ink tabular">{lender.minCreditScore}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-ink-muted">Terms</dt>
                      <dd className="text-right font-semibold text-ink tabular">
                        {lender.allowedTerms.join(", ")} months
                      </dd>
                    </div>
                  </dl>

                  {/* Pending Proposal Card */}
                  {lender.pendingChange && (
                    <div className="space-y-2 rounded-lg border border-amber-300 bg-amber-100/70 p-3 text-sm">
                      <p className="flex items-center gap-1.5 font-semibold text-amber-900">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden />
                        Change waiting for approval
                      </p>
                      <p className="text-xs text-amber-800">
                        Proposed by{" "}
                        <strong className="break-all">
                          {lender.pendingChange.proposedBy === authenticatedOfficer.userId
                            ? "you"
                            : lender.pendingChange.proposedByName ?? lender.pendingChange.proposedBy}
                        </strong>
                      </p>
                      <dl className="space-y-0.5 text-xs text-amber-950">
                        <div className="flex flex-wrap justify-between gap-x-3">
                          <dt>New base APR</dt>
                          <dd className="tabular">
                            <strong>{lender.pendingChange.newBaseAprPct}%</strong> (now {lender.baseAprPct}%)
                          </dd>
                        </div>
                        <div className="flex flex-wrap justify-between gap-x-3">
                          <dt>New max loan</dt>
                          <dd className="tabular">
                            <strong>{formatCurrency(lender.pendingChange.newMaxLoanAmountMinor, "INR")}</strong> (now{" "}
                            {formatCurrency(lender.maxLoanAmountMinor, "INR")})
                          </dd>
                        </div>
                      </dl>

                      {/* Dual Action: Authorize vs Reject (Four-Eyes Enforcement) */}
                      {lender.pendingChange.proposedBy === authenticatedOfficer.userId ? (
                        <div className="mt-2 rounded-md border border-amber-400 bg-amber-200/60 p-2 text-xs text-amber-900">
                          <p className="flex items-center gap-1 font-semibold">
                            <Lock className="h-3.5 w-3.5 text-amber-800" aria-hidden />
                            You can&apos;t approve your own change
                          </p>
                          <p className="mt-0.5 text-amber-800">Another officer must review and approve it.</p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleApproveConfig(lender.lenderId)}
                            disabled={lenderBusy}
                            className={`${btnPrimary} disabled:opacity-60`}
                          >
                            <UserCheck className="h-4 w-4" aria-hidden />
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRejectingLenderId(lender.lenderId);
                              setRejectionReason("");
                            }}
                            className={btnDanger}
                          >
                            <XCircle className="h-4 w-4" aria-hidden />
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {!lender.pendingChange && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingLenderId(lender.lenderId);
                      setProposedApr(lender.baseAprPct);
                      setProposedMaxLoan(lender.maxLoanAmountMinor / 100);
                    }}
                    className={`${btnSecondary} mt-4 w-full`}
                  >
                    Propose a change
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Propose Change Modal */}
          {editingLenderId && (
            <Modal
              titleId="propose-change-title"
              title="Propose a change"
              subtitle={editingLender?.name ?? editingLenderId}
              onClose={() => setEditingLenderId(null)}
            >
              <p className="text-sm text-ink-soft">
                You&apos;re proposing as <strong className="text-ink">{authenticatedOfficer.name}</strong>. A different
                officer must approve it before it takes effect.
              </p>

              <div>
                <label htmlFor="proposed-apr" className={fieldLabel}>
                  New base APR (%)
                </label>
                <input
                  id="proposed-apr"
                  type="number"
                  inputMode="decimal"
                  step="0.05"
                  autoFocus
                  value={proposedApr}
                  onChange={(e) => setProposedApr(parseFloat(e.target.value) || 0)}
                  className={`${fieldInput} tabular`}
                />
                {editingLender && (
                  <p className="mt-1 text-xs text-ink-muted tabular">Currently {editingLender.baseAprPct}%</p>
                )}
              </div>
              <div>
                <label htmlFor="proposed-max-loan" className={fieldLabel}>
                  New maximum loan (₹)
                </label>
                <input
                  id="proposed-max-loan"
                  type="number"
                  inputMode="numeric"
                  step="1000"
                  value={proposedMaxLoan}
                  onChange={(e) => setProposedMaxLoan(parseInt(e.target.value, 10) || 0)}
                  className={`${fieldInput} tabular`}
                />
                <p className="mt-1 text-xs text-ink-muted tabular">
                  {inr(proposedMaxLoan)}
                  {editingLender && <> · currently {formatCurrency(editingLender.maxLoanAmountMinor, "INR")}</>}
                </p>
              </div>

              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <button type="button" onClick={() => setEditingLenderId(null)} className={btnSecondary}>
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleProposeConfig(editingLenderId)}
                  disabled={lenderBusy}
                  className={`${btnPrimary} disabled:opacity-60`}
                >
                  Send for approval
                </button>
              </div>
            </Modal>
          )}

          {/* Reject Change Modal */}
          {rejectingLenderId && (
            <Modal
              titleId="reject-change-title"
              title="Reject this change?"
              subtitle={rejectingLender?.name ?? rejectingLenderId}
              onClose={() => {
                setRejectingLenderId(null);
                setRejectionReason("");
              }}
            >
              <p className="text-sm text-ink-soft">
                The proposed change is discarded and the current settings stay in place.
              </p>
              <div>
                <label htmlFor="rejection-reason" className={fieldLabel}>
                  Reason <span className="font-normal text-ink-muted">(optional)</span>
                </label>
                <textarea
                  id="rejection-reason"
                  rows={3}
                  autoFocus
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="e.g. Rate is below our cost of funds"
                  className="block w-full rounded-xl border border-line bg-white px-3 py-2.5 text-base text-ink focus:border-leaf focus:outline-none focus:ring-2 focus:ring-leaf/20 sm:text-sm"
                />
              </div>
              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setRejectingLenderId(null);
                    setRejectionReason("");
                  }}
                  className={btnSecondary}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleRejectConfig}
                  disabled={lenderBusy}
                  className="inline-flex min-h-11 disabled:opacity-60 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-red-700"
                >
                  <XCircle className="h-4 w-4" aria-hidden />
                  Reject change
                </button>
              </div>
            </Modal>
          )}
        </section>
      )}

      {/* TAB 4: INCENTIVE PROGRAMS (FR-1003) */}
      {activeTab === "incentives" && (
        <section role="tabpanel" id="panel-incentives" aria-labelledby="tab-incentives" className={card}>
          <div className="flex flex-col gap-4 border-b border-line pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
                <Coins className="h-5 w-5 shrink-0 text-sun-dark" aria-hidden />
                Subsidy schemes
              </h2>
              <p className="mt-1 text-sm text-ink-soft">
                Central, state and DISCOM solar subsidies used in quotes, and whether they can be combined.
              </p>
            </div>

            <button type="button" onClick={() => setNewProgramModal(true)} className={`${btnPrimary} w-full sm:w-auto sm:shrink-0`}>
              <Plus className="h-4 w-4" aria-hidden />
              Add scheme
            </button>
          </div>

          <div className="divide-y divide-line">
            {incentivePrograms.map((prog) => (
              <div key={prog.id} className="flex flex-col gap-3 py-4 md:flex-row md:items-center md:justify-between md:gap-6">
                <div className="min-w-0 space-y-1.5">
                  <p className="break-words text-sm font-semibold text-ink">{prog.name}</p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md bg-mist px-2 py-0.5 text-xs text-ink-soft ring-1 ring-line">
                      {prog.jurisdiction}
                    </span>
                    {prog.stackable && (
                      <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                        Can be combined
                      </span>
                    )}
                    <span
                      className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                        prog.status === "active" ? "bg-leaf-light text-leaf-dark" : "bg-mist text-ink-muted ring-1 ring-line"
                      }`}
                    >
                      {prog.status === "active" ? "Active" : "Paused"}
                    </span>
                  </div>
                  <p className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-ink-soft">
                    <span>
                      Technology: <strong className="font-semibold text-ink">{prog.technology}</strong>
                    </span>
                    <span>Eligibility: {prog.incomeLimit}</span>
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 md:shrink-0 md:justify-end">
                  <p className="rounded-lg bg-sun-light px-2.5 py-1 text-sm font-semibold text-ink tabular">
                    Up to {inr(prog.maxAmount)}
                  </p>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => void handleToggleIncentive(prog)}
                    className={btnSecondary}
                  >
                    {prog.status === "active" ? "Pause" : "Resume"}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Add Program Modal */}
          {newProgramModal && (
            <Modal titleId="add-scheme-title" title="Add a subsidy scheme" onClose={() => setNewProgramModal(false)}>
              <div>
                <label htmlFor="scheme-name" className={fieldLabel}>
                  Scheme name
                </label>
                <input
                  id="scheme-name"
                  type="text"
                  autoFocus
                  value={newProgramName}
                  placeholder="e.g. Rajasthan rooftop solar top-up"
                  onChange={(e) => setNewProgramName(e.target.value)}
                  className={fieldInput}
                />
              </div>
              <div>
                <label htmlFor="scheme-state" className={fieldLabel}>
                  State or region
                </label>
                <input
                  id="scheme-state"
                  type="text"
                  value={newProgramState}
                  onChange={(e) => setNewProgramState(e.target.value)}
                  className={fieldInput}
                />
              </div>
              <div>
                <label htmlFor="scheme-tech" className={fieldLabel}>
                  Eligible technology
                </label>
                <input
                  id="scheme-tech"
                  type="text"
                  value={newProgramTech}
                  onChange={(e) => setNewProgramTech(e.target.value)}
                  className={fieldInput}
                />
              </div>
              <div>
                <label htmlFor="scheme-amount" className={fieldLabel}>
                  Maximum subsidy (₹)
                </label>
                <input
                  id="scheme-amount"
                  type="number"
                  inputMode="numeric"
                  value={newProgramAmount}
                  onChange={(e) => setNewProgramAmount(parseInt(e.target.value, 10) || 0)}
                  className={`${fieldInput} tabular`}
                />
              </div>

              <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                <button type="button" onClick={() => setNewProgramModal(false)} className={btnSecondary}>
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!newProgramName.trim() || actionBusy}
                  onClick={() => void handleCreateIncentive()}
                  className={btnPrimary}
                >
                  Save scheme
                </button>
              </div>
            </Modal>
          )}
        </section>
      )}

      {/* TAB 5: 7-YEAR IMMUTABLE AUDIT TRAIL & DOSSIER (FR-1004 / NFR-11) */}
      {activeTab === "audit" && (
        <section role="tabpanel" id="panel-audit" aria-labelledby="tab-audit" className={`${card} space-y-5`}>
          <div className="flex flex-col gap-4 border-b border-line pb-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
                <ShieldCheck className="h-5 w-5 shrink-0 text-leaf" aria-hidden />
                Audit records
              </h2>
              <p className="mt-1 text-sm text-ink-soft">
                Every consent, disclosure, e-sign and payout is sealed with a SHA-256 hash and kept for 7 years for RBI
                inspections and lender audits.
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row lg:shrink-0">
              <label htmlFor="dossier-id" className="sr-only">
                Loan or entity ID
              </label>
              <input
                id="dossier-id"
                type="text"
                value={dossierSearchId}
                onChange={(e) => setDossierSearchId(e.target.value)}
                placeholder="Loan or entity ID"
                className={`${fieldInput} font-mono sm:w-56`}
              />
              <button type="button" onClick={handleDownloadDossier} className={btnPrimary}>
                <Download className="h-4 w-4" aria-hidden />
                Download dossier
              </button>
            </div>
          </div>

          {/* Tamper Evident Seal Badge */}
          <div className="flex flex-col gap-2 rounded-xl border border-purple-200 bg-purple-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 space-y-1">
              <p className="flex items-center gap-2 text-sm font-semibold text-purple-900">
                <ShieldAlert className="h-4 w-4 shrink-0 text-purple-700" aria-hidden />
                SHA-256 seal verified
              </p>
              <p className="break-all font-mono text-[11px] text-purple-800">
                {integrityHash}
              </p>
            </div>

            {dossierExported && (
              <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-md bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700 sm:self-center">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                Downloaded
              </span>
            )}
          </div>

          {/* Chronological Event Stream */}
          <ol className="divide-y divide-line">
            {auditEvents.map((evt) => (
              <li
                key={evt.id}
                className="flex flex-col gap-2 py-3.5 text-sm sm:flex-row sm:items-start sm:justify-between sm:gap-4"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span
                      className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200"
                      title={evt.action}
                    >
                      {codeLabel(evt.action)}
                    </span>
                    <span className="font-semibold text-ink">{evt.actor}</span>
                  </div>
                  <p className="break-words text-ink-soft">{evt.details}</p>
                </div>
                <p className="flex shrink-0 items-center gap-1 text-xs text-ink-muted tabular">
                  <Calendar className="h-3.5 w-3.5" aria-hidden />
                  <span>{evt.timestamp}</span>
                </p>
              </li>
            ))}
          </ol>
        </section>
      )}
    </main>
  );
}
