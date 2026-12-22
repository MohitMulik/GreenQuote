"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  IndianRupee,
  TrendingUp,
  FileCheck,
  Clock,
  ArrowRight,
  ExternalLink,
  Download,
  Loader2,
  RefreshCw,
  AlertCircle,
  LogIn,
  MessageSquare,
  X,
} from "lucide-react";
import { formatCurrency } from "@greenquote/shared";
import { QuoteChatPanel } from "@/components/quote-chat-panel";
import { apiFetch, readApiError } from "@/lib/api";

interface PipelineDeal {
  id: string;
  customerName: string;
  propertyAddress: string;
  selectedOption: string;
  totalPriceMinor: number;
  financingStatus: string;
  advisorName: string;
  createdAt: string;
  linkToken: string;
}

/** Why the live pipeline couldn't be shown (drives the sample-data banner). */
interface LoadProblem {
  kind: "signed_out" | "forbidden" | "failed";
  message: string;
}

/** Company the sample records belong to. There is no API for the signed-in installer's name yet. */
const DEMO_COMPANY_NAME = "SunVolt Green Energy Pvt. Ltd.";

/** Sample deals, shown only when the live pipeline can't be loaded. */
const DEMO_FALLBACK_DEALS: PipelineDeal[] = [
  {
    id: "qte_demo_101",
    customerName: "Rajesh Kumar Sharma",
    propertyAddress: "B-42, Sector 62, Noida, UP",
    selectedOption: "Better: 3 kW Bifacial Solar System",
    totalPriceMinor: 22000000,
    financingStatus: "Pre-qualified",
    advisorName: "Rahul Sharma",
    createdAt: "2026-11-21",
    linkToken: "demo-token",
  },
  {
    id: "qte_demo_102",
    customerName: "Amit Singhania",
    propertyAddress: "402 Palm Court, Gurgaon, HR",
    selectedOption: "Best: 5 kW Solar + 5 kWh Battery",
    totalPriceMinor: 38000000,
    financingStatus: "Signed",
    advisorName: "Rahul Sharma",
    createdAt: "2026-11-20",
    linkToken: "demo-token",
  },
  {
    id: "qte_demo_103",
    customerName: "Priya Verma",
    propertyAddress: "C-12, Indiranagar, Bengaluru, KA",
    selectedOption: "Good: 2 kW Grid-Tied Solar + AC",
    totalPriceMinor: 15000000,
    financingStatus: "Funded",
    advisorName: "Sanjay Patel",
    createdAt: "2026-11-18",
    linkToken: "demo-token",
  },
  {
    id: "qte_demo_104",
    customerName: "Vikram Malhotra",
    propertyAddress: "Flat 12B, Bandra West, Mumbai, MH",
    selectedOption: "Better: 3 kW Bifacial Solar System",
    totalPriceMinor: 22000000,
    financingStatus: "Sent",
    advisorName: "Rahul Sharma",
    createdAt: "2026-11-21",
    linkToken: "demo-token",
  },
];

const STATUS_FILTERS = [
  { value: "all", label: "All stages" },
  { value: "draft", label: "Draft" },
  { value: "sent", label: "Sent" },
  { value: "viewed", label: "Viewed" },
  { value: "pre-qualified", label: "Pre-qualified" },
  { value: "signed", label: "Signed" },
  { value: "installing", label: "Installing" },
  { value: "funded", label: "Funded" },
];

function hasMilestones(status: string): boolean {
  return status === "Signed" || status === "Funded" || status === "Installing";
}

