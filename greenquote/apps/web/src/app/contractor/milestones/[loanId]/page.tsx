"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ShieldCheck,
  CheckCircle2,
  Clock,
  UploadCloud,
  ArrowLeft,
  AlertTriangle,
  Camera,
  Loader2,
  Info,
  LogIn,
} from "lucide-react";
import { formatCurrency } from "@greenquote/shared";
import { apiFetch, readApiError } from "@/lib/api";

type MilestoneStatus = "pending" | "submitted" | "confirmed_by_homeowner" | "payout_released" | "held";

const STATUS_LABELS: Record<MilestoneStatus, string> = {
  pending: "Awaiting evidence",
  submitted: "Evidence submitted",
  confirmed_by_homeowner: "Homeowner confirmed",
  payout_released: "Payout released",
  held: "On hold",
};

/** Model number the sample loan was quoted with; evidence must match it. */
const QUOTED_MODEL_NUMBER = "TPS-3KW-BIFACIAL";

export default function ContractorMilestonePage() {
  const routeParams = useParams<{ loanId: string }>();
  const loanId = typeof routeParams?.loanId === "string" ? routeParams.loanId : "";
  const [activeTab, setActiveTab] = useState<"milestones" | "evidence" | "payout">("milestones");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  /** Why sample data is showing instead of this loan's milestones. */
  const [demoReason, setDemoReason] = useState<{ message: string; signIn: boolean } | null>(null);

  // Sample Loan & Milestone State (FR-801, FR-802)
  const [loan, setLoan] = useState({
    id: loanId || "ln_89410",
    homeowner: "Rajesh Kumar Sharma",
    phone: "+91 98765 43210",
    address: "B-42, Sector 62, Noida, Uttar Pradesh 201309",
    lender: "State Bank of India (Surya Ghar Solar Loan)",
    totalAmountMinor: 22000000, // ₹2,20,000.00
    currency: "INR" as const,
    quotedEquipment: "Tata Power Solar 3 kW Dual-Glass Bifacial System (TPS-3KW-BIFACIAL)",
  });

  const [milestone, setMilestone] = useState({
    id: "mls_001",
    type: "final_completion",
    title: "Final Installation, DISCOM Net-Metering & MNRE ALMM Verification",
    amountMinor: 22000000,
    status: "pending" as MilestoneStatus,
    installedModelNumber: "TPS-3KW-BIFACIAL",
    serialNumber: "SN-2026-981249",
    permitNumber: "UP-DISCOM-NET-2026-9182",
    evidenceUploaded: false,
    equipmentVerified: false,
    mismatchWarning: false,
  });

  useEffect(() => {
    async function loadMilestones() {
      setIsLoading(true);
      try {
        const res = await apiFetch(`/v1/milestones/${loanId}`);
        if (res.ok) {
          const resData = await res.json();
          if (resData && resData.milestones && resData.milestones.length > 0) {
            const m = resData.milestones[0];
            setMilestone((prev) => ({
              ...prev,
              id: m._id || prev.id,
              amountMinor: m.amountMinor || prev.amountMinor,
              status: (m.status as typeof prev.status) || prev.status,
              evidenceUploaded: (m.evidenceUrls && m.evidenceUrls.length > 0) || m.status !== "pending",
              equipmentVerified: !!m.equipmentVerified,
            }));
            setIsDemoMode(false);
            setDemoReason(null);
          } else {
            setIsDemoMode(true);
            setDemoReason({ message: "This loan has no milestones yet.", signIn: false });
          }
        } else {
          setIsDemoMode(true);
          setDemoReason(
            res.status === 401
              ? { message: "Your session has ended. Sign in again to see this loan's milestones.", signIn: true }
              : { message: await readApiError(res, "We couldn't load milestones for this loan."), signIn: res.status === 403 }
          );
        }
      } catch {
        // Network failure: fall back to the sample record, and say so.
        setIsDemoMode(true);
        setDemoReason({ message: "We couldn't reach the server.", signIn: false });
      } finally {
        setIsLoading(false);
      }
    }

    if (loanId) {
      loadMilestones();
    } else {
      setIsLoading(false);
      setIsDemoMode(true);
      setDemoReason({ message: "This link doesn't include a loan ID.", signIn: false });
    }
  }, [loanId]);

  const handleEvidenceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    setApiError(null);

    const isModelMatch = milestone.installedModelNumber.trim().toUpperCase() === QUOTED_MODEL_NUMBER;

    try {
      const res = await apiFetch("/v1/milestones/submit-evidence", {
        method: "POST",
        body: JSON.stringify({
          milestoneId: milestone.id,
          evidenceUrls: ["https://greenquote.in/evidence/nameplate_photo.jpg"],
          installedModelNumber: milestone.installedModelNumber,
        }),
      });

      if (res.ok) {
        const resData = await res.json();
        setMilestone((prev) => ({
          ...prev,
          status: (resData.status as typeof prev.status) || "submitted",
          evidenceUploaded: true,
          equipmentVerified: resData.equipmentVerified ?? isModelMatch,
          mismatchWarning: !resData.equipmentVerified,
        }));
      } else {
        throw new Error(await readApiError(res, `We couldn't submit the evidence (HTTP ${res.status}).`));
      }
    } catch (err: unknown) {
      if (isDemoMode) {
        // Sample loan: simulate the server's model check so the flow can be demonstrated.
        if (isModelMatch) {
          setMilestone((prev) => ({
            ...prev,
            status: "submitted",
            evidenceUploaded: true,
            equipmentVerified: true,
            mismatchWarning: false,
          }));
        } else {
          setMilestone((prev) => ({
            ...prev,
            evidenceUploaded: true,
            equipmentVerified: false,
            mismatchWarning: true,
          }));
        }
      } else {
        // Live loan: never pretend the submission worked.
        const message =
          err instanceof TypeError
            ? "We couldn't reach the server."
            : err instanceof Error
              ? err.message
              : "We couldn't submit the evidence.";
        setApiError(`${message} Your evidence was not submitted. Please try again.`);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const simulateHomeownerSignoff = () => {
    setMilestone((prev) => ({
      ...prev,
      status: "confirmed_by_homeowner",
    }));
    setTimeout(() => {
      setMilestone((prev) => ({
        ...prev,
        status: "payout_released",
      }));
    }, 1500);
  };

  const homeownerConfirmed = milestone.status === "confirmed_by_homeowner" || milestone.status === "payout_released";
  const inputClass =
    "min-h-11 w-full rounded-xl border border-line px-3 text-sm font-medium text-ink focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500";

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 text-ink sm:px-6 sm:py-8 lg:px-8">
      {/* Page title */}
      <div className="space-y-3">
        <Link
          href="/contractor/pipeline"
          className="-ml-2 inline-flex min-h-10 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-ink-soft hover:bg-white hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden /> Pipeline
        </Link>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              Milestone &amp; payout tracker
            </h1>
            <p className="mt-1 break-words text-sm text-ink-soft">
              Loan <span className="font-mono text-xs">{loan.id}</span> · {loan.homeowner} · {loan.lender}
            </p>
          </div>
          <span
            role="status"
            className={`inline-flex w-fit shrink-0 items-center rounded-full border px-3 py-1 text-xs font-semibold ${
              milestone.status === "payout_released"
                ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                : milestone.status === "confirmed_by_homeowner"
                  ? "border-blue-300 bg-blue-50 text-blue-800"
                  : milestone.status === "submitted"
                    ? "border-amber-300 bg-amber-50 text-amber-800"
                    : milestone.status === "held"
                      ? "border-rose-300 bg-rose-50 text-rose-800"
                      : "border-slate-300 bg-slate-100 text-slate-700"
            }`}
          >
            {STATUS_LABELS[milestone.status] ?? milestone.status.replace(/_/g, " ")}
          </span>
        </div>
      </div>

      {/* Demo Mode or Loading Banner */}
      {isLoading && (
        <div role="status" className="flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-blue-600" aria-hidden />
          <span>Loading loan and milestone details…</span>
        </div>
      )}

      {isDemoMode && !isLoading && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex min-w-0 items-start gap-3">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden />
            <div className="min-w-0">
              <p className="font-semibold">You&apos;re looking at a sample loan</p>
              <p className="mt-0.5 break-words text-amber-900">
                {demoReason?.message ?? "We couldn't load this loan."} The details below are sample data, not loan{" "}
                <span className="font-mono text-xs">{loan.id}</span>.
              </p>
            </div>
          </div>
          {demoReason?.signIn && (
            <Link
              href="/contractor/login"
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-amber-400 bg-white px-4 font-semibold text-amber-950 hover:bg-amber-100"
            >
              <LogIn className="h-4 w-4" aria-hidden /> Sign in
            </Link>
          )}
        </div>
      )}

      {apiError && (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden />
          <span className="min-w-0 break-words">{apiError}</span>
        </div>
      )}

      {/* Deal Summary Banner */}
      <div className="grid grid-cols-1 gap-5 rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6 md:grid-cols-3 md:gap-6">
        <div className="min-w-0">
          <span className="block text-xs font-semibold text-ink-muted">Financed installation amount</span>
          <span className="tabular mt-1 block font-display text-2xl font-semibold text-ink">
            {formatCurrency(loan.totalAmountMinor, loan.currency)}
          </span>
          <span className="mt-1 block text-xs font-medium text-emerald-700">
            No dealer fee: cash and financed prices match
          </span>
        </div>
        <div className="min-w-0">
          <span className="block text-xs font-semibold text-ink-muted">Quoted equipment (ALMM listed)</span>
          <span className="mt-1 block break-words text-sm font-semibold text-ink">{loan.quotedEquipment}</span>
          <span className="mt-0.5 block text-xs text-ink-muted">ALMM ref. ALMM-MNRE-9812 · BIS certified</span>
        </div>
        <div className="min-w-0">
          <span className="block text-xs font-semibold text-ink-muted">Site address</span>
          <span className="mt-1 block break-words text-sm font-semibold text-ink-soft">{loan.address}</span>
          <span className="mt-0.5 block text-xs text-ink-muted">{loan.phone}</span>
        </div>
      </div>

      {/* Milestone Steps Timeline (FR-801) */}
      <section aria-labelledby="milestone-progress-title" className="space-y-4 rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
        <h2 id="milestone-progress-title" className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
          <Clock className="h-5 w-5 text-emerald-600" aria-hidden /> Milestone progress
        </h2>

        <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
          <li className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <span className="block text-sm font-semibold text-emerald-900">1. Agreement signed</span>
            <p className="mt-1 text-xs text-ink-soft">Key Fact Statement (KFS) acknowledged and loan agreement signed.</p>
            <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> Completed
            </span>
          </li>

          <li
            className={`rounded-xl border p-4 ${
              milestone.evidenceUploaded ? "border-emerald-200 bg-emerald-50" : "border-blue-200 bg-blue-50"
            }`}
          >
            <span className="block text-sm font-semibold text-ink">2. Evidence upload</span>
            <p className="mt-1 text-xs text-ink-soft">Photos, serial numbers and DISCOM inspection report.</p>
            {milestone.evidenceUploaded ? (
              <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> Submitted
              </span>
            ) : (
              <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-blue-700">
                <Clock className="h-3.5 w-3.5" aria-hidden /> Action needed
              </span>
            )}
          </li>

          <li
            className={`rounded-xl border p-4 ${
              homeownerConfirmed ? "border-emerald-200 bg-emerald-50" : "border-line bg-mist"
            }`}
          >
            <span className={`block text-sm font-semibold ${homeownerConfirmed ? "text-ink" : "text-ink-muted"}`}>
              3. Homeowner sign-off
            </span>
            <p className="mt-1 text-xs text-ink-muted">The homeowner confirms the job is complete.</p>
            {homeownerConfirmed ? (
              <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> Confirmed
              </span>
            ) : (
              <span className="mt-2 block text-xs text-ink-muted">Waiting for sign-off</span>
            )}
          </li>

          <li
            className={`rounded-xl border p-4 ${
              milestone.status === "payout_released" ? "border-emerald-200 bg-emerald-50" : "border-line bg-mist"
            }`}
          >
            <span
              className={`block text-sm font-semibold ${milestone.status === "payout_released" ? "text-ink" : "text-ink-muted"}`}
            >
              4. Payout
            </span>
            <p className="mt-1 text-xs text-ink-muted">The lender pays your bank account by NEFT/RTGS.</p>
            {milestone.status === "payout_released" ? (
              <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> Paid out
              </span>
            ) : (
              <span className="mt-2 block text-xs text-ink-muted">Not released yet</span>
            )}
          </li>
        </ol>
      </section>

      {/* Evidence Submission Form (FR-802) */}
      <section aria-labelledby="evidence-title" className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-8">
        <h2 id="evidence-title" className="mb-2 flex items-center gap-2 font-display text-lg font-semibold text-ink">
          <Camera className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden /> Upload installation evidence
        </h2>
        <p className="mb-6 text-sm text-ink-soft">
          The lender releases your payout once the installed serial numbers and nameplate photos match the equipment in the
          loan agreement.
        </p>

        {/* Equipment mismatch (AI-04 / FR-1001) */}
        {milestone.mismatchWarning && (
          <div role="alert" className="mb-6 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-900">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden />
            <div className="min-w-0">
              <h3 className="text-sm font-semibold">Installed model doesn&apos;t match the quote</h3>
              <p className="mt-1 break-words text-xs">
                The model you entered doesn&apos;t match the ALMM-listed equipment in the customer&apos;s loan agreement (
                {loan.quotedEquipment}). We&apos;ve put this payout on hold and flagged it for operations review.
              </p>
            </div>
          </div>
        )}

        {milestone.status === "payout_released" ? (
          <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-center sm:p-6">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" aria-hidden />
            <h3 className="font-display text-lg font-semibold text-ink">Milestone approved and payout released</h3>
            <p className="mx-auto max-w-md text-sm text-ink-soft">
              Payout of{" "}
              <strong className="tabular">{formatCurrency(loan.totalAmountMinor, loan.currency)}</strong> authorised to
              SunVolt Green Energy Pvt. Ltd., current account ending 9921 (IFSC SBIN0004052).
            </p>
            <div className="mx-auto mt-3 flex max-w-md items-start justify-center gap-1.5 rounded-lg bg-emerald-100/60 p-2 text-xs text-emerald-900">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden />
              <span>Simulated payout. Real NEFT/RTGS transfers need the lender&apos;s core banking integration.</span>
            </div>
          </div>
        ) : (
          <form onSubmit={handleEvidenceSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="installed-model" className="mb-1 block text-sm font-semibold text-ink-soft">
                  Installed model number
                </label>
                <input
                  id="installed-model"
                  type="text"
                  required
                  autoCapitalize="characters"
                  spellCheck={false}
                  aria-describedby="installed-model-hint"
                  value={milestone.installedModelNumber}
                  onChange={(e) => setMilestone({ ...milestone, installedModelNumber: e.target.value })}
                  className={`${inputClass} font-mono`}
                  placeholder="e.g. TPS-3KW-BIFACIAL"
                />
                <span id="installed-model-hint" className="mt-1 block text-xs text-ink-muted">
                  Must match the quoted model: {QUOTED_MODEL_NUMBER}
                </span>
              </div>

              <div>
                <label htmlFor="serial-number" className="mb-1 block text-sm font-semibold text-ink-soft">
                  Serial number
                </label>
                <input
                  id="serial-number"
                  type="text"
                  required
                  autoCapitalize="characters"
                  spellCheck={false}
                  value={milestone.serialNumber}
                  onChange={(e) => setMilestone({ ...milestone, serialNumber: e.target.value })}
                  className={`${inputClass} font-mono`}
                  placeholder="e.g. SN-2026-981249"
                />
              </div>

              <div>
                <label htmlFor="permit-number" className="mb-1 block text-sm font-semibold text-ink-soft">
                  DISCOM net-metering approval number
                </label>
                <input
                  id="permit-number"
                  type="text"
                  required
                  autoCapitalize="characters"
                  spellCheck={false}
                  value={milestone.permitNumber}
                  onChange={(e) => setMilestone({ ...milestone, permitNumber: e.target.value })}
                  className={`${inputClass} font-mono`}
                  placeholder="e.g. UP-DISCOM-NET-2026-9182"
                />
              </div>

              <div className="min-w-0">
                <span className="mb-1 block text-sm font-semibold text-ink-soft">Nameplate photo</span>
                <div className="flex min-h-11 flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-mist px-3 py-2 text-xs text-ink-soft">
                  <span className="min-w-0 break-all font-mono">nameplate_tata_solar_3kw.jpg</span>
                  <span className="flex shrink-0 items-center gap-1 font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> Attached
                  </span>
                </div>
              </div>
            </div>

            <div className="border-t border-line pt-4">
              {milestone.status === "submitted" ? (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <span role="status" className="text-sm font-medium text-amber-800">
                    Evidence submitted. Waiting for homeowner completion sign-off.
                  </span>
                  <button
                    type="button"
                    onClick={simulateHomeownerSignoff}
                    className="inline-flex min-h-11 w-full shrink-0 items-center justify-center rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow hover:bg-blue-700 sm:w-auto"
                  >
                    Simulate homeowner sign-off (demo)
                  </button>
                </div>
              ) : (
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 text-sm font-semibold text-white shadow hover:bg-emerald-700 disabled:opacity-60 sm:w-auto"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  ) : (
                    <UploadCloud className="h-4 w-4" aria-hidden />
                  )}
                  Submit evidence &amp; notify homeowner
                </button>
              )}
            </div>
          </form>
        )}
      </section>
    </main>
  );
}
