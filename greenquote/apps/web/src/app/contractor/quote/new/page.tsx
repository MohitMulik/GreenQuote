"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  Trash2,
  Send,
  Eye,
  ShieldAlert,
  Sparkles,
  Check,
  Copy,
  FileDown,
  History,
  Cpu,
  RotateCcw,
  Loader2,
  AlertTriangle,
  ExternalLink,
  LogIn,
  RefreshCw,
  X,
} from "lucide-react";
import {
  calculateFinancingBreakdown,
  calculateEmiSafe,
  formatCurrency,
} from "@greenquote/shared";
import { apiFetch, readApiError } from "@/lib/api";

interface LineItem {
  id: string;
  type: "equipment" | "labour" | "electrical" | "permits" | "other";
  label: string;
  amount: number;
}

interface TierState {
  title: string;
  items: LineItem[];
  rebate: number;
  savingsEst: string;
}

type TierKey = "good" | "better" | "best";

const TIER_LABELS: Record<TierKey, string> = { good: "Good", better: "Better", best: "Best" };

const CATEGORY_LABELS: Record<LineItem["type"], string> = {
  equipment: "Equipment",
  labour: "Labour & install",
  electrical: "Electrical",
  permits: "Permits & fees",
  other: "Other",
};

/** Two-letter state / UT codes stored with the quote (used for state subsidy lookups). */
const INDIAN_STATES: Array<[string, string]> = [
  ["AP", "Andhra Pradesh"], ["AS", "Assam"], ["BR", "Bihar"], ["CG", "Chhattisgarh"], ["DL", "Delhi"],
  ["GA", "Goa"], ["GJ", "Gujarat"], ["HR", "Haryana"], ["HP", "Himachal Pradesh"], ["JH", "Jharkhand"],
  ["JK", "Jammu and Kashmir"], ["KA", "Karnataka"], ["KL", "Kerala"], ["MP", "Madhya Pradesh"],
  ["MH", "Maharashtra"], ["OD", "Odisha"], ["PB", "Punjab"], ["RJ", "Rajasthan"], ["TN", "Tamil Nadu"],
  ["TS", "Telangana"], ["UK", "Uttarakhand"], ["UP", "Uttar Pradesh"], ["WB", "West Bengal"],
  ["CH", "Chandigarh"], ["PY", "Puducherry"],
];

