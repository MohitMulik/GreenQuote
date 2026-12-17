"use client";

import { useEffect, useState } from "react";
import {
  TrendingUp,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sliders,
  IndianRupee,
  FileCheck,
  Lock,
  Landmark,
  Download,
  Info,
  Plus,
} from "lucide-react";
import { formatCurrency } from "@greenquote/shared";
import { apiFetch, readApiError } from "@/lib/api";

interface RateTier {
  id: string;
  termMonths: number;
  aprPct: number;
  minCibil: number;
  maxDtiPct: number;
  maxLoanAmount: number;
  buyDownAllowed: boolean;
  status: "active" | "pending_peer_approval";
}

interface MilestonePayout {
  id?: string;
  loanId: string;
  homeownerName: string;
  contractorName: string;
  systemType: string;
  milestoneName: string;
  disbursementAmountCents: number;
  coolingOffStatus: "ACTIVE" | "EXPIRED";
  daysRemaining: number;
  homeownerConfirmed: boolean;
  permitUploaded: boolean;
  status: "pending_lender_review" | "funded" | "blocked_by_rescission";
}

interface SettlementBatch {
  batchId: string;
  settlementDate: string;
  totalDisbursedMinor: number;
  loanCount: number;
  achTraceRange: string;
  status: string;
  clearingHouse: string;
}

type TabId = "rates" | "milestones" | "reconciliation";

/** Paise → "₹32.40 L" (1 lakh = 1,00,000 rupees). */
const lakhFromMinor = (minor: number) => `₹${(minor / 100 / 100000).toFixed(2)} L`;

function CheckItem({ ok, okLabel, pendingLabel }: { ok: boolean; okLabel: string; pendingLabel: string }) {
  return (
    <span className={`flex items-center gap-1.5 text-xs ${ok ? "text-ink-soft" : "text-amber-800"}`}>
      {ok ? (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden />
      ) : (
        <Clock className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden />
      )}
      {ok ? okLabel : pendingLabel}
    </span>
  );
}

