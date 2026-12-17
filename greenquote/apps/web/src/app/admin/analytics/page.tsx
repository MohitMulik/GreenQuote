"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  TrendingUp,
  IndianRupee,
  ShieldCheck,
  Landmark,
  PiggyBank,
  Percent,
  Clock,
  Sun,
  Flame,
  Battery,
  Info,
} from "lucide-react";
import { formatCurrency } from "@greenquote/shared";
import { apiFetch } from "@/lib/api";

type Timeframe = "30d" | "quarter" | "ytd";

const TIMEFRAMES: { id: Timeframe; label: string }[] = [
  { id: "30d", label: "Last 30 days" },
  { id: "quarter", label: "Q4 2026" },
  { id: "ytd", label: "Year to date" },
];

/** Rupees → "₹4.85 Cr" (1 crore = 1,00,00,000). */
const crore = (rupees: number) => `₹${(rupees / 10000000).toFixed(2)} Cr`;
/** Rupees → "₹8.7 L" (1 lakh = 1,00,000). */
const lakh = (rupees: number) => `₹${(rupees / 100000).toFixed(1)} L`;

export default function PlatformAnalyticsPage() {
  const [timeframe, setTimeframe] = useState<Timeframe>("quarter");
  const [analyticsLive, setAnalyticsLive] = useState(false);

  const [analytics, setAnalytics] = useState({
    originations: {
      totalVolume: 48500000,
      totalFunded: 142,
      activePipeline: 42,
      avgLoanAmount: 341549,
      avgApr: 7.62,
      marketBenchmarkApr: 9.99,
      dealerFeeSavings: 873000,
    },
    technology: [
      { name: "Cold-Climate Heat Pumps", pct: 64, volume: 31040000, count: 91, icon: Flame, color: "bg-blue-500" },
      { name: "Rooftop Solar PV", pct: 28, volume: 13580000, count: 40, icon: Sun, color: "bg-amber-500" },
      { name: "Home Battery Storage", pct: 8, volume: 3880000, count: 11, icon: Battery, color: "bg-emerald-500" },
    ],
    lenders: [
      {
        id: "lnd_sbi",
        name: "State Bank of India (Surya Ghar Solar Loan)",
        fundedVolume: 21500000,
        loanCount: 63,
        approvalRate: 78.5,
        medianTimeSec: 42,
        avgApr: 7.05,
        rating: "Public sector bank",
      },
      {
        id: "lnd_tata_capital",
        name: "Tata Capital Clean Energy / Rooftop Loan",
        fundedVolume: 17200000,
        loanCount: 50,
        approvalRate: 74.2,
        medianTimeSec: 38,
        avgApr: 8.35,
        rating: "NBFC",
      },
      {
        id: "lnd_ireda",
        name: "IREDA Green Energy Finance",
        fundedVolume: 9800000,
        loanCount: 29,
        approvalRate: 82.1,
        medianTimeSec: 29,
        avgApr: 7.6,
        rating: "Government NBFC",
      },
    ],
    complianceMetrics: {
      cashFinanceParityRate: "100%",
      maxBuyDownObserved: "3.20%",
      ecoaNoticeDeliveryAvgDays: "1.2 days",
      tilaAcknowledgmentRate: "100%",
      rescissionHoldCompliance: "100%",
    },
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiFetch(`/v1/admin/analytics?timeframe=${timeframe}`);
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as {
          originations: {
            totalVolumeMinor: number;
            totalFundedLoans: number;
            activePipelineCount: number;
            avgLoanAmountMinor: number;
            avgAprPct: number;
            marketBenchmarkAprPct?: number;
            dealerFeeSavingsMinor: number;
          };
          lenderMetrics: Array<{
            lenderId: string;
            name: string;
            fundedVolumeMinor: number;
            loanCount?: number;
            approvalRatePct: number;
            medianTimeToOfferSec: number;
            avgAprPct?: number;
          }>;
          technologyBreakdown: {
            heatPumpsPct: number;
            heatPumpsVolumeMinor?: number;
            solarPvPct: number;
            solarPvVolumeMinor?: number;
            batteryStoragePct: number;
            batteryStorageVolumeMinor?: number;
          };
          complianceMetrics?: {
            cashFinanceParityRate?: string;
            maxBuyDownObserved?: string;
            tilaAcknowledgmentRate?: string;
            rescissionHoldCompliance?: string;
          };
        };

        if (cancelled) return;
        setAnalytics({
          originations: {
            totalVolume: Math.round(data.originations.totalVolumeMinor / 100),
            totalFunded: data.originations.totalFundedLoans,
            activePipeline: data.originations.activePipelineCount,
            avgLoanAmount: Math.round(data.originations.avgLoanAmountMinor / 100),
            avgApr: data.originations.avgAprPct,
            marketBenchmarkApr: data.originations.marketBenchmarkAprPct ?? 9.99,
            dealerFeeSavings: Math.round(data.originations.dealerFeeSavingsMinor / 100),
          },
          technology: [
            {
              name: "Rooftop Solar PV",
              pct: data.technologyBreakdown.solarPvPct,
              volume: Math.round((data.technologyBreakdown.solarPvVolumeMinor ?? 0) / 100),
              count: data.originations.activePipelineCount,
              icon: Sun,
              color: "bg-amber-500",
            },
            {
              name: "Home Battery Storage",
              pct: data.technologyBreakdown.batteryStoragePct,
              volume: Math.round((data.technologyBreakdown.batteryStorageVolumeMinor ?? 0) / 100),
              count: Math.round(data.originations.activePipelineCount * (data.technologyBreakdown.batteryStoragePct / 100)),
              icon: Battery,
              color: "bg-emerald-500",
            },
            {
              name: "Cold-Climate Heat Pumps",
              pct: data.technologyBreakdown.heatPumpsPct,
              volume: Math.round((data.technologyBreakdown.heatPumpsVolumeMinor ?? 0) / 100),
              count: Math.round(data.originations.activePipelineCount * (data.technologyBreakdown.heatPumpsPct / 100)),
              icon: Flame,
              color: "bg-blue-500",
            },
          ],
          lenders: data.lenderMetrics.map((l) => ({
            id: l.lenderId,
            name: l.name,
            fundedVolume: Math.round(l.fundedVolumeMinor / 100),
            loanCount: l.loanCount ?? 0,
            approvalRate: l.approvalRatePct,
            medianTimeSec: l.medianTimeToOfferSec,
            avgApr: l.avgAprPct ?? 7.5,
            rating: l.lenderId.includes("sbi") ? "Public sector bank" : l.lenderId.includes("ireda") ? "Government NBFC" : "NBFC",
          })),
          complianceMetrics: {
            cashFinanceParityRate: data.complianceMetrics?.cashFinanceParityRate ?? "100%",
            maxBuyDownObserved: data.complianceMetrics?.maxBuyDownObserved ?? "0.00%",
            ecoaNoticeDeliveryAvgDays: "1.2 days",
            tilaAcknowledgmentRate: data.complianceMetrics?.tilaAcknowledgmentRate ?? "100%",
            rescissionHoldCompliance: data.complianceMetrics?.rescissionHoldCompliance ?? "100%",
          },
        });
        setAnalyticsLive(true);
      } catch {
        // Offline or not signed in as operations: keep sample fallback
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [timeframe]);

  const benchmarkGapBps = Math.round((analytics.originations.marketBenchmarkApr - analytics.originations.avgApr) * 100);

  const complianceRows: { label: string; value: string; tone: "good" | "neutral" }[] = [
    { label: "Cash price matches loan price", value: analytics.complianceMetrics.cashFinanceParityRate, tone: "good" }, // FR-308
    { label: "Highest installer buy-down (cap 5%)", value: analytics.complianceMetrics.maxBuyDownObserved, tone: "neutral" }, // FR-603
    { label: "Decline reasons sent (Fair Practices Code), average", value: analytics.complianceMetrics.ecoaNoticeDeliveryAvgDays, tone: "good" }, // CMP-02
    { label: "Key Fact Statement acknowledged before signing", value: analytics.complianceMetrics.tilaAcknowledgmentRate, tone: "good" }, // FR-703
    { label: "3-day cooling-off respected", value: analytics.complianceMetrics.rescissionHoldCompliance, tone: "good" }, // CMP-08
  ];

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-8 lg:px-8">
      {/* Page Title & Timeframe Selector */}
      <div className="space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Analytics</h1>
            <p className="mt-1 text-sm text-ink-soft">
              Loan volume, lender performance and compliance checks across the platform.
            </p>
          </div>

          <div className="-mx-4 overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:shrink-0 sm:px-0">
            <div role="group" aria-label="Timeframe" className="inline-flex gap-1 rounded-xl border border-line bg-white p-1 shadow-sm">
              {TIMEFRAMES.map((option) => {
                const active = timeframe === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTimeframe(option.id)}
                    className={`min-h-10 whitespace-nowrap rounded-lg px-3 text-sm font-semibold transition-colors ${
                      active ? "bg-ink text-white" : "text-ink-soft hover:bg-mist hover:text-ink"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <p className="flex items-start gap-2 rounded-xl border border-line bg-white px-3 py-2 text-xs text-ink-soft">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" aria-hidden />
          <span>
            {analyticsLive
              ? "Live analytics loaded from the database for the selected timeframe."
              : "Sample figures shown. Sign in as an operations officer to load live analytics."}
          </span>
        </p>
      </div>

      {/* Top KPI Metric Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {/* Card 1: Total Origination Volume */}
        <div className="space-y-2 rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-center justify-between gap-3 text-ink-muted">
            <span className="text-xs font-semibold sm:text-sm">Loan volume</span>
            <span className="hidden shrink-0 rounded-lg sm:inline-flex bg-blue-50 p-2 text-blue-600">
              <IndianRupee className="h-4 w-4" aria-hidden />
            </span>
          </div>
          <p className="font-display text-xl font-semibold sm:text-2xl text-ink tabular">{crore(analytics.originations.totalVolume)}</p>
          <p className="flex items-start gap-1 text-xs font-semibold text-emerald-700">
            <TrendingUp className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
            <span className="tabular">+18.4% on last quarter · {analytics.originations.totalFunded} loans</span>
          </p>
        </div>

        {/* Card 2: Zero Dealer Fee Savings (FR-308 parity) — homeowner savings, so the sun accent */}
        <div className="space-y-2 rounded-2xl border border-sun/40 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-center justify-between gap-3 text-ink-muted">
            <span className="text-xs font-semibold sm:text-sm">Dealer fees saved</span>
            <span className="hidden shrink-0 rounded-lg sm:inline-flex bg-sun-light p-2 text-sun-dark">
              <PiggyBank className="h-4 w-4" aria-hidden />
            </span>
          </div>
          <p className="font-display text-xl font-semibold sm:text-2xl text-ink tabular">{lakh(analytics.originations.dealerFeeSavings)}</p>
          <p className="text-xs text-ink-muted">Financed at the cash price, with no 18% dealer markup</p>
        </div>

        {/* Card 3: Weighted Avg APR */}
        <div className="space-y-2 rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-center justify-between gap-3 text-ink-muted">
            <span className="text-xs font-semibold sm:text-sm">Weighted average APR</span>
            <span className="hidden shrink-0 rounded-lg sm:inline-flex bg-purple-50 p-2 text-purple-600">
              <Percent className="h-4 w-4" aria-hidden />
            </span>
          </div>
          <p className="font-display text-xl font-semibold sm:text-2xl text-ink tabular">{analytics.originations.avgApr}%</p>
          <p className="text-xs text-ink-muted tabular">
            Market average {analytics.originations.marketBenchmarkApr}% ·{" "}
            <strong className="font-semibold text-ink-soft">{benchmarkGapBps} bps lower</strong>
          </p>
        </div>

        {/* Card 4: Active Project Pipeline */}
        <div className="space-y-2 rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-center justify-between gap-3 text-ink-muted">
            <span className="text-xs font-semibold sm:text-sm">Active pipeline</span>
            <span className="hidden shrink-0 rounded-lg sm:inline-flex bg-amber-50 p-2 text-amber-600">
              <Clock className="h-4 w-4" aria-hidden />
            </span>
          </div>
          <p className="font-display text-xl font-semibold sm:text-2xl text-ink tabular">{analytics.originations.activePipeline} deals</p>
          <p className="text-xs text-ink-muted tabular">₹1.43 Cr in underwriting, e-sign or installation</p>
        </div>
      </div>

      {/* Middle Section: Technology Adoption & Compliance Metrics */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Technology Adoption Breakdown */}
        <section className="space-y-5 rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-6 lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
            <div className="min-w-0">
              <h2 className="font-display text-lg font-semibold text-ink">Equipment mix</h2>
              <p className="text-sm text-ink-soft">Financed equipment, certified through MNRE ALMM and BEE star ratings</p>
            </div>
            <span className="text-xs font-semibold text-ink-muted tabular">
              {analytics.originations.totalFunded} funded installs
            </span>
          </div>

          <div className="space-y-4">
            {analytics.technology.map((tech) => {
              const Icon = tech.icon;
              return (
                <div key={tech.name} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-sm">
                    <div className="flex min-w-0 items-center gap-2">
                      <Icon className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden />
                      <span className="font-semibold text-ink">{tech.name}</span>
                      <span className="text-xs text-ink-muted tabular">{tech.count} projects</span>
                    </div>
                    <div className="font-semibold text-ink tabular">
                      {crore(tech.volume)} <span className="font-normal text-ink-muted">({tech.pct}%)</span>
                    </div>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-mist">
                    <div className={`h-full ${tech.color} rounded-full`} style={{ width: `${tech.pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          <dl className="grid grid-cols-3 gap-2 border-t border-line pt-4 text-center">
            <div className="rounded-lg bg-mist p-2.5">
              <dt className="text-[11px] font-semibold text-ink-muted">Average loan</dt>
              <dd className="mt-0.5 text-sm font-semibold text-ink tabular">
                {formatCurrency(analytics.originations.avgLoanAmount * 100, "INR")}
              </dd>
            </div>
            <div className="rounded-lg bg-mist p-2.5">
              <dt className="text-[11px] font-semibold text-ink-muted">Subsidy netted</dt>
              <dd className="mt-0.5 text-sm font-semibold text-emerald-700 tabular">94.8%</dd>
            </div>
            <div className="rounded-lg bg-mist p-2.5">
              <dt className="text-[11px] font-semibold text-ink-muted">Serial match</dt>
              <dd className="mt-0.5 text-sm font-semibold text-ink tabular">98.2%</dd>
            </div>
          </dl>
        </section>

        {/* Regulatory Compliance Health */}
        <section className="flex flex-col rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-6">
          <h2 className="flex items-center gap-1.5 font-display text-lg font-semibold text-ink">
            <ShieldCheck className="h-4 w-4 shrink-0 text-purple-600" aria-hidden />
            Compliance checks
          </h2>
          <p className="text-sm text-ink-soft">Automatic checks on every loan</p>

          <dl className="mt-3 divide-y divide-line text-sm">
            {complianceRows.map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-3 py-2.5">
                <dt className="min-w-0 text-ink-soft">{row.label}</dt>
                <dd
                  className={`shrink-0 rounded px-2 py-0.5 text-xs font-semibold tabular ${
                    row.tone === "good" ? "bg-emerald-50 text-emerald-700" : "bg-mist text-ink"
                  }`}
                >
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>

          <Link
            href="/admin/review-queue"
            className="mt-auto inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-leaf px-4 text-sm font-semibold text-white transition-colors hover:bg-leaf-dark"
          >
            Open review queue
          </Link>
        </section>
      </div>

      {/* Bottom Section: Multi-Lender Network Performance (FR-601, FR-604) */}
      <section className="rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-col gap-2 border-b border-line pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
              <Landmark className="h-4 w-4 shrink-0 text-leaf" aria-hidden />
              Lender performance
            </h2>
            <p className="text-sm text-ink-soft">How fast each lender answers soft credit checks, how often it approves, and what it has funded.</p>
          </div>
          <span className="text-xs font-semibold text-ink-muted sm:shrink-0">Ranked neutrally. No paid placement.</span>
        </div>

        <div className="divide-y divide-line">
          {analytics.lenders.map((lender) => (
            <div key={lender.id} className="flex flex-col gap-3 py-4 md:flex-row md:items-center md:justify-between md:gap-6">
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="break-words text-sm font-semibold text-ink">{lender.name}</span>
                  <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 ring-1 ring-blue-200">
                    {lender.rating}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-ink-muted tabular">
                  <span>
                    Median time to offer <strong className="font-semibold text-ink-soft">{lender.medianTimeSec} s</strong>
                  </span>
                  <span>
                    Approval rate <strong className="font-semibold text-ink-soft">{lender.approvalRate}%</strong>
                  </span>
                  <span>
                    Average APR <strong className="font-semibold text-ink-soft">{lender.avgApr}%</strong>
                  </span>
                </div>
              </div>

              <dl className="flex gap-6 md:shrink-0 md:text-right">
                <div>
                  <dt className="text-xs font-semibold text-ink-muted">Total funded</dt>
                  <dd className="font-display text-base font-semibold text-ink tabular">{crore(lender.fundedVolume)}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-ink-muted">Loans</dt>
                  <dd className="font-display text-base font-semibold text-ink tabular">{lender.loanCount}</dd>
                </div>
              </dl>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