export default function ContractorPipelinePage() {
  const [deals, setDeals] = useState<PipelineDeal[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadProblem, setLoadProblem] = useState<LoadProblem | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [chatDeal, setChatDeal] = useState<PipelineDeal | null>(null);

  const fetchPipeline = useCallback(async () => {
    setLoading(true);
    setLoadProblem(null);

    const showSample = (problem: LoadProblem) => {
      setLoadProblem(problem);
      setIsDemoMode(true);
      setDeals(DEMO_FALLBACK_DEALS);
    };

    try {
      const res = await apiFetch("/v1/quotes/pipeline");
      if (res.status === 401) {
        // apiFetch already tried to refresh the session, so the user really is signed out.
        showSample({ kind: "signed_out", message: "Your session has ended, so we couldn't load your quotes." });
        return;
      }
      if (res.status === 403) {
        showSample({
          kind: "forbidden",
          message: await readApiError(res, "This account doesn't have access to an installer pipeline."),
        });
        return;
      }
      if (!res.ok) {
        throw new Error(await readApiError(res, `The server returned an error (HTTP ${res.status}).`));
      }
      const data = await res.json();
      if (data.pipeline && Array.isArray(data.pipeline)) {
        interface RawQuoteDoc {
          _id?: string;
          homeowner?: { fullName?: string };
          property?: { streetAddress?: string; city?: string; state?: string };
          options?: Array<{ title?: string; priceMinor?: number }>;
          status?: string;
          createdAt?: string;
          linkToken?: string;
        }

        const mapped: PipelineDeal[] = data.pipeline.map((q: RawQuoteDoc) => {
          const opt = q.options?.[0] || { title: "Custom Solar Solution", priceMinor: 0 };
          const rawStatus = q.status || "draft";
          // Normalize status label to sentence case
          const statusMap: Record<string, string> = {
            draft: "Draft",
            sent: "Sent",
            viewed: "Viewed",
            prequalified: "Pre-qualified",
            signed: "Signed",
            installing: "Installing",
            funded: "Funded",
          };
          const address = q.property
            ? `${q.property.streetAddress || ""}, ${q.property.city || ""}, ${q.property.state || ""}`
            : "Installation Site";

          return {
            id: q._id ? q._id.toString() : "qte_new",
            customerName: q.homeowner?.fullName || "Unverified Customer",
            propertyAddress: address,
            selectedOption: opt.title || "Solar PV System",
            totalPriceMinor: opt.priceMinor || 0,
            financingStatus: statusMap[rawStatus] || "Draft",
            advisorName: "Installer Advisor",
            createdAt: q.createdAt ? new Date(q.createdAt).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
            linkToken: q.linkToken || "demo-token",
          };
        });

        setIsDemoMode(false);
        setDeals(mapped);
      } else {
        setIsDemoMode(false);
        setDeals([]);
      }
    } catch (err: unknown) {
      const message =
        err instanceof TypeError
          ? "We couldn't reach the server. Check your connection."
          : err instanceof Error
            ? err.message
            : "Something went wrong while loading your pipeline.";
      showSample({ kind: "failed", message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPipeline();
  }, [fetchPipeline]);

  // Dynamic KPI Calculations (B-08)
  const totalPipelineMinor = deals.reduce((sum, d) => sum + d.totalPriceMinor, 0);
  const fundedOrSignedMinor = deals
    .filter((d) => d.financingStatus === "Funded" || d.financingStatus === "Signed" || d.financingStatus === "Installing")
    .reduce((sum, d) => sum + d.totalPriceMinor, 0);
  const pendingPayoutsMinor = deals
    .filter((d) => d.financingStatus === "Signed" || d.financingStatus === "Installing")
    .reduce((sum, d) => sum + d.totalPriceMinor, 0);
  const activeCount = deals.length;
  const preQualifiedCount = deals.filter((d) => d.financingStatus === "Pre-qualified").length;
  const signedCount = deals.filter((d) => d.financingStatus === "Signed").length;

  const handleExportCsv = () => {
    // S-09 Remediation: Sanitize formula injection characters (=, +, -, @, \t, \r)
    const sanitizeCsvCell = (val: string | number) => {
      const str = String(val).replace(/"/g, '""');
      if (/^[=+\-@\t\r]/.test(str)) {
        return `"'${str}"`;
      }
      return `"${str}"`;
    };

    const csvRows = [
      ["Quote ID", "Customer Name", "Address", "Quoted System", "Total Price", "Financing Status", "Advisor", "Created At"],
      ...deals.map((d) => [
        sanitizeCsvCell(d.id),
        sanitizeCsvCell(d.customerName),
        sanitizeCsvCell(d.propertyAddress),
        sanitizeCsvCell(d.selectedOption),
        (d.totalPriceMinor / 100).toFixed(2),
        sanitizeCsvCell(d.financingStatus),
        sanitizeCsvCell(d.advisorName),
        sanitizeCsvCell(d.createdAt),
      ]),
    ];
    const csvString = "data:text/csv;charset=utf-8," + csvRows.map((e) => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvString);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `greenquote_monthly_pipeline_${new Date().toISOString().slice(0, 7)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredDeals = deals.filter((d) => {
    const matchesSearch =
      d.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.propertyAddress.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || d.financingStatus.toLowerCase() === statusFilter.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: PipelineDeal["financingStatus"]) => {
    switch (status) {
      case "Funded":
        return "bg-emerald-100 text-emerald-800 border-emerald-300";
      case "Signed":
        return "bg-blue-100 text-blue-800 border-blue-300";
      case "Pre-qualified":
        return "bg-purple-100 text-purple-800 border-purple-300";
      case "Sent":
        return "bg-amber-100 text-amber-800 border-amber-300";
      case "Installing":
        return "bg-sky-100 text-sky-800 border-sky-300";
      default:
        return "bg-slate-100 text-slate-800 border-slate-300";
    }
  };

  const subtitle = loading
    ? "Loading your quotes…"
    : isDemoMode
      ? `Sample quotes for ${DEMO_COMPANY_NAME}`
      : `${activeCount} ${activeCount === 1 ? "quote" : "quotes"} · financing status and payouts in one place`;

  const hasFilters = searchTerm.trim() !== "" || statusFilter !== "all";

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 text-ink sm:px-6 sm:py-8 lg:px-8">
      {/* Page title */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Pipeline</h1>
          <p className="mt-1 break-words text-sm text-ink-soft">{subtitle}</p>
        </div>
        <Link
          href="/contractor/quote/new"
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-leaf px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-leaf-dark sm:w-auto sm:shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden />
          <span>Create new quote</span>
        </Link>
      </div>

      {/* Sample-data banner: only when the live pipeline failed to load */}
      {isDemoMode && loadProblem && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex min-w-0 items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden />
            <div className="min-w-0">
              <p className="font-semibold">You&apos;re looking at sample quotes</p>
              <p className="mt-0.5 break-words text-amber-900">
                {loadProblem.message}{" "}
                {loadProblem.kind === "failed"
                  ? "Try again in a moment."
                  : loadProblem.kind === "forbidden"
                    ? "Sign in with an installer account to see your quotes."
                    : "Sign in again to see your live pipeline."}
              </p>
            </div>
          </div>
          {loadProblem.kind === "failed" ? (
            <button
              type="button"
              onClick={fetchPipeline}
              disabled={loading}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-amber-400 bg-white px-4 font-semibold text-amber-950 transition-colors hover:bg-amber-100 disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden />
              Try again
            </button>
          ) : (
            <Link
              href="/contractor/login"
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-amber-400 bg-white px-4 font-semibold text-amber-950 transition-colors hover:bg-amber-100"
            >
              <LogIn className="h-4 w-4" aria-hidden />
              Sign in
            </Link>
          )}
        </div>
      )}

      {/* Loading Spinner */}
      {loading && (
        <div
          role="status"
          className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-white p-8 shadow-sm"
        >
          <Loader2 className="h-6 w-6 animate-spin text-leaf" aria-hidden />
          <p className="text-sm font-semibold text-ink-soft">Loading your pipeline…</p>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        <div className="min-w-0 rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-2 flex items-start justify-between gap-2 text-ink-muted">
            <span className="text-xs font-semibold sm:text-sm">Pipeline value</span>
            <IndianRupee className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
          </div>
          <div className="tabular break-words font-display text-xl font-semibold text-ink sm:text-2xl">
            {formatCurrency(totalPipelineMinor)}
          </div>
          <span className="tabular mt-1 block text-xs font-medium text-emerald-700">
            {formatCurrency(fundedOrSignedMinor)} signed or funded
          </span>
        </div>

        <div className="min-w-0 rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-2 flex items-start justify-between gap-2 text-ink-muted">
            <span className="text-xs font-semibold sm:text-sm">Close rate lift</span>
            <TrendingUp className="h-4 w-4 shrink-0 text-blue-600" aria-hidden />
          </div>
          <div className="tabular font-display text-xl font-semibold text-ink sm:text-2xl">+14.2%</div>
          <span className="mt-1 block text-xs font-medium text-blue-700">Platform average vs. cash-only quotes</span>
        </div>

        <div className="min-w-0 rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-2 flex items-start justify-between gap-2 text-ink-muted">
            <span className="text-xs font-semibold sm:text-sm">Active quotes</span>
            <FileCheck className="h-4 w-4 shrink-0 text-purple-600" aria-hidden />
          </div>
          <div className="tabular font-display text-xl font-semibold text-ink sm:text-2xl">{activeCount}</div>
          <span className="tabular mt-1 block text-xs font-medium text-purple-700">
            {preQualifiedCount} pre-qualified, {signedCount} signed
          </span>
        </div>

        <div className="min-w-0 rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-2 flex items-start justify-between gap-2 text-ink-muted">
            <span className="text-xs font-semibold sm:text-sm">Pending payouts</span>
            <Clock className="h-4 w-4 shrink-0 text-amber-600" aria-hidden />
          </div>
          <div className="tabular break-words font-display text-xl font-semibold text-ink sm:text-2xl">
            {formatCurrency(pendingPayoutsMinor)}
          </div>
          <span className="mt-1 block text-xs font-medium text-amber-700">Awaiting milestone sign-off</span>
        </div>
      </div>

      {/* Pipeline Controls & Search */}
      <section aria-label="Quotes" className="space-y-4 rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative min-w-0 flex-1 sm:max-w-md">
            <label htmlFor="pipeline-search" className="sr-only">
              Search by customer name or address
            </label>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" aria-hidden />
            <input
              id="pipeline-search"
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search customer or address"
              className="min-h-11 w-full rounded-xl border border-line pl-9 pr-3 text-sm focus:border-leaf focus:ring-1 focus:ring-leaf"
            />
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="pipeline-status" className="sr-only">
              Filter by stage
            </label>
            <select
              id="pipeline-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="min-h-11 min-w-0 flex-1 rounded-xl border border-line px-3 text-sm text-ink-soft focus:border-leaf focus:ring-1 focus:ring-leaf sm:flex-none"
            >
              {STATUS_FILTERS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={deals.length === 0}
              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-line px-3 text-sm font-semibold text-ink-soft transition-colors hover:bg-mist disabled:opacity-50"
            >
              <Download className="h-4 w-4 text-ink-muted" aria-hidden />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Empty states */}
        {!loading && deals.length === 0 && (
          <div className="rounded-xl border border-dashed border-line px-4 py-10 text-center">
            <p className="font-display text-lg font-semibold text-ink">No quotes yet</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-ink-soft">
              Build a Good / Better / Best quote with subsidy and EMI options, then send it to your customer.
            </p>
            <Link
              href="/contractor/quote/new"
              className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-leaf px-4 text-sm font-semibold text-white hover:bg-leaf-dark"
            >
              <Plus className="h-4 w-4" aria-hidden />
              Start your first quote
            </Link>
          </div>
        )}

        {!loading && deals.length > 0 && filteredDeals.length === 0 && (
          <div className="rounded-xl border border-dashed border-line px-4 py-8 text-center">
            <p className="font-semibold text-ink">No quotes match these filters</p>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  setStatusFilter("all");
                }}
                className="mt-3 inline-flex min-h-10 items-center rounded-xl px-3 text-sm font-semibold text-leaf hover:bg-leaf-light"
              >
                Clear filters
              </button>
            )}
          </div>
        )}

        {/* Mobile Deals Cards (md:hidden) */}
        {filteredDeals.length > 0 && (
          <ul className="block space-y-3 md:hidden">
            {filteredDeals.map((deal) => (
              <li key={deal.id} className="space-y-3 rounded-xl border border-line bg-mist/50 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="block break-words text-sm font-semibold text-ink">{deal.customerName}</span>
                    <span className="block break-words text-xs text-ink-muted">{deal.propertyAddress}</span>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${getStatusBadge(
                      deal.financingStatus
                    )}`}
                  >
                    {deal.financingStatus}
                  </span>
                </div>

                <dl className="space-y-1.5 rounded-lg border border-line bg-white p-3 text-xs">
                  <div className="flex justify-between gap-3">
                    <dt className="shrink-0 text-ink-muted">System</dt>
                    <dd className="min-w-0 break-words text-right font-medium text-ink-soft">{deal.selectedOption}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="shrink-0 text-ink-muted">Total price</dt>
                    <dd className="tabular font-semibold text-ink">{formatCurrency(deal.totalPriceMinor, "INR")}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="shrink-0 text-ink-muted">Advisor</dt>
                    <dd className="min-w-0 truncate text-ink-soft">{deal.advisorName}</dd>
                  </div>
                </dl>

                <div className="flex flex-wrap items-center gap-2">
                  {hasMilestones(deal.financingStatus) && (
                    <Link
                      href={`/contractor/milestones/${deal.id}`}
                      className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
                    >
                      <span>Milestones</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                    </Link>
                  )}
                  {!isDemoMode && (
                    <button
                      type="button"
                      onClick={() => setChatDeal(deal)}
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-line bg-white px-3 text-xs font-semibold text-ink hover:bg-mist"
                    >
                      <MessageSquare className="h-3.5 w-3.5" aria-hidden />
                      <span>Chat</span>
                    </button>
                  )}
                  <Link
                    href={`/quote/${deal.linkToken}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-brand-100 bg-brand-50 px-3 text-xs font-semibold text-brand-700 transition-colors hover:bg-brand-100"
                  >
                    <span>Customer link</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                    <span className="sr-only">(opens in a new tab)</span>
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}

        {/* Desktop Deals Table (hidden md:block) */}
        {filteredDeals.length > 0 && (
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs font-semibold text-ink-muted">
                  <th scope="col" className="px-4 py-3">Customer and location</th>
                  <th scope="col" className="px-4 py-3">Quoted system</th>
                  <th scope="col" className="px-4 py-3">Total price</th>
                  <th scope="col" className="px-4 py-3">Financing status</th>
                  <th scope="col" className="px-4 py-3">Advisor</th>
                  <th scope="col" className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredDeals.map((deal) => (
                  <tr key={deal.id} className="transition-colors hover:bg-mist/70">
                    <td className="px-4 py-4">
                      <span className="block font-semibold text-ink">{deal.customerName}</span>
                      <span className="text-xs text-ink-muted">{deal.propertyAddress}</span>
                    </td>
                    <td className="px-4 py-4 text-xs font-medium text-ink-soft">{deal.selectedOption}</td>
                    <td className="tabular whitespace-nowrap px-4 py-4 font-semibold text-ink">
                      {formatCurrency(deal.totalPriceMinor, "INR")}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold ${getStatusBadge(
                          deal.financingStatus
                        )}`}
                      >
                        {deal.financingStatus}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-xs text-ink-soft">{deal.advisorName}</td>
                    <td className="px-4 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {hasMilestones(deal.financingStatus) && (
                          <Link
                            href={`/contractor/milestones/${deal.id}`}
                            className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-lg bg-emerald-50 px-3 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
                          >
                            <span>Milestones</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                          </Link>
                        )}
                        {!isDemoMode && (
                          <button
                            type="button"
                            onClick={() => setChatDeal(deal)}
                            className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-lg border border-line bg-white px-3 text-xs font-semibold text-ink transition-colors hover:bg-mist"
                          >
                            <MessageSquare className="h-3.5 w-3.5" aria-hidden />
                            <span>Chat</span>
                          </button>
                        )}
                        <Link
                          href={`/quote/${deal.linkToken}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-lg bg-brand-50 px-3 text-xs font-semibold text-brand-700 transition-colors hover:bg-brand-100"
                        >
                          <span>Customer link</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                          <span className="sr-only">(opens in a new tab)</span>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {chatDeal && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setChatDeal(null);
          }}
        >
          <div className="w-full max-w-lg rounded-t-2xl bg-mist p-4 shadow-xl sm:rounded-2xl">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold text-ink">
                {chatDeal.customerName} · {chatDeal.selectedOption}
              </p>
              <button
                type="button"
                onClick={() => setChatDeal(null)}
                aria-label="Close chat"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted hover:bg-white hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
            <QuoteChatPanel
              quoteId={chatDeal.id}
              title="Homeowner messages"
              placeholder="Reply to the homeowner…"
            />
          </div>
        </div>
      )}
    </main>
  );
}
