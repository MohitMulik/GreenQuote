"use client";

import { useState } from "react";
import Link from "next/link";
import { Building2, ShieldCheck, FileCheck, CheckCircle2, ArrowRight, Lock, Check } from "lucide-react";

const STEPS = [
  { id: 1, label: "Business" },
  { id: 2, label: "Licence & insurance" },
  { id: 3, label: "Payout bank" },
  { id: 4, label: "Agreement" },
] as const;

const inputClass =
  "min-h-11 w-full rounded-xl border border-line px-3 text-sm font-medium text-ink focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500";
const labelClass = "mb-1 block text-sm font-semibold text-ink-soft";
const primaryButtonClass =
  "inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 text-sm font-semibold text-white shadow hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto";
const backButtonClass =
  "inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-line px-4 text-sm font-semibold text-ink-soft hover:bg-mist sm:w-auto";

export default function ContractorOnboardingPage() {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1: Business Profile (FR-201)
  const [business, setBusiness] = useState({
    legalName: "SunVolt Green Energy Pvt. Ltd.",
    tradeName: "SunVolt Solar",
    gstin: "07AAACG1829M1ZF",
    street: "B-42, Sector 62",
    city: "Noida",
    state: "UP",
    zipCode: "201309",
    categories: ["heat_pump", "solar"],
  });

  // Step 2: License & Insurance (FR-203)
  const [compliance, setCompliance] = useState({
    licenseNumber: "MNRE-UP-2024-9182",
    licenseExpiry: "2028-12-31",
    insuranceCarrier: "New India Assurance Co.",
    policyNumber: "POL-NIA-8839210",
    coverageMinor: 1000000000, // ₹1,00,00,000 (1 Crore)
    insuranceExpiry: "2027-06-30",
  });

  // Step 3: Payout Account (FR-204)
  const [bank, setBank] = useState({
    bankName: "State Bank of India (SBI)",
    accountHolder: "SunVolt Green Energy Pvt. Ltd.",
    routingNumber: "SBIN0004052", // IFSC
    accountNumberLastFour: "9921",
    verified: true,
  });

  // Step 4: Agreement (FR-205)
  const [agreementAccepted, setAgreementAccepted] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 text-ink sm:px-6 sm:py-12 lg:px-8">
      {/* Title (contractor KYB, FR-200) */}
      <div className="mb-6 sm:mb-8">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          Register as an installer partner
        </h1>
        <p className="mt-1 text-sm text-ink-soft">
          GreenQuote connects licensed solar and heat pump installers directly with partner clean-energy lenders.
        </p>
      </div>

      {/* Progress Tracker */}
      <ol aria-label="Registration steps" className="mb-6 grid grid-cols-2 gap-2 text-xs font-semibold sm:mb-8 sm:grid-cols-4">
        {STEPS.map((s) => {
          const isCurrent = step === s.id;
          const isDone = step > s.id;
          return (
            <li
              key={s.id}
              aria-current={isCurrent ? "step" : undefined}
              className={`flex min-h-10 items-center gap-2 rounded-xl border px-3 py-2 ${
                isCurrent
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : isDone
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-line bg-white text-ink-muted"
              }`}
            >
              <span
                aria-hidden
                className={`tabular flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] ${
                  isCurrent ? "bg-white/20" : isDone ? "bg-emerald-600 text-white" : "bg-mist"
                }`}
              >
                {isDone ? <Check className="h-3 w-3" /> : s.id}
              </span>
              <span className="min-w-0">
                {s.label}
                {isDone && <span className="sr-only"> (done)</span>}
              </span>
            </li>
          );
        })}
      </ol>

      <div className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-8">
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
              <Building2 className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden /> Business details
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="legal-name" className={labelClass}>
                  Legal business name
                </label>
                <input
                  id="legal-name"
                  type="text"
                  autoComplete="organization"
                  value={business.legalName}
                  onChange={(e) => setBusiness({ ...business, legalName: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="trade-name" className={labelClass}>
                  Trade name (if different)
                </label>
                <input
                  id="trade-name"
                  type="text"
                  value={business.tradeName}
                  onChange={(e) => setBusiness({ ...business, tradeName: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="gstin" className={labelClass}>
                  GSTIN
                </label>
                <input
                  id="gstin"
                  type="text"
                  autoCapitalize="characters"
                  spellCheck={false}
                  maxLength={15}
                  value={business.gstin}
                  onChange={(e) => setBusiness({ ...business, gstin: e.target.value.toUpperCase() })}
                  className={`${inputClass} font-mono uppercase`}
                />
              </div>
              <div>
                <label htmlFor="street" className={labelClass}>
                  Registered address
                </label>
                <input
                  id="street"
                  type="text"
                  autoComplete="street-address"
                  value={business.street}
                  onChange={(e) => setBusiness({ ...business, street: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>
            <div className="flex justify-end pt-4">
              <button type="button" onClick={() => setStep(2)} className={primaryButtonClass}>
                Continue <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
              <FileCheck className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden /> Licence and insurance
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="license-number" className={labelClass}>
                  Empanelment or licence number
                </label>
                <input
                  id="license-number"
                  type="text"
                  autoCapitalize="characters"
                  spellCheck={false}
                  value={compliance.licenseNumber}
                  onChange={(e) => setCompliance({ ...compliance, licenseNumber: e.target.value })}
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label htmlFor="license-expiry" className={labelClass}>
                  Licence valid until
                </label>
                <input
                  id="license-expiry"
                  type="date"
                  value={compliance.licenseExpiry}
                  onChange={(e) => setCompliance({ ...compliance, licenseExpiry: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="insurer" className={labelClass}>
                  Public liability insurer
                </label>
                <input
                  id="insurer"
                  type="text"
                  value={compliance.insuranceCarrier}
                  onChange={(e) => setCompliance({ ...compliance, insuranceCarrier: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="policy-expiry" className={labelClass}>
                  Policy valid until
                </label>
                <input
                  id="policy-expiry"
                  type="date"
                  value={compliance.insuranceExpiry}
                  onChange={(e) => setCompliance({ ...compliance, insuranceExpiry: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 pt-4 sm:flex-row sm:justify-between">
              <button type="button" onClick={() => setStep(1)} className={backButtonClass}>
                Back
              </button>
              <button type="button" onClick={() => setStep(3)} className={primaryButtonClass}>
                Continue <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
              <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden /> Payout bank account
            </h2>
            <div className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="break-words text-sm font-semibold text-ink">{bank.bankName}</p>
                <p className="mt-0.5 break-words text-sm text-ink-soft">
                  Account ending {bank.accountNumberLastFour} · IFSC <span className="font-mono">{bank.routingNumber}</span>
                </p>
              </div>
              <span className="inline-flex w-fit shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> Verified
              </span>
            </div>

            <div className="flex flex-col-reverse gap-3 pt-4 sm:flex-row sm:justify-between">
              <button type="button" onClick={() => setStep(2)} className={backButtonClass}>
                Back
              </button>
              <button type="button" onClick={() => setStep(4)} className={primaryButtonClass}>
                Review agreement <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
              <Lock className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden /> Partner agreement
            </h2>

            {/* Clause references: FR-308 (price parity), FR-603 (buy-down cap), FR-803 (payout release) */}
            <div
              tabIndex={0}
              aria-label="Partner agreement terms"
              className="max-h-56 space-y-2 overflow-y-auto rounded-xl border border-line bg-mist p-4 text-sm leading-relaxed text-ink-soft"
            >
              <p className="font-semibold text-ink">GreenQuote marketplace contractor agreement (v2026.1)</p>
              <p>
                1. Same price for cash and finance: the cash price and the financed price quoted to the customer must be
                identical. No dealer markups, surcharges or inflated equipment costs on financed sales.
              </p>
              <p>
                2. Rate buy-down cap: optional promotional interest rate buy-downs are capped at 5% of the amount financed
                and are shown to the homeowner.
              </p>
              <p>
                3. Payout release: the loan is disbursed after the homeowner confirms completion and the equipment serial
                numbers are verified.
              </p>
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-mist p-3">
              <input
                type="checkbox"
                checked={agreementAccepted}
                onChange={(e) => setAgreementAccepted(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 rounded text-emerald-600 focus:ring-emerald-500"
              />
              <span className="min-w-0 break-words text-sm font-medium text-ink-soft">
                I am an authorised officer of <strong>{business.legalName}</strong>. I accept the platform terms and the
                same-price rule, and I authorise GreenQuote to verify our business (KYB).
              </span>
            </label>

            {submitted ? (
              <div role="status" className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center">
                <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" aria-hidden />
                <h3 className="font-display text-base font-semibold text-ink">Application submitted</h3>
                <p className="mx-auto max-w-sm text-sm text-ink-soft">
                  Our operations team checks your licence and insurance within 4 business hours.
                </p>
                <Link
                  href="/contractor/pipeline"
                  className="mt-2 inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  Go to your pipeline
                </Link>
              </div>
            ) : (
              <div className="flex flex-col-reverse gap-3 pt-4 sm:flex-row sm:justify-between">
                <button type="button" onClick={() => setStep(3)} className={backButtonClass}>
                  Back
                </button>
                <button
                  type="button"
                  disabled={!agreementAccepted}
                  onClick={() => setSubmitted(true)}
                  className={primaryButtonClass}
                >
                  Submit application
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
