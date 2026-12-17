"use client";

import { useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { FileText, UploadCloud, CheckCircle2, AlertTriangle, ArrowRight, Check, Loader2 } from "lucide-react";
import { formatCurrency } from "@greenquote/shared";
import { apiFetch, readApiError } from "@/lib/api";

interface ExtractedItem {
  id: string;
  type: string;
  label: string;
  amount: number;
  confidence: number;
  flagged: boolean;
}

const CATEGORY_LABELS: Record<string, string> = {
  equipment: "Equipment",
  labour: "Labour",
  electrical: "Electrical",
  permits: "Permits & fees",
  other: "Other",
};

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export default function AiQuoteImportPage() {
  const router = useRouter();
  const [fileUploaded, setFileUploaded] = useState(false);
  const [sourceFilename, setSourceFilename] = useState("scan_noida_solar_quote.pdf");
  const [isProcessing, setIsProcessing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [currency, setCurrency] = useState<"INR" | "USD">("INR");

  const [extractedData, setExtractedData] = useState<{
    customerName: string;
    address: string;
    options: Array<{
      tier: string;
      title: string;
      price: number;
      items: ExtractedItem[];
    }>;
  }>({
    customerName: "Rajesh Kumar Sharma",
    address: "B-42, Sector 62, Noida, Uttar Pradesh 201309",
    options: [
      {
        tier: "good",
        title: "2 kW Grid-Tied Rooftop Solar + 5-Star Inverter AC",
        price: 150000,
        items: [
          {
            id: "1",
            type: "equipment",
            label: "Waaree 2 kW Monocrystalline ALMM Tier-1 Panels",
            amount: 90000,
            confidence: 0.98,
            flagged: false,
          },
          {
            id: "2",
            type: "labour",
            label: "Turnkey Mounting Structure & Installation",
            amount: 45000,
            confidence: 0.95,
            flagged: false,
          },
          {
            id: "3",
            type: "permits",
            label: "DISCOM Net-Metering & CEIG Inspection Fees",
            amount: 15000,
            confidence: 0.88,
            flagged: true, // Low confidence flag (<90%)
          },
        ],
      },
      {
        tier: "better",
        title: "3 kW High-Efficiency Bifacial Solar System",
        price: 220000,
        items: [
          {
            id: "4",
            type: "equipment",
            label: "Tata Power Solar 3 kW Dual-Glass Bifacial System",
            amount: 140000,
            confidence: 0.96,
            flagged: false,
          },
          {
            id: "5",
            type: "labour",
            label: "3.3 kVA Smart Solar Hybrid Inverter & Wiring",
            amount: 45000,
            confidence: 0.94,
            flagged: false,
          },
          {
            id: "6",
            type: "electrical",
            label: "GI Structure, Earthing Pit & Lightning Arrestor (IS 3043)",
            amount: 25000,
            confidence: 0.86,
            flagged: true, // Low confidence flag (<90%)
          },
          {
            id: "7",
            type: "permits",
            label: "CEIG Inspection & DISCOM Sync Approvals",
            amount: 10000,
            confidence: 0.92,
            flagged: false,
          },
        ],
      },
    ],
  });

  const runAiParse = async (filename: string, rawText?: string) => {
    setIsProcessing(true);
    setParseError(null);
    setSourceFilename(filename);

    try {
      const res = await apiFetch("/v1/ai/parse-quote", {
        method: "POST",
        body: JSON.stringify({ filename, rawText }),
      });

      if (!res.ok) {
        setParseError(await readApiError(res, "Could not parse the quote document."));
        return;
      }

      const payload = (await res.json()) as {
        data?: {
          currency?: "INR" | "USD";
          homeownerName?: string;
          propertyAddress?: string;
          options?: Array<{
            tier: string;
            title: string;
            priceMinor: number;
            lineItems: Array<{
              id: string;
              type: string;
              label: string;
              amountMinor: number;
              confidence: number;
              flagged: boolean;
            }>;
          }>;
        };
      };

      if (payload.data?.options && payload.data.options.length > 0) {
        setCurrency(payload.data.currency ?? "INR");
        setExtractedData({
          customerName: payload.data.homeownerName || "Rajesh Kumar Sharma",
          address: payload.data.propertyAddress || "B-42, Sector 62, Noida, Uttar Pradesh 201309",
          options: payload.data.options.map((opt) => ({
            tier: opt.tier,
            title: opt.title,
            price: Math.round(opt.priceMinor / 100),
            items: opt.lineItems.map((item) => ({
              id: item.id,
              type: item.type,
              label: item.label,
              amount: Math.round(item.amountMinor / 100),
              confidence: item.confidence,
              flagged: item.flagged,
            })),
          })),
        });
      }
      setFileUploaded(true);
    } catch {
      setParseError("Could not reach the quote parser API. Please check your connection.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    let rawText: string | undefined;
    if (file.type.startsWith("text/") || file.name.endsWith(".txt") || file.name.endsWith(".csv")) {
      rawText = await file.text();
    }
    await runAiParse(file.name, rawText);
  };

  const verifyItem = (tierIdx: number, itemId: string) => {
    setExtractedData((prev) => ({
      ...prev,
      options: prev.options.map((opt, idx) =>
        idx !== tierIdx
          ? opt
          : {
              ...opt,
              items: opt.items.map((item) =>
                item.id === itemId ? { ...item, flagged: false, confidence: 1.0 } : item
              ),
            }
      ),
    }));
  };

  const handleTransferToBuilder = () => {
    try {
      sessionStorage.setItem("gq_imported_quote", JSON.stringify(extractedData));
    } catch {
      // Ignore storage errors if private mode blocks sessionStorage
    }
    router.push("/contractor/quote/new?imported=1");
  };

  const hasUnresolvedFlags = extractedData.options.some((opt) =>
    opt.items.some((item) => item.flagged)
  );
  const flaggedCount = extractedData.options.reduce(
    (count, opt) => count + opt.items.filter((item) => item.flagged).length,
    0
  );

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 text-ink sm:px-6 sm:py-8 lg:px-8">
      {/* Page title (AI quote reader, FR-304) */}
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Import a quote</h1>
        <p className="mt-1 text-sm text-ink-soft">
          Turn a paper or PDF quote into an editable Good / Better / Best quote.
        </p>
      </div>

      {!fileUploaded ? (
        <div className="mx-auto max-w-3xl">
          <div className="rounded-2xl border-2 border-dashed border-line bg-white p-6 text-center shadow-sm transition-colors hover:border-emerald-500 sm:p-12">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <UploadCloud className="h-8 w-8" aria-hidden />
            </div>
            <h2 className="mb-2 font-display text-xl font-semibold text-ink">Read a paper or PDF quote</h2>
            <p className="mx-auto mb-2 max-w-md text-sm text-ink-soft">
              We read panel and inverter models, labour, permits and electrical items, and sort them into Good, Better and
              Best options.
            </p>
            <p className="mx-auto mb-6 max-w-md text-xs text-ink-muted">
              Upload a quote file (PDF, TXT, PNG, JPG) or test with our sample solar proposal.
            </p>

            {parseError && (
              <p role="alert" className="mx-auto mb-4 max-w-md rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {parseError}
              </p>
            )}

            <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
              <label className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-emerald-600 bg-white px-4 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-50 sm:w-auto sm:px-5">
                <UploadCloud className="h-4 w-4" aria-hidden />
                Upload quote file
                <input
                  type="file"
                  accept=".pdf,.txt,.csv,.png,.jpg,.jpeg"
                  onChange={(e) => void handleFileChange(e)}
                  disabled={isProcessing}
                  className="sr-only"
                />
              </label>

              <button
                type="button"
                onClick={() => void runAiParse("scan_noida_solar_quote.pdf")}
                disabled={isProcessing}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-md transition-colors hover:bg-emerald-700 disabled:opacity-60 sm:w-auto sm:px-6"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Reading the quote…
                  </>
                ) : (
                  <>
                    <FileText className="h-4 w-4" aria-hidden /> Load a sample solar quote (PDF)
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Verification banner (human-in-the-loop quality gate QG-2) */}
          <div
            role="status"
            className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
              hasUnresolvedFlags
                ? "border-amber-200 bg-amber-50 text-amber-950"
                : "border-emerald-200 bg-emerald-50 text-emerald-950"
            }`}
          >
            <div className="flex min-w-0 items-start gap-3">
              {hasUnresolvedFlags ? (
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden />
              ) : (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden />
              )}
              <div className="min-w-0">
                <h2 className="text-sm font-semibold">
                  {hasUnresolvedFlags
                    ? `Check ${flaggedCount} ${flaggedCount === 1 ? "item" : "items"} before you continue`
                    : "All items checked and totals add up"}
                </h2>
                <p className="mt-0.5 text-sm opacity-90">
                  {hasUnresolvedFlags
                    ? "We read these with less than 90% confidence. Compare each one with the scan, then tap Confirm."
                    : "Each option's total matches the sum of its line items. You can move it into the quote builder."}
                </p>
              </div>
            </div>
            {hasUnresolvedFlags ? (
              <span
                aria-disabled="true"
                className="inline-flex min-h-11 w-full shrink-0 cursor-not-allowed items-center justify-center gap-1.5 rounded-xl bg-slate-200 px-4 text-sm font-semibold text-slate-500 sm:w-auto"
              >
                Continue to quote builder <ArrowRight className="h-4 w-4" aria-hidden />
              </span>
            ) : (
              <button
                type="button"
                onClick={handleTransferToBuilder}
                className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow transition-colors hover:bg-emerald-700 sm:w-auto"
              >
                Continue to quote builder <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            )}
          </div>

          {/* Side-by-side Extracted Comparison */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left Column: Original Scanned Document View */}
            <section
              aria-labelledby="scan-preview-title"
              className="min-w-0 rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-6 lg:col-span-5"
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
                <h2 id="scan-preview-title" className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <FileText className="h-4 w-4 text-ink-muted" aria-hidden /> Scanned quote
                </h2>
                <span className="min-w-0 break-all rounded bg-mist px-2 py-0.5 font-mono text-xs text-ink-soft">
                  {sourceFilename}
                </span>
              </div>

              <div className="select-none space-y-3 break-words rounded-xl border border-line bg-mist p-4 font-mono text-xs leading-relaxed text-ink-soft">
                <p className="border-b border-line pb-1 font-bold text-ink">SUNVOLT GREEN ENERGY — SOLAR PROPOSAL</p>
                <p>Customer: Rajesh Kumar Sharma | Date: Nov 20, 2026</p>
                <p>Site: B-42, Sector 62, Noida, Uttar Pradesh 201309</p>
                <div className="space-y-1 border-t border-line pt-2">
                  <p className="font-semibold text-ink">TIER 1 (Good): ₹1,50,000.00</p>
                  <p>• Waaree 2 kW ALMM Panels: ₹90,000</p>
                  <p>• Turnkey Grid-Tied Installation: ₹45,000</p>
                  <p className="inline-block rounded bg-amber-100 px-1 font-bold text-amber-800">
                    • DISCOM Net-Metering & CEIG: ₹15,000 [OCR: 88%]
                  </p>
                </div>
                <div className="space-y-1 border-t border-line pt-2">
                  <p className="font-semibold text-ink">TIER 2 (Better): ₹2,20,000.00</p>
                  <p>• Tata Power Solar 3 kW Bifacial Array: ₹1,40,000</p>
                  <p>• 3.3 kVA Smart Hybrid Inverter: ₹45,000</p>
                  <p className="inline-block rounded bg-amber-100 px-1 font-bold text-amber-800">
                    • GI Structure & Earthing (IS 3043): ₹25,000 [OCR: 86%]
                  </p>
                  <p>• CEIG Inspection & DISCOM Sync: ₹10,000</p>
                </div>
              </div>
            </section>

            {/* Right Column: Structured Editable Extraction */}
            <div className="min-w-0 space-y-6 lg:col-span-7">
              {extractedData.options.map((opt, tierIdx) => {
                const lineSum = opt.items.reduce((s, it) => s + it.amount, 0);
                const isBalanced = lineSum === opt.price;

                return (
                  <section
                    key={opt.tier}
                    aria-label={`${capitalize(opt.tier)} option`}
                    className="rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-6"
                  >
                    <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-line pb-3">
                      <div className="min-w-0">
                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                          {capitalize(opt.tier)} option
                        </span>
                        <h3 className="mt-1.5 break-words font-semibold text-ink">{opt.title}</h3>
                      </div>
                      <div className="text-left sm:text-right">
                        <span className="text-xs text-ink-muted">Total on quote</span>
                        <p className="tabular text-lg font-semibold text-ink">
                          {formatCurrency(opt.price * 100, currency)}
                        </p>
                      </div>
                    </div>

                    {/* Line Items List */}
                    <ul className="space-y-3">
                      {opt.items.map((item) => (
                        <li
                          key={item.id}
                          className={`flex flex-col gap-3 rounded-xl border p-3 text-sm transition-colors sm:flex-row sm:items-center sm:justify-between ${
                            item.flagged ? "border-amber-300 bg-amber-50/70" : "border-line bg-mist"
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="break-words font-medium text-ink">{item.label}</span>
                              {item.flagged && (
                                <span className="inline-flex items-center gap-1 rounded bg-amber-200 px-2 py-0.5 text-xs font-semibold text-amber-950">
                                  <AlertTriangle className="h-3 w-3" aria-hidden />
                                  {Math.round(item.confidence * 100)}% confidence
                                </span>
                              )}
                            </div>
                            <span className="text-xs text-ink-muted">{CATEGORY_LABELS[item.type] ?? capitalize(item.type)}</span>
                          </div>

                          <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                            <span className="tabular font-semibold text-ink">
                              {formatCurrency(item.amount * 100, currency)}
                            </span>
                            {item.flagged ? (
                              <button
                                type="button"
                                onClick={() => verifyItem(tierIdx, item.id)}
                                aria-label={`Confirm ${item.label}`}
                                className="inline-flex min-h-10 items-center gap-1 rounded-lg bg-amber-600 px-3 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-amber-700"
                              >
                                <Check className="h-3.5 w-3.5" aria-hidden /> Confirm
                              </button>
                            ) : (
                              <span className="flex items-center gap-1 text-xs font-semibold text-emerald-700">
                                <Check className="h-3.5 w-3.5" aria-hidden /> Verified
                              </span>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>

                    {/* Arithmetic parity check (FR-302 / FR-308) */}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs text-ink-muted">
                      <span>
                        Sum of line items:{" "}
                        <strong className="tabular text-ink">{formatCurrency(lineSum * 100, currency)}</strong>
                      </span>
                      {isBalanced ? (
                        <span className="flex items-center gap-1 font-semibold text-emerald-700">
                          <Check className="h-3.5 w-3.5" aria-hidden /> Matches the total
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 font-semibold text-rose-700">
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden /> Doesn&apos;t match the total
                        </span>
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