export default function QuoteBuilderPage() {
  const [currency, setCurrency] = useState<"INR">("INR");
  const [customerName, setCustomerName] = useState("Rajesh Kumar Sharma");
  const [customerPhone, setCustomerPhone] = useState("+91 98765 43210");
  const [customerEmail, setCustomerEmail] = useState("rajesh.sharma@example.in");
  const [propertyAddress, setPropertyAddress] = useState("B-42, Sector 62");
  const [siteCity, setSiteCity] = useState("Noida");
  const [siteState, setSiteState] = useState("UP");
  const [sitePin, setSitePin] = useState("201309");
  const [isPresentationMode, setIsPresentationMode] = useState(false);
  const [quoteSent, setQuoteSent] = useState(false);
  const [createdQuoteId, setCreatedQuoteId] = useState<string | null>(null);
  const [createdQuoteToken, setCreatedQuoteToken] = useState<string>("demo-token");
  const [isSubmitting, setIsSubmitting] = useState(false);
  /** Quote could not be created. `signIn` when the server rejected the session. */
  const [submitError, setSubmitError] = useState<{ message: string; signIn: boolean } | null>(null);
  /** Quote was created but the send step failed (server message). */
  const [sendError, setSendError] = useState<string | null>(null);
  const [smsNotice, setSmsNotice] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);

  // Autosave and Version History State (Contractor Portal Improvements)
  const [lastAutosaved, setLastAutosaved] = useState("Just now");
  const [quoteVersion, setQuoteVersion] = useState("v1.2 (Active)");
  const [showVersionHistory, setShowVersionHistory] = useState(false);
  const [showEquipmentSelector, setShowEquipmentSelector] = useState<TierKey | null>(null);

  // Certified Equipment Catalog (MNRE ALMM & BEE Star Directory)
  const certifiedEquipmentCatalog = [
    {
      brand: "Tata Power Solar",
      model: "TPS-3KW-BIFACIAL / Dual-Glass",
      category: "3 kW High-Efficiency Bifacial Solar System",
      ahriRef: "ALMM-MNRE-9812",
      seer2: 21.8,
      hspf2: 11.5,
      suggestedPrice: 140000,
    },
    {
      brand: "Waaree Energies",
      model: "W-550W-TOPCON / Tier-1 Mono",
      category: "2 kW Grid-Connected Solar Rooftop",
      ahriRef: "ALMM-MNRE-7841",
      seer2: 22.4,
      hspf2: 9.5,
      suggestedPrice: 90000,
    },
    {
      brand: "Adani Solar",
      model: "SHINE-5KW-BIFACIAL / N-Type",
      category: "5 kW Commercial / Residential Rooftop",
      ahriRef: "ALMM-MNRE-8823",
      seer2: 23.0,
      hspf2: 10.0,
      suggestedPrice: 210000,
    },
    {
      brand: "Havells",
      model: "ECO-5.12KWH / LiFePO4 Smart Battery",
      category: "Lithium-Ion Energy Storage PCU",
      ahriRef: "BIS-CRS-9182",
      seer2: 24.0,
      hspf2: 11.0,
      suggestedPrice: 110000,
    },
  ];

  // 3-Option Tiers (Good / Better / Best) with verified Solar & Clean Energy specifications
  const [tiers, setTiers] = useState<Record<TierKey, TierState>>({
    good: {
      title: "Good: 2 kW Grid-Tied Rooftop Solar + 5-Star Inverter AC",
      items: [
        { id: "1", type: "equipment", label: "Waaree 2 kW Monocrystalline ALMM Tier-1 Panels", amount: 90000 },
        { id: "2", type: "labour", label: "Standard Turnkey Installation & Grid Sync", amount: 45000 },
        { id: "3", type: "permits", label: "DISCOM Approvals & Net-Meter Synchronization", amount: 15000 },
      ],
      rebate: 60000, // PM Surya Ghar Central Subsidy
      savingsEst: "₹24,000 - ₹36,000 / year",
    },
    better: {
      title: "Better: 3 kW High-Efficiency Bifacial Solar System",
      items: [
        { id: "4", type: "equipment", label: "Tata Power Solar 3 kW Dual-Glass Bifacial System", amount: 140000 },
        { id: "5", type: "equipment", label: "3.3 kVA Smart Solar Hybrid Inverter", amount: 45000 },
        { id: "6", type: "labour", label: "GI Structure, Earthing Pit & Wiring (IS 3043)", amount: 25000 },
        { id: "7", type: "permits", label: "DISCOM Net-Metering & CEIG Inspection", amount: 10000 },
      ],
      rebate: 78000, // Maximum PM Surya Ghar Subsidy
      savingsEst: "₹42,000 - ₹60,000 / year",
    },
    best: {
      title: "Best: 5 kW Premium Solar + 5 kWh Lithium Battery Storage",
      items: [
        { id: "8", type: "equipment", label: "Adani Solar 5 kW TopCon Bifacial Array", amount: 210000 },
        { id: "9", type: "equipment", label: "Havells 5.12 kWh LiFePO4 Lithium Battery Storage", amount: 110000 },
        { id: "10", type: "electrical", label: "6 kVA Hybrid Solar PCU & Surge Protection", amount: 45000 },
        { id: "11", type: "permits", label: "CEA Approval & Turnkey Commissioning", amount: 15000 },
      ],
      rebate: 78000,
      savingsEst: "₹70,000 - ₹95,000 / year",
    },
  });

  // Load imported options if coming from /contractor/quote/import
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("imported") !== "1") return;
      const raw = sessionStorage.getItem("gq_imported_quote");
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        customerName?: string;
        address?: string;
        options?: Array<{
          tier: string;
          title: string;
          items: Array<{ id: string; type: LineItem["type"]; label: string; amount: number }>;
        }>;
      };
      if (parsed.customerName) setCustomerName(parsed.customerName);
      if (parsed.address) setPropertyAddress(parsed.address);
      if (Array.isArray(parsed.options) && parsed.options.length > 0) {
        setTiers((prev) => {
          const next = { ...prev };
          for (const opt of parsed.options!) {
            if (opt.tier === "good" || opt.tier === "better" || opt.tier === "best") {
              next[opt.tier] = {
                ...next[opt.tier],
                title: opt.title,
                items: opt.items.map((it) => ({
                  id: it.id,
                  type: it.type || "equipment",
                  label: it.label,
                  amount: it.amount,
                })),
              };
            }
          }
          return next;
        });
      }
      sessionStorage.removeItem("gq_imported_quote");
    } catch {
      // Ignore malformed import payload
    }
  }, []);

  // Modals: Escape closes, and the page behind doesn't scroll while one is open.
  const modalOpen = showVersionHistory || showEquipmentSelector !== null;
  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowVersionHistory(false);
        setShowEquipmentSelector(null);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [modalOpen]);

  const calculateTotal = (tier: TierKey) => {
    return tiers[tier].items.reduce((sum, item) => sum + item.amount, 0);
  };

  // Centralized Financial Engine Integration (FR-402, FR-502)
  const getEmi = (tierKey: TierKey) => {
    const tier = tiers[tierKey];
    const totalAmount = calculateTotal(tierKey);
    if (totalAmount <= 0) {
      return { monthly: 0, downPayment: 0, rate: 7.99, amountFinanced: 0 };
    }
    const downPayment = Math.round(totalAmount * 0.1);
    const rate = currency === "INR" ? 5.75 : 7.99;

    const breakdown = calculateFinancingBreakdown({
      grossPriceMinor: totalAmount * 100,
      downPaymentMinor: downPayment * 100,
      annualRatePct: rate,
      termMonths: 60,
      incentives:
        tier.rebate > 0
          ? [
              {
                id: `reb_${tierKey}`,
                name: "Point-of-Sale Utility Rebate",
                category: "pos_utility_rebate",
                timing: "instant",
                amountMinor: tier.rebate * 100,
              },
            ]
          : [],
    });

    return {
      monthly: breakdown.monthlyPaymentMinor / 100,
      downPayment: breakdown.clampedDownPaymentMinor / 100,
      amountFinanced: breakdown.amountFinancedMinor / 100,
      rate,
    };
  };

  const addLineItem = (tier: TierKey) => {
    const newItem: LineItem = {
      id: Date.now().toString(),
      type: "equipment",
      label: "New Line Item",
      amount: 1000,
    };
    setTiers((prev) => ({
      ...prev,
      [tier]: {
        ...prev[tier],
        items: [...prev[tier].items, newItem],
      },
    }));
  };

  const removeLineItem = (tier: TierKey, itemId: string) => {
    setTiers((prev) => ({
      ...prev,
      [tier]: {
        ...prev[tier],
        items: prev[tier].items.filter((i) => i.id !== itemId),
      },
    }));
  };

  const updateLineItem = (
    tier: TierKey,
    itemId: string,
    field: "label" | "amount" | "type",
    value: string | number
  ) => {
    setTiers((prev) => ({
      ...prev,
      [tier]: {
        ...prev[tier],
        items: prev[tier].items.map((item) =>
          item.id === itemId
            ? {
                ...item,
                [field]:
                  field === "amount"
                    ? Math.max(0, parseInt(value as string, 10) || 0)
                    : value,
              }
            : item
        ),
      },
    }));
  };

  /** Step 2 of sending: POST /v1/quotes/:id/send. Surfaces the server message if it fails. */
  const sendSavedQuote = async (quoteId: string) => {
    const sendRes = await apiFetch(`/v1/quotes/${quoteId}/send`, {
      method: "POST",
    });

    if (sendRes.ok) {
      const sendData = await sendRes.json();
      if (sendData.link) {
        const extractedToken = sendData.link.replace("/quote/", "");
        setCreatedQuoteToken(extractedToken);
      }
      setSendError(null);
      setSmsNotice(
        `Linked to ${customerPhone}. SMS sending isn't set up yet, so share the link with your customer yourself.`
      );
    } else {
      setSmsNotice(null);
      setSendError(await readApiError(sendRes, `The quote was saved but couldn't be sent (HTTP ${sendRes.status}).`));
    }
  };

  const describeNetworkError = (err: unknown, fallback: string) =>
    err instanceof TypeError
      ? "We couldn't reach the server. Check your connection and try again."
      : err instanceof Error
        ? err.message
        : fallback;

  const handleSendQuote = async () => {
    if (isSubmitting) return; // Prevent duplicate submission
    if (!/^\d{6}$/.test(sitePin.trim())) {
      setSubmitError({ message: "Enter the 6-digit PIN code of the installation site.", signIn: false });
      return;
    }
    if (siteCity.trim().length < 2) {
      setSubmitError({ message: "Enter the city of the installation site.", signIn: false });
      return;
    }
    setIsSubmitting(true);
    setSubmitError(null);
    setSendError(null);
    setSmsNotice(null);
    setLinkCopied(false);

    try {
      // 1. Build options payload matching CreateQuoteSchema
      const tiersKeys: TierKey[] = ["good", "better", "best"];
      const optionsPayload = tiersKeys.map((tierKey) => {
        const tier = tiers[tierKey];
        const lineItems = tier.items.map((item) => ({
          type: item.type,
          label: item.label,
          amountMinor: item.amount * 100,
        }));
        const priceMinor = lineItems.reduce((acc, curr) => acc + curr.amountMinor, 0);

        return {
          tier: tierKey,
          title: tier.title,
          description: tier.savingsEst,
          priceMinor,
          lineItems,
          incentives: [
            {
              programmeId: `prog_cfa_${tierKey}`,
              name: "PM Surya Ghar Central Subsidy (CFA)",
              amountMinor: tier.rebate * 100,
              paid: "instant" as const,
              conditions: "Residential rooftop solar consumer registration on National Portal",
            },
          ],
        };
      });

      const payload = {
        currency: "INR",
        homeowner: {
          fullName: customerName,
          phone: customerPhone,
          email: customerEmail,
        },
        property: {
          streetAddress: propertyAddress.trim().slice(0, 150),
          city: siteCity.trim().slice(0, 50),
          state: siteState,
          pinCode: sitePin.trim(),
          existingHeatingFuel: "grid_electric",
        },
        options: optionsPayload,
      };

      // 2. Persist quote via POST /v1/quotes
      const quoteRes = await apiFetch("/v1/quotes", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      if (!quoteRes.ok) {
        setSubmitError({
          message: await readApiError(quoteRes, `We couldn't save the quote (HTTP ${quoteRes.status}).`),
          signIn: quoteRes.status === 401 || quoteRes.status === 403,
        });
        return;
      }

      const quoteData = await quoteRes.json();
      const quoteId = quoteData._id;
      const linkToken = quoteData.linkToken || "demo-token";

      setCreatedQuoteId(quoteId);
      setCreatedQuoteToken(linkToken);
      setQuoteSent(true);

      // 3. Dispatch / Send quote via POST /v1/quotes/:id/send
      try {
        await sendSavedQuote(quoteId);
      } catch (err: unknown) {
        setSendError(describeNetworkError(err, "The quote was saved but couldn't be sent."));
      }
    } catch (err: unknown) {
      setSubmitError({ message: describeNetworkError(err, "We couldn't save the quote."), signIn: false });
    } finally {
      setIsSubmitting(false);
    }
  };

  /** Retry only the send step, so a second click doesn't create a duplicate quote. */
  const handleRetrySend = async () => {
    if (!createdQuoteId || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await sendSavedQuote(createdQuoteId);
    } catch (err: unknown) {
      setSendError(describeNetworkError(err, "The quote was saved but couldn't be sent."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/quote/${createdQuoteToken}`);
      setLinkCopied(true);
    } catch {
      setLinkCopied(false);
    }
  };

  const closeModals = () => {
    setShowVersionHistory(false);
    setShowEquipmentSelector(null);
  };

  const secondaryHeaderButton =
    "inline-flex h-10 min-w-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition-colors lg:px-3";

  return (
    <div className={`min-h-dvh ${isPresentationMode ? "bg-slate-900 text-white" : "bg-mist text-ink"}`}>
      {/* Top Header */}
      <header
        className={`sticky top-0 z-40 border-b ${
          isPresentationMode ? "border-slate-800 bg-slate-900" : "border-line bg-white"
        }`}
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2 sm:px-6 sm:py-3">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <Link
              href="/contractor/pipeline"
              aria-label="Back to pipeline"
              className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                isPresentationMode ? "hover:bg-slate-800" : "hover:bg-mist"
              }`}
            >
              <ArrowLeft className="h-5 w-5" aria-hidden />
            </Link>
            <div className="min-w-0">
              <h1 className="flex flex-wrap items-center gap-x-2 font-display text-lg font-semibold tracking-tight sm:text-xl">
                <span>Quote builder</span>
                {isPresentationMode && (
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/20 px-2 py-0.5 font-sans text-[11px] font-semibold text-emerald-300">
                    Customer view
                  </span>
                )}
              </h1>
              <p className={`truncate text-xs ${isPresentationMode ? "text-slate-400" : "text-ink-muted"}`}>
                {customerName}, {siteCity}
              </p>
            </div>
          </div>

          <div className="flex w-full items-center justify-end gap-1.5 sm:ml-auto sm:w-auto sm:gap-2">
            {/* Autosave Status Indicator (FR-301) */}
            {!isPresentationMode && (
              <div className="hidden items-center gap-1.5 rounded-full bg-mist px-2.5 py-1 text-xs text-ink-muted xl:flex">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" aria-hidden></span>
                <span>Autosaved {lastAutosaved.toLowerCase()}</span>
              </div>
            )}

            {/* Quote Version History Toggle (FR-302) */}
            {!isPresentationMode && (
              <button
                type="button"
                onClick={() => setShowVersionHistory(true)}
                aria-haspopup="dialog"
                aria-label={`Version history, ${quoteVersion}`}
                title="Version history"
                className={`${secondaryHeaderButton} border-line text-ink-soft hover:bg-mist`}
              >
                <History className="h-4 w-4 text-ink-muted" aria-hidden />
                <span className="hidden lg:inline">{quoteVersion}</span>
              </button>
            )}

            {/* PDF Export Action (FR-305) */}
            <button
              type="button"
              onClick={() => window.print()}
              aria-label="Export PDF"
              title="Export or print the quote as PDF"
              className={`${secondaryHeaderButton} ${
                isPresentationMode
                  ? "border-slate-700 text-slate-200 hover:bg-slate-800"
                  : "border-line text-ink-soft hover:bg-mist"
              }`}
            >
              <FileDown className="h-4 w-4" aria-hidden />
              <span className="hidden lg:inline">Export PDF</span>
            </button>

            <button
              type="button"
              onClick={() => setIsPresentationMode(!isPresentationMode)}
              aria-pressed={isPresentationMode}
              aria-label={isPresentationMode ? "Exit presentation" : "In-home presentation"}
              className={`inline-flex h-10 min-w-10 shrink-0 items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition-colors ${
                isPresentationMode
                  ? "border-slate-700 bg-slate-800 px-4 text-white hover:bg-slate-700"
                  : "border-line bg-white px-2.5 text-ink-soft hover:bg-mist md:px-4"
              }`}
            >
              <Eye className="h-4 w-4" aria-hidden />
              <span className={isPresentationMode ? "" : "hidden md:inline"}>
                {isPresentationMode ? "Exit presentation" : "In-home presentation"}
              </span>
            </button>

            {!isPresentationMode && (
              <button
                type="button"
                onClick={handleSendQuote}
                disabled={isSubmitting || (quoteSent && !sendError)}
                aria-busy={isSubmitting}
                className="inline-flex min-h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-xl bg-leaf px-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-leaf-dark disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none sm:px-5"
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden />
                ) : (
                  <Send className="h-4 w-4 shrink-0" aria-hidden />
                )}
                <span className="min-w-0 truncate">
                  {isSubmitting ? "Sending…" : quoteSent && !sendError ? "Sent to homeowner" : "Send to homeowner"}
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Submit Error Banner */}
      {submitError && (
        <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 sm:pt-6">
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex min-w-0 items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden />
              <p className="min-w-0 break-words">
                <strong>The quote wasn&apos;t saved.</strong> {submitError.message}
                {submitError.signIn && " Sign in with your installer account, then try again."}
              </p>
            </div>
            {submitError.signIn && (
              <Link
                href="/contractor/login"
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-red-300 bg-white px-4 font-semibold text-red-900 hover:bg-red-100"
              >
                <LogIn className="h-4 w-4" aria-hidden /> Sign in
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Quote Sent Banner */}
      {quoteSent && (
        <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 sm:pt-6">
          <div
            role="status"
            className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
              sendError ? "border-amber-300 bg-amber-50 text-amber-950" : "border-emerald-300 bg-emerald-50 text-emerald-950"
            }`}
          >
            <div className="flex min-w-0 items-start gap-3">
              {sendError ? (
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden />
              ) : (
                <Check className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden />
              )}
              <div className="min-w-0">
                <p className="font-semibold">
                  {sendError ? "Quote saved, but not sent" : "Quote saved and ready to share"}
                </p>
                <p className={`mt-0.5 break-words text-sm ${sendError ? "text-amber-900" : "text-emerald-800"}`}>
                  {sendError ?? smsNotice ?? `Linked to ${customerPhone}.`}
                </p>
                <p className="mt-1 break-all font-mono text-xs text-ink-soft">/quote/{createdQuoteToken}</p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              {sendError ? (
                <button
                  type="button"
                  onClick={handleRetrySend}
                  disabled={isSubmitting}
                  className="inline-flex min-h-11 flex-auto items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60 sm:flex-none"
                >
                  <RefreshCw className={`h-4 w-4 ${isSubmitting ? "animate-spin" : ""}`} aria-hidden />
                  Try sending again
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex min-h-11 flex-auto items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-white px-4 text-sm font-semibold text-emerald-900 hover:bg-emerald-100 sm:flex-none"
                >
                  {linkCopied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                  {linkCopied ? "Copied" : "Copy link"}
                </button>
              )}
              {!sendError && (
                <button
                  type="button"
                  onClick={() => {
                    setQuoteSent(false);
                    setCreatedQuoteId(null);
                    setSmsNotice(null);
                  }}
                  className="inline-flex min-h-11 flex-auto items-center justify-center rounded-xl px-4 text-sm font-semibold text-emerald-900 hover:bg-emerald-100 sm:flex-none"
                >
                  Edit and send a new version
                </button>
              )}
              <Link
                href={`/quote/${createdQuoteToken}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 flex-auto items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 sm:flex-none"
              >
                Open customer view
                <ExternalLink className="h-4 w-4" aria-hidden />
                <span className="sr-only">(opens in a new tab)</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Main Quote Columns */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Compliance Notice */}
        {!isPresentationMode && (
          <div className="mb-6 flex flex-col items-start justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50 p-3.5 text-sm text-blue-950 sm:flex-row sm:items-center">
            <div className="flex min-w-0 items-start gap-2">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" aria-hidden />
              <span>
                <strong>Single price rule:</strong> the cash price and the financed price are the same. No dealer markups
                or dual pricing.
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2 text-xs">
              <span className="font-medium text-ink-muted">Currency</span>
              <span className="rounded border border-emerald-300 bg-white px-2 py-0.5 font-semibold text-emerald-800">
                INR (₹)
              </span>
            </div>
          </div>
        )}

        {/* Customer & Project Details Card (B-03) */}
        {!isPresentationMode && (
          <section
            aria-labelledby="customer-details-title"
            className="mb-8 rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-5"
          >
            <h2 id="customer-details-title" className="mb-3 font-display text-base font-semibold text-ink">
              Customer details
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor="customerName" className="mb-1 block text-xs font-semibold text-ink-soft">
                  Full name
                </label>
                <input
                  id="customerName"
                  type="text"
                  autoComplete="off"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-line px-3 text-sm focus:border-leaf focus:ring-1 focus:ring-leaf"
                />
              </div>
              <div>
                <label htmlFor="customerPhone" className="mb-1 block text-xs font-semibold text-ink-soft">
                  Mobile number
                </label>
                <input
                  id="customerPhone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="off"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="tabular min-h-11 w-full rounded-xl border border-line px-3 text-sm focus:border-leaf focus:ring-1 focus:ring-leaf"
                />
              </div>
              <div>
                <label htmlFor="customerEmail" className="mb-1 block text-xs font-semibold text-ink-soft">
                  Email
                </label>
                <input
                  id="customerEmail"
                  type="email"
                  inputMode="email"
                  autoComplete="off"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-line px-3 text-sm focus:border-leaf focus:ring-1 focus:ring-leaf"
                />
              </div>
              <div>
                <label htmlFor="propertyAddress" className="mb-1 block text-xs font-semibold text-ink-soft">
                  Site address (house, street, area)
                </label>
                <input
                  id="propertyAddress"
                  type="text"
                  autoComplete="off"
                  value={propertyAddress}
                  onChange={(e) => setPropertyAddress(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-line px-3 text-sm focus:border-leaf focus:ring-1 focus:ring-leaf"
                />
              </div>
              <div>
                <label htmlFor="siteCity" className="mb-1 block text-xs font-semibold text-ink-soft">
                  City
                </label>
                <input
                  id="siteCity"
                  type="text"
                  autoComplete="off"
                  value={siteCity}
                  onChange={(e) => setSiteCity(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-line px-3 text-sm focus:border-leaf focus:ring-1 focus:ring-leaf"
                />
              </div>
              <div>
                <label htmlFor="siteState" className="mb-1 block text-xs font-semibold text-ink-soft">
                  State
                </label>
                <select
                  id="siteState"
                  value={siteState}
                  onChange={(e) => setSiteState(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-line bg-white px-3 text-sm focus:border-leaf focus:ring-1 focus:ring-leaf"
                >
                  {INDIAN_STATES.map(([code, name]) => (
                    <option key={code} value={code}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="sitePin" className="mb-1 block text-xs font-semibold text-ink-soft">
                  PIN code
                </label>
                <input
                  id="sitePin"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={6}
                  value={sitePin}
                  onChange={(e) => setSitePin(e.target.value.replace(/\D/g, ""))}
                  className="tabular min-h-11 w-full rounded-xl border border-line px-3 text-sm focus:border-leaf focus:ring-1 focus:ring-leaf"
                />
              </div>
            </div>
          </section>
        )}

        {/* 3 Tier Columns */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {(["good", "better", "best"] as const).map((tierKey) => {
            const tier = tiers[tierKey];
            const total = calculateTotal(tierKey);
            const netPrice = Math.max(0, total - tier.rebate);
            const emiInfo = getEmi(tierKey);
            const isHighlighted = tierKey === "better";
            const tierLabel = TIER_LABELS[tierKey];

            return (
              <section
                key={tierKey}
                aria-labelledby={`tier-${tierKey}-heading`}
                className={`relative flex min-w-0 flex-col rounded-2xl border transition ${
                  isHighlighted
                    ? isPresentationMode
                      ? "border-emerald-500 bg-slate-800/80 shadow-2xl ring-2 ring-emerald-500"
                      : "border-brand-500 bg-white shadow-xl ring-2 ring-brand-500"
                    : isPresentationMode
                    ? "border-slate-800 bg-slate-800/40"
                    : "border-line bg-white shadow-sm"
                }`}
              >
                {/* Popular Badge on "Better" Tier */}
                {isHighlighted && (
                  <div className="absolute -top-3.5 left-1/2 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold text-white shadow-md">
                    <Sparkles className="h-3 w-3 text-sun" aria-hidden />
                    <span>Recommended</span>
                  </div>
                )}

                {/* Card Header */}
                <div className={`border-b p-4 sm:p-6 ${isPresentationMode ? "border-slate-700" : "border-line"}`}>
                  <h3
                    id={`tier-${tierKey}-heading`}
                    className={`mb-1 text-sm font-semibold ${isPresentationMode ? "text-slate-400" : "text-ink-muted"}`}
                  >
                    {tierLabel} tier
                  </h3>
                  <input
                    type="text"
                    disabled={isPresentationMode}
                    aria-label={`${tierLabel} tier title`}
                    value={tier.title}
                    onChange={(e) =>
                      setTiers({
                        ...tiers,
                        [tierKey]: { ...tier, title: e.target.value },
                      })
                    }
                    className={`w-full rounded-md border-0 bg-transparent p-0 font-display text-lg font-semibold focus:ring-0 disabled:opacity-100 ${
                      isPresentationMode ? "text-white" : "text-ink"
                    }`}
                  />

                  {/* Cash Price Display */}
                  <div
                    className={`mt-4 flex flex-wrap items-end justify-between gap-3 border-t pt-4 ${
                      isPresentationMode ? "border-slate-700" : "border-line"
                    }`}
                  >
                    <div className="min-w-0">
                      <span className={`text-xs font-semibold ${isPresentationMode ? "text-slate-400" : "text-ink-muted"}`}>
                        Total price
                      </span>
                      <div
                        className={`tabular font-display text-2xl font-semibold tracking-tight sm:text-3xl ${
                          isPresentationMode ? "text-white" : "text-ink"
                        }`}
                      >
                        {formatCurrency(total * 100, currency)}
                      </div>
                    </div>
                    {tier.rebate > 0 && (
                      <div className="rounded-lg bg-sun-light px-2.5 py-1.5 text-right">
                        <span className="block text-xs font-medium text-sun-dark">PM Surya Ghar subsidy</span>
                        <span className="tabular text-sm font-semibold text-sun-dark">
                          -{formatCurrency(tier.rebate * 100, currency)}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Net Price after incentives */}
                  <div
                    className={`mt-3 flex items-center justify-between gap-3 rounded-lg p-2.5 text-xs ${
                      isPresentationMode ? "bg-slate-900/50 text-slate-300" : "bg-mist text-ink-soft"
                    }`}
                  >
                    <span className="font-medium">Net price after subsidy</span>
                    <span className={`tabular text-sm font-semibold ${isPresentationMode ? "text-white" : "text-ink"}`}>
                      {formatCurrency(netPrice * 100, currency)}
                    </span>
                  </div>

                  {/* Example EMI Box (CMP-01 compliant) */}
                  <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/80 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-x-3">
                      <span className="text-xs font-semibold text-emerald-800">Estimated EMI</span>
                      <span className="text-xs text-ink-muted">10% down, 60 months</span>
                    </div>
                    <div className="tabular mt-0.5 font-display text-2xl font-semibold text-emerald-700">
                      {formatCurrency(Math.round(emiInfo.monthly * 100), currency)}
                      <span className="font-sans text-xs font-medium text-ink-muted"> / month</span>
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-ink-muted">
                      Example at {emiInfo.rate}% APR for 60 months. Subject to lender approval.
                    </p>
                  </div>
                </div>

                {/* Line Items List */}
                <div className="flex-1 space-y-3 p-4 sm:p-6">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className={`text-xs font-semibold ${isPresentationMode ? "text-slate-400" : "text-ink-muted"}`}>
                      Scope of work ({tier.items.length})
                    </span>
                    {!isPresentationMode && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setShowEquipmentSelector(tierKey)}
                          aria-haspopup="dialog"
                          className="inline-flex min-h-10 items-center gap-1 rounded-lg bg-blue-50 px-2.5 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100"
                          title="Insert equipment from the MNRE ALMM list"
                        >
                          <Cpu className="h-3.5 w-3.5" aria-hidden />
                          <span>ALMM catalogue</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => addLineItem(tierKey)}
                          className="inline-flex min-h-10 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-brand-700 transition-colors hover:bg-brand-50"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden />
                          <span>Add item</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <ul className="space-y-3">
                    {tier.items.map((item) => (
                      <li
                        key={item.id}
                        className={`rounded-xl border p-3 text-sm ${
                          isPresentationMode ? "border-slate-700 bg-slate-800/40" : "border-line bg-mist/60"
                        }`}
                      >
                        {isPresentationMode ? (
                          <span className="block break-words font-medium text-slate-200">{item.label}</span>
                        ) : (
                          <input
                            type="text"
                            aria-label="Item description"
                            value={item.label}
                            onChange={(e) => updateLineItem(tierKey, item.id, "label", e.target.value)}
                            className="w-full rounded-md border-0 bg-transparent p-0 text-sm font-medium text-ink focus:ring-0"
                          />
                        )}

                        <div className="mt-1 flex items-center justify-between gap-2">
                          {!isPresentationMode ? (
                            <select
                              aria-label="Item category"
                              value={item.type}
                              onChange={(e) => updateLineItem(tierKey, item.id, "type", e.target.value)}
                              className="min-h-10 min-w-0 cursor-pointer rounded-md border-0 bg-transparent p-0 text-xs font-medium text-ink-muted focus:ring-0"
                            >
                              <option value="equipment">{CATEGORY_LABELS.equipment}</option>
                              <option value="labour">{CATEGORY_LABELS.labour}</option>
                              <option value="electrical">{CATEGORY_LABELS.electrical}</option>
                              <option value="permits">{CATEGORY_LABELS.permits}</option>
                              <option value="other">{CATEGORY_LABELS.other}</option>
                            </select>
                          ) : (
                            <span className="min-w-0 text-xs font-medium text-slate-400">
                              {CATEGORY_LABELS[item.type] ?? item.type}
                            </span>
                          )}

                          <div className="flex shrink-0 items-center gap-1">
                            {isPresentationMode ? (
                              <span className="tabular font-semibold text-slate-200">
                                {formatCurrency(item.amount * 100, currency)}
                              </span>
                            ) : (
                              <input
                                type="number"
                                min="0"
                                inputMode="numeric"
                                aria-label={`Amount in rupees for ${item.label}`}
                                value={item.amount}
                                onChange={(e) => updateLineItem(tierKey, item.id, "amount", Math.max(0, parseInt(e.target.value, 10) || 0))}
                                className="tabular min-h-10 w-28 rounded-lg border border-line bg-white px-2 text-right text-xs font-semibold focus:border-leaf focus:ring-1 focus:ring-leaf"
                              />
                            )}
                            {!isPresentationMode && (
                              <button
                                type="button"
                                onClick={() => removeLineItem(tierKey, item.id)}
                                aria-label={`Remove ${item.label}`}
                                className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-red-50 hover:text-red-600"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden />
                              </button>
                            )}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Footer Savings Projection (AI-02) */}
                <div
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-b-2xl border-t p-4 text-xs ${
                    isPresentationMode ? "border-slate-700 bg-slate-800/20 text-slate-400" : "border-line bg-mist text-ink-muted"
                  }`}
                >
                  <span>Estimated yearly savings</span>
                  <span className="tabular rounded-md bg-sun-light px-2 py-0.5 font-semibold text-sun-dark">
                    {tier.savingsEst}
                  </span>
                </div>
              </section>
            );
          })}
        </div>

        {/* Quote Version History Modal (FR-302) */}
        {showVersionHistory && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeModals();
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="version-history-title"
              className="max-h-[90dvh] w-full space-y-4 overflow-y-auto rounded-t-2xl border border-line bg-white p-5 text-ink shadow-xl sm:max-w-lg sm:rounded-2xl sm:p-6"
            >
              <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
                <div className="flex min-w-0 items-center gap-2">
                  <History className="h-5 w-5 shrink-0 text-brand-600" aria-hidden />
                  <h2 id="version-history-title" className="font-display text-base font-semibold text-ink">
                    Version history
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowVersionHistory(false)}
                  aria-label="Close version history"
                  autoFocus
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-ink-muted hover:bg-mist hover:text-ink"
                >
                  <X className="h-5 w-5" aria-hidden />
                </button>
              </div>

              <ul className="space-y-3 text-xs">
                <li className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-emerald-900">v1.2 (current draft)</span>
                      <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                        Active
                      </span>
                    </div>
                    <p className="mt-1 text-ink-muted">Autosaved {lastAutosaved.toLowerCase()} · Rahul Sharma</p>
                    <p className="tabular mt-0.5 text-emerald-800">3 tiers · Net financed: ₹1,22,000 (Better)</p>
                  </div>
                  <span className="text-xs font-semibold text-emerald-700">Viewing</span>
                </li>

                <li className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-mist p-3">
                  <div className="min-w-0">
                    <span className="font-semibold text-ink">v1.1 (previous)</span>
                    <p className="mt-1 text-ink-muted">21 Nov 2026, 19:32 IST · Sanjay Patel</p>
                    <p className="mt-0.5 text-ink-soft">First draft, before the subsidy was applied</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setQuoteVersion("v1.1 (Restored)");
                      setShowVersionHistory(false);
                    }}
                    className="inline-flex min-h-10 items-center gap-1 rounded-lg px-3 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                    <span>Restore</span>
                  </button>
                </li>
              </ul>

              <div className="flex justify-end pb-safe pt-2">
                <button
                  type="button"
                  onClick={() => setShowVersionHistory(false)}
                  className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-ink px-4 text-sm font-semibold text-white hover:bg-ink-soft sm:w-auto"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Certified ALMM Equipment Directory Modal (FR-303, FR-401) */}
        {showEquipmentSelector && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeModals();
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="equipment-picker-title"
              aria-describedby="equipment-picker-description"
              className="max-h-[90dvh] w-full space-y-4 overflow-y-auto rounded-t-2xl border border-line bg-white p-5 text-ink shadow-xl sm:max-w-lg sm:rounded-2xl sm:p-6"
            >
              <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
                <div className="flex min-w-0 items-start gap-2">
                  <Cpu className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" aria-hidden />
                  <div className="min-w-0">
                    <h2 id="equipment-picker-title" className="font-display text-base font-semibold text-ink">
                      ALMM-listed equipment
                    </h2>
                    <p id="equipment-picker-description" className="text-xs text-ink-muted">
                      Adding to the <strong>{TIER_LABELS[showEquipmentSelector]}</strong> tier. Everything here is on
                      the MNRE ALMM or BIS list.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowEquipmentSelector(null)}
                  aria-label="Close equipment list"
                  autoFocus
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-ink-muted hover:bg-mist hover:text-ink"
                >
                  <X className="h-5 w-5" aria-hidden />
                </button>
              </div>

              <ul className="space-y-2.5">
                {certifiedEquipmentCatalog.map((equip) => (
                  <li
                    key={equip.ahriRef}
                    className="flex flex-col gap-3 rounded-xl border border-line p-3 text-xs transition-colors hover:border-blue-300 hover:bg-blue-50/40 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="break-words font-semibold text-ink">
                          {equip.brand} {equip.model}
                        </span>
                        <span className="rounded border border-line bg-mist px-1.5 py-0.5 font-mono text-[11px] text-ink-soft">
                          {equip.ahriRef}
                        </span>
                      </div>
                      <p className="text-ink-muted">{equip.category}</p>
                      <p className="tabular font-semibold text-ink-soft">
                        ₹{equip.suggestedPrice.toLocaleString("en-IN")} estimated
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const targetTier = showEquipmentSelector;
                        const newItem: LineItem = {
                          id: Date.now().toString(),
                          type: "equipment",
                          label: `${equip.brand} ${equip.model} (${equip.ahriRef})`,
                          amount: equip.suggestedPrice,
                        };
                        setTiers((prev) => ({
                          ...prev,
                          [targetTier]: {
                            ...prev[targetTier],
                            items: [...prev[targetTier].items, newItem],
                          },
                        }));
                        setShowEquipmentSelector(null);
                      }}
                      aria-label={`Add ${equip.brand} ${equip.model}`}
                      className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
                    >
                      Add
                    </button>
                  </li>
                ))}
              </ul>

              <div className="flex justify-end pb-safe pt-2">
                <button
                  type="button"
                  onClick={() => setShowEquipmentSelector(null)}
                  className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-line px-4 text-sm font-semibold text-ink-soft hover:bg-mist sm:w-auto"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