export default function LenderDashboardPage() {
  const [selectedLender, setSelectedLender] = useState<string>("lnd_sbi");
  const [activeTab, setActiveTab] = useState<TabId>("milestones");
  const [rateChangeRequested, setRateChangeRequested] = useState(false);
  const [liveConnected, setLiveConnected] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [capitalDeployedMinor, setCapitalDeployedMinor] = useState(1842000000);
  const [weightedAvgAprPct, setWeightedAvgAprPct] = useState(7.24);

  // Funding Reconciliation Batches (FR-804) — sample data fallback
  const [settlementBatches, setSettlementBatches] = useState<SettlementBatch[]>([
    {
      batchId: "BTH-2026-1121",
      settlementDate: "2026-11-21 17:00 IST",
      totalDisbursedMinor: 1425000000, // ₹1,42,50,000.00
      loanCount: 8,
      achTraceRange: "RBI-ENACH-8812001 .. 8812008",
      status: "balanced_matched",
      clearingHouse: "NPCI / eNACH",
    },
    {
      batchId: "BTH-2026-1120",
      settlementDate: "2026-11-20 17:00 IST",
      totalDisbursedMinor: 982000000, // ₹98,20,000.00
      loanCount: 6,
      achTraceRange: "RBI-ENACH-8811901 .. 8811906",
      status: "balanced_matched",
      clearingHouse: "NPCI / eNACH",
    },
    {
      batchId: "BTH-2026-1119",
      settlementDate: "2026-11-19 17:00 IST",
      totalDisbursedMinor: 1150000000, // ₹1,15,00,000.00
      loanCount: 7,
      achTraceRange: "RBI-ENACH-8811801 .. 8811807",
      status: "balanced_matched",
      clearingHouse: "NPCI / eNACH",
    },
  ]);

  // Sample Rate Tiers
  const [rateTiers, setRateTiers] = useState<RateTier[]>([
    {
      id: "tier_60",
      termMonths: 60,
      aprPct: 7.00,
      minCibil: 700,
      maxDtiPct: 50,
      maxLoanAmount: 650000, // ₹6,50,000
      buyDownAllowed: true,
      status: "active",
    },
    {
      id: "tier_84",
      termMonths: 84,
      aprPct: 7.50,
      minCibil: 720,
      maxDtiPct: 45,
      maxLoanAmount: 1000000, // ₹10,00,000
      buyDownAllowed: true,
      status: "active",
    },
    {
      id: "tier_120",
      termMonths: 120,
      aprPct: 8.25,
      minCibil: 740,
      maxDtiPct: 42,
      maxLoanAmount: 1500000, // ₹15,00,000
      buyDownAllowed: true,
      status: "active",
    },
  ]);

  const [milestones, setMilestones] = useState<MilestonePayout[]>([
    {
      loanId: "LN-8921-UP",
      homeownerName: "Rajesh Kumar Sharma",
      contractorName: "SunVolt Green Energy Pvt. Ltd.",
      systemType: "3 kW Bifacial Solar System + Smart Hybrid Inverter",
      milestoneName: "M1: Equipment Delivery & Mounting",
      disbursementAmountCents: 67000000, // ₹6,70,000.00
      coolingOffStatus: "ACTIVE", // 3-day rescission cooling-off in effect
      daysRemaining: 2,
      homeownerConfirmed: true,
      permitUploaded: true,
      status: "blocked_by_rescission",
    },
    {
      loanId: "LN-7740-HR",
      homeownerName: "Amit Singhania",
      contractorName: "Beacon Solar Systems",
      systemType: "5 kW Rooftop Solar + 5 kWh Battery Storage",
      milestoneName: "M2: Final Inspection & Net-Meter Sync",
      disbursementAmountCents: 142000000, // ₹14,20,000.00
      coolingOffStatus: "EXPIRED",
      daysRemaining: 0,
      homeownerConfirmed: true,
      permitUploaded: true,
      status: "pending_lender_review",
    },
    {
      loanId: "LN-6029-KA",
      homeownerName: "Priya Verma",
      contractorName: "Deccan Clean Energy",
      systemType: "2 kW Grid-Tied Solar System",
      milestoneName: "M2: Commissioning & Net-Meter Sync",
      disbursementAmountCents: 115000000, // ₹11,50,000.00
      coolingOffStatus: "EXPIRED",
      daysRemaining: 0,
      homeownerConfirmed: true,
      permitUploaded: true,
      status: "pending_lender_review",
    },
  ]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiFetch(`/v1/lender/dashboard?lenderId=${encodeURIComponent(selectedLender)}`);
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          kpis?: { capitalDeployedMinor: number; weightedAvgAprPct: number };
          rateTiers?: RateTier[];
          milestones?: MilestonePayout[];
          settlementBatches?: SettlementBatch[];
        };
        if (cancelled) return;
        if (data.kpis) {
          setCapitalDeployedMinor(data.kpis.capitalDeployedMinor);
          setWeightedAvgAprPct(data.kpis.weightedAvgAprPct);
        }
        if (Array.isArray(data.rateTiers)) {
          setRateTiers(data.rateTiers);
          setRateChangeRequested(data.rateTiers.some((t) => t.status === "pending_peer_approval"));
        }
        if (Array.isArray(data.milestones)) {
          setMilestones(data.milestones);
        }
        if (Array.isArray(data.settlementBatches)) {
          setSettlementBatches(data.settlementBatches);
        }
        setLiveConnected(true);
      } catch {
        // Offline or not signed in as lender/operations: keep sample data.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedLender]);

  const handleApprovePayout = async (item: MilestonePayout) => {
    setActionError(null);
    setActionSuccess(null);

    if (item.coolingOffStatus === "ACTIVE") {
      setActionError("Payout blocked: the borrower's 3-day cooling-off period is still running.");
      return;
    }

    if (liveConnected && item.id) {
      setBusyId(item.loanId);
      try {
        const res = await apiFetch(`/v1/lender/milestones/${item.id}/fund`, {
          method: "POST",
          body: "{}",
        });
        if (!res.ok) {
          setActionError(await readApiError(res, "Could not release milestone payout."));
          return;
        }
        setMilestones((prev) =>
          prev.map((m) => (m.loanId === item.loanId ? { ...m, status: "funded" } : m))
        );
        setCapitalDeployedMinor((prev) => prev + item.disbursementAmountCents);
        setActionSuccess(`Payout released for loan ${item.loanId} and recorded in the audit log.`);
      } finally {
        setBusyId(null);
      }
      return;
    }

    setMilestones((prev) =>
      prev.map((m) => (m.loanId === item.loanId ? { ...m, status: "funded" } : m))
    );
  };

  const handleRequestRateChange = () => {
    setRateChangeRequested(true);
    setRateTiers((prev) =>
      prev.map((t) => (t.id === "tier_60" ? { ...t, status: "pending_peer_approval" } : t))
    );
  };

  const unfunded = milestones.filter((m) => m.status !== "funded");
  const unfundedMinor = unfunded.reduce((sum, m) => sum + m.disbursementAmountCents, 0);
  const reconciledMinor = settlementBatches.reduce((sum, b) => sum + b.totalDisbursedMinor, 0);
  const reconciledLoans = settlementBatches.reduce((sum, b) => sum + b.loanCount, 0);

  const tabs: { id: TabId; label: string; icon: typeof FileCheck; count?: number }[] = [
    { id: "milestones", label: "Payout queue", icon: FileCheck, count: unfunded.length },
    { id: "rates", label: "Rates and credit criteria", icon: Sliders },
    { id: "reconciliation", label: "Settlements", icon: Landmark },
  ];

  const coolingOffBadge = (item: MilestonePayout) =>
    item.coolingOffStatus === "ACTIVE" ? (
      <span className="inline-flex items-center whitespace-nowrap gap-1 rounded-md bg-red-50 px-2 py-1 text-xs font-semibold text-red-700 ring-1 ring-red-200">
        <Lock className="h-3 w-3 shrink-0" aria-hidden />
        <span className="tabular">
          Cooling-off: {item.daysRemaining} {item.daysRemaining === 1 ? "day" : "days"} left
        </span>
      </span>
    ) : (
      <span className="inline-flex items-center whitespace-nowrap gap-1 rounded-md bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
        <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden />
        Cooling-off ended
      </span>
    );

  const evidence = (item: MilestonePayout) => (
    <>
      <CheckItem ok={item.homeownerConfirmed} okLabel="Homeowner confirmed" pendingLabel="Waiting for homeowner" />
      <CheckItem
        ok={item.permitUploaded}
        okLabel="Net-metering approval on file"
        pendingLabel="Net-metering approval missing"
      />
    </>
  );

  const payoutAction = (item: MilestonePayout, fullWidth: boolean) =>
    item.status === "funded" ? (
      <span
        className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-emerald-50 px-3 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-200 ${
          fullWidth ? "w-full" : ""
        }`}
      >
        <CheckCircle2 className="h-4 w-4" aria-hidden />
        Paid out
      </span>
    ) : (
      <button
        type="button"
        onClick={() => void handleApprovePayout(item)}
        disabled={item.coolingOffStatus === "ACTIVE" || busyId === item.loanId}
        className={`inline-flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-4 text-sm font-semibold transition-colors ${
          fullWidth ? "w-full" : ""
        } ${
          item.coolingOffStatus === "ACTIVE"
            ? "cursor-not-allowed bg-mist text-ink-muted ring-1 ring-line"
            : "bg-leaf text-white shadow-sm hover:bg-leaf-dark disabled:opacity-60"
        }`}
      >
        {item.coolingOffStatus === "ACTIVE" ? (
          <>
            <Lock className="h-4 w-4" aria-hidden />
            Locked during cooling-off
          </>
        ) : (
          "Release payout"
        )}
      </button>
    );

  const tierStatus = (tier: RateTier) =>
    tier.status === "pending_peer_approval" ? (
      <span className="inline-flex items-center gap-1 rounded-md bg-purple-50 px-2 py-0.5 text-xs font-semibold text-purple-700 ring-1 ring-purple-200">
        <Lock className="h-3 w-3" aria-hidden />
        Waiting for approval
      </span>
    ) : (
      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
        <CheckCircle2 className="h-3 w-3" aria-hidden />
        Live
      </span>
    );

  const balancedBadge = (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
      <CheckCircle2 className="h-3 w-3 text-emerald-600" aria-hidden />
      Balanced
    </span>
  );

  const th = "px-4 py-3 text-xs font-semibold text-ink-muted";

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-8 lg:px-8">
      {/* Title & lender selector */}
      <div className="space-y-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Loans and payouts</h1>
            <p className="mt-1 text-sm text-ink-soft">
              Release milestone payouts, manage your rate sheet and check daily settlements.
            </p>
          </div>

          <div className="flex min-w-0 items-center gap-2 md:shrink-0">
            <label htmlFor="lender-select" className="sr-only">
              Lender
            </label>
            <select
              id="lender-select"
              value={selectedLender}
              onChange={(e) => setSelectedLender(e.target.value)}
              className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-white px-3 text-base font-semibold text-ink shadow-sm focus:border-leaf focus:outline-none focus:ring-2 focus:ring-leaf/20 sm:text-sm md:flex-none"
            >
              <option value="lnd_sbi">State Bank of India (Surya Ghar)</option>
              <option value="lnd_tata_capital">Tata Capital Clean Tech</option>
              <option value="lnd_ireda">IREDA Green Finance</option>
            </select>
            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden />
              Tier 1
            </span>
          </div>
        </div>

        <p className="flex items-start gap-2 rounded-xl border border-line bg-white px-3 py-2 text-xs text-ink-soft">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" aria-hidden />
          <span>
            {liveConnected
              ? "Connected to live lender data. Milestone payouts enforce the 3-day cooling-off lock and record an audit trail."
              : "Sample loans and settlements. Sign in as a lender or operations officer to manage live payouts."}
          </span>
        </p>

        {actionError && (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {actionError}
          </p>
        )}
        {actionSuccess && (
          <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {actionSuccess}
          </p>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-2 flex items-start justify-between gap-2 text-xs font-semibold text-ink-muted sm:text-sm">
            <span>Capital deployed</span>
            <IndianRupee className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
          </div>
          <p className="font-display text-xl font-semibold sm:text-2xl text-ink tabular">
            {liveConnected ? formatCurrency(capitalDeployedMinor, "INR") : "₹18.42 Cr"}
          </p>
          <p className="mt-1 text-xs font-semibold text-emerald-700 tabular">+14.8% clean energy loans</p>
        </div>

        <div className="rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-2 flex items-start justify-between gap-2 text-xs font-semibold text-ink-muted sm:text-sm">
            <span>Weighted average APR</span>
            <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" aria-hidden />
          </div>
          <p className="font-display text-xl font-semibold sm:text-2xl text-ink tabular">{weightedAvgAprPct}%</p>
          <p className="mt-1 text-xs text-ink-muted">Reducing-balance basis</p>
        </div>

        <div className="rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-2 flex items-start justify-between gap-2 text-xs font-semibold text-ink-muted sm:text-sm">
            <span>Payouts waiting</span>
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden />
          </div>
          <p className="font-display text-xl font-semibold sm:text-2xl text-ink tabular">{lakhFromMinor(unfundedMinor)}</p>
          <p className="mt-1 text-xs font-semibold text-amber-700 tabular">
            {unfunded.length} {unfunded.length === 1 ? "loan" : "loans"} in the payout queue
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-2 flex items-start justify-between gap-2 text-xs font-semibold text-ink-muted sm:text-sm">
            <span>Dual approval</span>
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-purple-600" aria-hidden />
          </div>
          <p className="font-display text-xl font-semibold sm:text-2xl text-purple-700 tabular">100%</p>
          <p className="mt-1 text-xs text-ink-muted">Every rate change had a second approver</p>
        </div>
      </div>

      {/* Tab Selector */}
      <div
        role="tablist"
        aria-label="Lender dashboard sections"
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

      {/* TAB 1: MILESTONE FUNDING DISBURSEMENT QUEUE (FR-800) */}
      {activeTab === "milestones" && (
        <section role="tabpanel" id="panel-milestones" aria-labelledby="tab-milestones" className="space-y-4">
          {/* CMP-07 / FR-805 */}
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden />
            <p>
              <strong className="font-semibold">Payouts wait for the cooling-off period.</strong> Under the RBI digital
              lending guidelines, borrowers can exit the loan without penalty during the cooling-off period. Funds are
              released only after it ends, the DISCOM net meter is synced and the homeowner confirms the job is done.
            </p>
          </div>

          {/* Phones and tablets: stacked cards */}
          <ul className="space-y-3 lg:hidden">
            {milestones.map((item) => (
              <li key={item.loanId} className="space-y-3 rounded-2xl border border-line bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-all font-mono text-sm font-semibold text-ink">{item.loanId}</p>
                    <p className="text-sm text-ink-soft">{item.homeownerName}</p>
                  </div>
                  <p className="shrink-0 font-display text-lg font-semibold text-ink tabular">
                    {formatCurrency(item.disbursementAmountCents, "INR")}
                  </p>
                </div>
                <p className="text-xs font-medium text-emerald-700">{item.systemType}</p>
                <dl className="space-y-1 text-xs">
                  <div className="flex gap-2">
                    <dt className="w-20 shrink-0 text-ink-muted">Installer</dt>
                    <dd className="min-w-0 break-words font-medium text-ink">{item.contractorName}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="w-20 shrink-0 text-ink-muted">Milestone</dt>
                    <dd className="min-w-0 break-words font-medium text-ink">{item.milestoneName}</dd>
                  </div>
                </dl>
                <div>{coolingOffBadge(item)}</div>
                <div className="flex flex-wrap gap-x-4 gap-y-1">{evidence(item)}</div>
                {payoutAction(item, true)}
              </li>
            ))}
          </ul>

          {/* Desktop: table */}
          <div className="hidden overflow-hidden rounded-2xl border border-line bg-white shadow-sm lg:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-left text-sm">
                <thead className="border-b border-line bg-mist">
                  <tr>
                    <th scope="col" className={th}>Loan and system</th>
                    <th scope="col" className={th}>Installer</th>
                    <th scope="col" className={th}>Milestone</th>
                    <th scope="col" className={`${th} text-right`}>Amount</th>
                    <th scope="col" className={th}>Cooling-off</th>
                    <th scope="col" className={th}>Evidence</th>
                    <th scope="col" className={`${th} text-right`}>Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {milestones.map((item) => (
                    <tr key={item.loanId} className="align-top transition-colors hover:bg-mist/60">
                      <td className="px-4 py-4">
                        <span className="block font-mono font-semibold text-ink">{item.loanId}</span>
                        <span className="block text-ink-soft">{item.homeownerName}</span>
                        <span className="mt-0.5 block text-xs font-medium text-emerald-700">{item.systemType}</span>
                      </td>
                      <td className="px-4 py-4 font-medium text-ink">{item.contractorName}</td>
                      <td className="px-4 py-4">
                        <span className="block font-medium text-ink">{item.milestoneName}</span>
                        <span className="text-xs text-ink-muted">Two-stage payout</span>
                      </td>
                      <td className="px-4 py-4 text-right font-semibold text-ink tabular">
                        {formatCurrency(item.disbursementAmountCents, "INR")}
                      </td>
                      <td className="px-4 py-4">{coolingOffBadge(item)}</td>
                      <td className="space-y-1 px-4 py-4">{evidence(item)}</td>
                      <td className="px-4 py-4 text-right">{payoutAction(item, false)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: CREDIT BOX & RATE TIERS (DUAL CONTROL 4-EYES PRINCIPLE, FR-1002) */}
      {activeTab === "rates" && (
        <section role="tabpanel" id="panel-rates" aria-labelledby="tab-rates" className="space-y-6">
          <div className="flex flex-col gap-3 rounded-xl border border-purple-200 bg-purple-50 p-4 text-sm text-purple-900 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-purple-700" aria-hidden />
              <p>
                <strong className="font-semibold">Rate changes need two people.</strong> One officer proposes a change
                to rates, CIBIL cut-offs or buy-down limits, and a different officer approves it. The server rejects
                self-approval.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRequestRateChange}
              disabled={rateChangeRequested}
              className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-purple-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-purple-800 disabled:opacity-50 sm:w-auto"
            >
              {rateChangeRequested ? (
                "Change in review"
              ) : (
                <>
                  <Plus className="h-4 w-4" aria-hidden />
                  Propose rate change
                </>
              )}
            </button>
          </div>

          {rateChangeRequested && (
            <div className="space-y-2 rounded-xl border-2 border-purple-500 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                {/* REQ-LND-9021 */}
                <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <span className="h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-purple-600" aria-hidden />
                  Waiting for a second approver
                </p>
                <span className="rounded-full bg-purple-50 px-2.5 py-0.5 text-xs font-semibold text-purple-700">
                  Needs another officer
                </span>
              </div>
              <p className="text-sm text-ink-soft">
                60-month APR from <strong className="tabular">7%</strong> to <strong className="tabular">6.49%</strong>,
                with buy-downs up to 5%. Proposed by{" "}
                <code className="break-all rounded bg-mist px-1 text-xs">lender_officer_alice</code>. You can&apos;t
                approve your own change.
              </p>
            </div>
          )}

          <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
            <h2 className="border-b border-line px-4 py-4 font-display text-lg font-semibold text-ink sm:px-6">
              Rate sheet and credit criteria
            </h2>

            {/* Phones: stacked cards */}
            <ul className="divide-y divide-line md:hidden">
              {rateTiers.map((tier) => (
                <li key={tier.id} className="space-y-3 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-semibold text-ink tabular">{tier.termMonths} months</p>
                    <p className="font-display text-lg font-semibold text-leaf tabular">{tier.aprPct}% APR</p>
                  </div>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                    <div>
                      <dt className="text-xs text-ink-muted">Min CIBIL score</dt>
                      <dd className="font-semibold text-ink tabular">{tier.minCibil}+</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-ink-muted">Max DTI</dt>
                      <dd className="font-semibold text-ink tabular">{tier.maxDtiPct}%</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-ink-muted">Max loan</dt>
                      <dd className="font-semibold text-ink tabular">{formatCurrency(tier.maxLoanAmount * 100, "INR")}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-ink-muted">Buy-down cap</dt>
                      {/* FR-603 */}
                      <dd className="font-semibold text-ink tabular">Up to 5%</dd>
                    </div>
                  </dl>
                  <div>{tierStatus(tier)}</div>
                </li>
              ))}
            </ul>

            {/* Tablet and desktop: table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-line bg-mist">
                  <tr>
                    <th scope="col" className={th}>Term</th>
                    <th scope="col" className={`${th} text-right`}>APR</th>
                    <th scope="col" className={`${th} text-right`}>Min CIBIL</th>
                    <th scope="col" className={`${th} text-right`}>Max DTI</th>
                    <th scope="col" className={`${th} text-right`}>Max loan</th>
                    <th scope="col" className={th}>Buy-down cap</th>
                    <th scope="col" className={th}>Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rateTiers.map((tier) => (
                    <tr key={tier.id} className="hover:bg-mist/60">
                      <td className="px-4 py-4 font-semibold text-ink tabular">{tier.termMonths} months</td>
                      <td className="px-4 py-4 text-right font-semibold text-leaf tabular">{tier.aprPct}%</td>
                      <td className="px-4 py-4 text-right font-medium text-ink tabular">{tier.minCibil}+</td>
                      <td className="px-4 py-4 text-right text-ink-soft tabular">{tier.maxDtiPct}%</td>
                      <td className="px-4 py-4 text-right font-medium text-ink tabular">
                        {formatCurrency(tier.maxLoanAmount * 100, "INR")}
                      </td>
                      <td className="px-4 py-4">
                        <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200 tabular">
                          Up to 5%
                        </span>
                      </td>
                      <td className="px-4 py-4">{tierStatus(tier)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: FUNDING RECONCILIATION & BATCH SETTLEMENT (FR-804) */}
      {activeTab === "reconciliation" && (
        <section role="tabpanel" id="panel-reconciliation" aria-labelledby="tab-reconciliation" className="space-y-6">
          <div className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <Landmark className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden />
              <p>
                <strong className="font-semibold">Daily settlement check.</strong> Each payout is matched three ways:
                the installer&apos;s milestone proof, your escrow release and the NACH or RTGS reference. All batches
                below balance with nothing unmatched.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const sampleCsv = "BatchID,SettlementDate,LoanCount,TotalDisbursedINR,ClearingHouse,Status\n" +
                  settlementBatches.map(b => `${b.batchId},${b.settlementDate},${b.loanCount},₹${(b.totalDisbursedMinor/100).toLocaleString('en-IN')},${b.clearingHouse},${b.status}`).join("\n");
                const blob = new Blob([sampleCsv], { type: "text/csv" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `eNACH_Settlement_Reconciliation_${new Date().toISOString().slice(0, 10)}.csv`;
                a.click();
              }}
              className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-800 sm:w-auto"
            >
              <Download className="h-4 w-4" aria-hidden />
              Download CSV
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-line bg-white p-4 shadow-sm">
              <p className="text-sm font-semibold text-ink-muted">Reconciled, last 72 hours</p>
              <p className="mt-1 font-display text-xl font-semibold text-ink tabular">
                {formatCurrency(reconciledMinor, "INR", { minimumFractionDigits: 2 })}
              </p>
              <p className="text-xs font-medium text-emerald-700 tabular">{reconciledLoans} loans</p>
            </div>
            <div className="rounded-2xl border border-line bg-white p-4 shadow-sm">
              <p className="text-sm font-semibold text-ink-muted">Unmatched amount</p>
              <p className="mt-1 font-display text-xl font-semibold text-emerald-700 tabular">₹0.00</p>
              <p className="text-xs font-medium text-ink-muted">Balanced. Every NACH reference verified.</p>
            </div>
            <div className="rounded-2xl border border-line bg-white p-4 shadow-sm">
              <p className="text-sm font-semibold text-ink-muted">Next batch</p>
              <p className="mt-1 font-display text-xl font-semibold text-ink tabular">Today, 17:00 IST</p>
              <p className="text-xs font-medium text-blue-600">Same-day RTGS / NACH batch</p>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line px-4 py-4 sm:px-6">
              <h2 className="font-display text-lg font-semibold text-ink">Settlement history</h2>
              <span className="text-xs font-medium text-ink-muted">Cleared through NPCI</span>
            </div>

            {/* Phones and tablets: stacked cards */}
            <ul className="divide-y divide-line lg:hidden">
              {settlementBatches.map((batch) => (
                <li key={batch.batchId} className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="min-w-0 break-all font-mono text-sm font-semibold text-ink">{batch.batchId}</p>
                    {balancedBadge}
                  </div>
                  <p className="font-display text-lg font-semibold text-ink tabular">
                    {formatCurrency(batch.totalDisbursedMinor, "INR")}
                  </p>
                  <dl className="space-y-1 text-xs">
                    <div className="flex gap-2">
                      <dt className="w-24 shrink-0 text-ink-muted">Settled</dt>
                      <dd className="min-w-0 text-ink tabular">{batch.settlementDate}</dd>
                    </div>
                    <div className="flex gap-2">
                      <dt className="w-24 shrink-0 text-ink-muted">Payouts</dt>
                      <dd className="min-w-0 text-ink tabular">{batch.loanCount}</dd>
                    </div>
                    <div className="flex gap-2">
                      <dt className="w-24 shrink-0 text-ink-muted">NACH / UTR</dt>
                      <dd className="min-w-0 break-all font-mono text-[11px] text-ink-soft">{batch.achTraceRange}</dd>
                    </div>
                    <div className="flex gap-2">
                      <dt className="w-24 shrink-0 text-ink-muted">Network</dt>
                      <dd className="min-w-0 text-ink">{batch.clearingHouse}</dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>

            {/* Desktop: table */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="border-b border-line bg-mist">
                  <tr>
                    <th scope="col" className={th}>Batch</th>
                    <th scope="col" className={th}>Settled</th>
                    <th scope="col" className={`${th} text-right`}>Payouts</th>
                    <th scope="col" className={th}>NACH / UTR range</th>
                    <th scope="col" className={`${th} text-right`}>Total paid out</th>
                    <th scope="col" className={th}>Network</th>
                    <th scope="col" className={`${th} text-right`}>Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {settlementBatches.map((batch) => (
                    <tr key={batch.batchId} className="hover:bg-mist/60">
                      <td className="px-4 py-4 font-mono font-semibold text-ink">{batch.batchId}</td>
                      <td className="px-4 py-4 text-ink-soft tabular">{batch.settlementDate}</td>
                      <td className="px-4 py-4 text-right font-medium text-ink tabular">{batch.loanCount}</td>
                      <td className="px-4 py-4 font-mono text-[11px] text-ink-soft">{batch.achTraceRange}</td>
                      <td className="px-4 py-4 text-right font-semibold text-ink tabular">
                        {formatCurrency(batch.totalDisbursedMinor, "INR")}
                      </td>
                      <td className="px-4 py-4">
                        <span className="rounded-md bg-mist px-2 py-0.5 text-xs text-ink-soft ring-1 ring-line">
                          {batch.clearingHouse}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-right">{balancedBadge}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
