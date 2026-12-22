"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useParams } from "next/navigation";
import {
  ShieldCheck,
  CheckCircle2,
  Lock,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  BadgePercent,
  Check,
  KeyRound,
  PenTool,
  Globe,
  UserPlus,
  Loader2,
  AlertTriangle,
  Info,
  RefreshCw,
  X,
} from "lucide-react";
import { formatCurrency, calculateFinancingBreakdown, IncentiveItem } from "@greenquote/shared";
import { QuoteChatPanel } from "@/components/quote-chat-panel";
import { apiFetch, readApiError } from "@/lib/api";
import { BrandMark } from "@/components/brand-mark";

const translations = {
  en: {
    installerBadge: "MNRE-empanelled solar installer",
    property: "Installation site",
    progress: "Progress",
    stepOf: "Step {current} of {total}",
    step1: "Review quote",
    step2: "Check your rate",
    step3: "Compare offers",
    step4: "Review & sign",
    step5: "Done",
    selectOptionTitle: "Select Your Clean Energy Package",
    selectOptionDesc: "All quotations include certified MNRE ALMM & BEE 5-Star equipment, turnkey installation, DISCOM net-metering approvals, and warranty. Cash price and financed price are strictly identical.",
    good: "Good",
    better: "Better",
    best: "Best",
    bestValue: "Best value",
    rebate: "Subsidy",
    massSaveRebate: "PM Surya Ghar Central Subsidy",
    appliedAtPos: "Instant Subsidy Netting at POS",
    netPrice: "Net Payable After Subsidies",
    savingsRange: "Est. Power Bill Savings",
    fullCashPrice: "Gross System Price",
    calculateFinancing: "Estimate Your Monthly Investment (EMI)",
    downPayment: "Down Payment",
    financeTerm: "Loan Tenure",
    estimatedEmi: "Est. Monthly EMI",
    zeroDealerFees: "Zero Dealer Fees Guaranteed",
    continuePrequal: "Check Rates Without Affecting CIBIL Score",
    prequalTitle: "60-Second CIBIL Soft Pre-qualification",
    prequalDesc: "Compare personalized monthly EMI offers from top clean energy lenders (SBI, Tata Capital, IREDA). Soft pull under RBI guidelines has zero impact on your CIBIL score.",
    addCoApplicant: "Add a co-applicant",
    coApplicantDesc: "Adding a family member’s income can improve your chances of approval.",
    coApplicantName: "Co-applicant’s full name (as on PAN)",
    coApplicantDob: "Co-applicant’s date of birth",
    coApplicantIncome: "Co-applicant’s annual income (₹)",
    relationship: "Relationship to you",
    spouse: "Spouse",
    partner: "Family co-owner",
    other: "Other household member",
    submitPrequal: "Submit pre-qualification",
    backToQuote: "Back to quote",
  },
  hi: {
    installerBadge: "MNRE पैनलबद्ध सोलर इंस्टॉलर",
    property: "स्थापना स्थल (प्रॉपर्टी)",
    progress: "प्रगति",
    stepOf: "चरण {current} / {total}",
    step1: "कोटेशन देखें",
    step2: "अपनी दर जांचें",
    step3: "ऑफ़र की तुलना करें",
    step4: "समीक्षा व ई-हस्ताक्षर",
    step5: "पूर्ण",
    selectOptionTitle: "अपना सोलर रूफटॉप पैकेज चुनें",
    selectOptionDesc: "सभी कोटेशन में MNRE ALMM अनुमोदित सोलर पैनल, स्मार्ट इन्वर्टर, नेट-मीटरिंग अनुमोदन और पूर्ण वारंटी शामिल है। नकद और ऋण मूल्य पूरी तरह समान हैं।",
    good: "सुलभ (Good)",
    better: "उत्कृष्ट (Better)",
    best: "सर्वोत्तम (Best)",
    bestValue: "अत्यधिक लोकप्रिय",
    rebate: "सब्सिडी",
    massSaveRebate: "पीएम सूर्य घर केंद्रीय सब्सिडी (CFA)",
    appliedAtPos: "बिलिंग पर तुरंत समायोजित सब्सिडी",
    netPrice: "सब्सिडी के बाद कुल देय राशि",
    savingsRange: "अनुमानित वार्षिक बिजली बिल बचत",
    fullCashPrice: "कुल सौर प्रणाली मूल्य",
    calculateFinancing: "अपनी मासिक ईएमआई (EMI) जानें",
    downPayment: "प्रारंभिक डाउन पेमेंट (₹)",
    financeTerm: "ऋण अवधि (माह)",
    estimatedEmi: "अनुमानित मासिक ईएमआई (₹)",
    zeroDealerFees: "शून्य छुपा शुल्क गारंटी",
    continuePrequal: "सिबिल स्कोर पर असर डाले बिना दरें देखें",
    prequalTitle: "60-सेकंड निःशुल्क सिबिल पात्रता जांच",
    prequalDesc: "प्रमुख स्वच्छ ऊर्जा बैंकों (SBI, Tata Capital, IREDA) से सर्वोत्तम ईएमआई प्रस्ताव प्राप्त करें। सिबिल स्कोर पर कोई प्रभाव नहीं।",
    addCoApplicant: "सह-आवेदक (Co-Applicant) जोड़ें",
    coApplicantDesc: "ऋण स्वीकृति की संभावना बढ़ाने हेतु परिवार के सह-मालिक को जोड़ें।",
    coApplicantName: "सह-आवेदक का पूरा नाम (पैन कार्ड अनुसार)",
    coApplicantDob: "सह-आवेदक जन्म तिथि",
    coApplicantIncome: "सह-आवेदक वार्षिक आय (₹)",
    relationship: "मुख्य आवेदक से संबंध",
    spouse: "पति / पत्नी",
    partner: "परिवार का सह-मालिक",
    other: "परिवार का अन्य सदस्य",
    submitPrequal: "पात्रता आवेदन जमा करें",
    backToQuote: "कोटेशन पर वापस जाएं",
  },
  es: {
    installerBadge: "Instalador solar certificado por MNRE",
    property: "Propiedad de instalación",
    progress: "Progreso",
    stepOf: "Paso {current} de {total}",
    step1: "Revisar cotización",
    step2: "Consultar su tasa",
    step3: "Comparar ofertas",
    step4: "Revisar y firmar",
    step5: "Listo",
    selectOptionTitle: "Seleccione su Paquete de Energía Limpia",
    selectOptionDesc: "Todas las cotizaciones incluyen equipos aprobados por MNRE ALMM, instalación llave en mano, medidor bidireccional y garantía completa. El precio al contado y financiado son idénticos.",
    good: "Básico",
    better: "Mejor Valor",
    best: "Premium",
    bestValue: "Más popular",
    rebate: "Subsidio",
    massSaveRebate: "Subsidio PM Surya Ghar",
    appliedAtPos: "Deducido directamente en factura",
    netPrice: "Precio Neto Después de Subsidios",
    savingsRange: "Ahorro Estimado en Factura",
    fullCashPrice: "Precio Total del Sistema",
    calculateFinancing: "Calcule su Inversión Mensual (EMI)",
    downPayment: "Pago Inicial",
    financeTerm: "Plazo de Financiamiento",
    estimatedEmi: "EMI Mensual Estimado",
    zeroDealerFees: "Cero Tarifas Ocultas Garantizadas",
    continuePrequal: "Ver Tasas Sin Afectar su CIBIL",
    prequalTitle: "Precalificación CIBIL Sin Impacto",
    prequalDesc: "Compare ofertas mensuales de SBI, Tata Capital e IREDA sin afectar su puntaje crediticio.",
    addCoApplicant: "Agregar un co-solicitante",
    coApplicantDesc: "Incluir los ingresos de un familiar puede aumentar la probabilidad de aprobación.",
    coApplicantName: "Nombre completo del co-solicitante (según PAN)",
    coApplicantDob: "Fecha de nacimiento del co-solicitante",
    coApplicantIncome: "Ingreso anual del co-solicitante (₹)",
    relationship: "Relación con usted",
    spouse: "Cónyuge",
    partner: "Co-propietario familiar",
    other: "Otro miembro del hogar",
    submitPrequal: "Enviar precalificación",
    backToQuote: "Volver a la cotización",
  },
};

const STEP_ORDER = ["quote_view", "prequal_form", "offers", "esign", "completed"] as const;
type Step = (typeof STEP_ORDER)[number];

interface Offer {
  id: string;
  lenderName: string;
  aprPct: number;
  termMonths: number;
  monthlyPaymentMinor: number;
  amountFinancedMinor: number;
  totalCostOfCreditMinor: number;
  totalInterestMinor: number;
  contractorBuyDownMinor: number;
  /** Locally computed estimate (no lender offer behind it), so it can never be e-signed. */
  isEstimate?: boolean;
}

/** Offer as returned by POST /v1/prequalifications (Mongo documents use `_id`). */
type RawBackendOffer = Partial<Omit<Offer, "id" | "isEstimate">> & { _id?: string; id?: string };

interface RawBackendOption {
  tier?: string;
  title?: string;
  priceMinor?: number;
  incentives?: Array<{ programmeId: string; name: string; amountMinor: number; paid: string }>;
  estimatedSavings?: { minAnnualMinor?: number; maxAnnualMinor?: number; assumptions?: string };
}

interface PublicQuoteResponse {
  _id?: string;
  isVerified?: boolean;
  requiresVerification?: boolean;
  homeowner?: { fullName?: string; phone?: string; email?: string };
  property?: { streetAddress?: string; city?: string; state?: string };
  contractor?: { name?: string; phone?: string; license?: string };
  options?: RawBackendOption[];
}

function normalizeBackendOffer(raw: RawBackendOffer): Offer | null {
  const id = raw._id ?? raw.id;
  if (!id || typeof raw.lenderName !== "string") return null;
  const amountFinancedMinor = Number(raw.amountFinancedMinor) || 0;
  const totalCostOfCreditMinor = Number(raw.totalCostOfCreditMinor) || 0;
  return {
    id: String(id),
    lenderName: raw.lenderName,
    aprPct: Number(raw.aprPct) || 0,
    termMonths: Number(raw.termMonths) || 0,
    monthlyPaymentMinor: Number(raw.monthlyPaymentMinor) || 0,
    amountFinancedMinor,
    totalCostOfCreditMinor,
    // The API does not send interest separately: finance charge = total repayable − amount financed
    // (the same formula the e-sign service uses for the signed KFS).
    totalInterestMinor:
      typeof raw.totalInterestMinor === "number"
        ? raw.totalInterestMinor
        : Math.max(0, totalCostOfCreditMinor - amountFinancedMinor),
    contractorBuyDownMinor: Number(raw.contractorBuyDownMinor) || 0,
  };
}

// Sample quote shown until the real one loads from /v1/quotes/public/:token.
const DEFAULT_QUOTE_DATA = {
  contractor: {
    name: "SunVolt Green Energy Pvt. Ltd.",
    phone: "+91 98110 54321",
    license: "MNRE Empanelment #MNRE-UP-2024-9182 · GSTIN: 07AAACG1829M1ZF",
  },
  property: "B-42, Sector 62, Noida, Uttar Pradesh 201309",
  options: {
    good: {
      title: "Good: 2 kW Grid-Tied Rooftop Solar + 5-Star Inverter AC",
      equipment: "Waaree 2 kW Monocrystalline ALMM Tier-1 Panels + Micro-Inverter",
      priceMinor: 15000000,
      incentives: [
        {
          id: "inc_good_surya_ghar",
          name: "PM Surya Ghar Muft Bijli Yojana Central Subsidy",
          amountMinor: 6000000,
          category: "pos_utility_rebate" as const,
          timing: "instant" as const,
        },
      ] as IncentiveItem[],
      savings: "₹24,000 - ₹36,000 / yr",
    },
    better: {
      title: "Better: 3 kW High-Efficiency Bifacial Solar System",
      equipment: "Tata Power Solar 3 kW Dual-Glass Bifacial System + 3.3 kVA Smart Inverter",
      priceMinor: 22000000,
      incentives: [
        {
          id: "inc_better_surya_ghar",
          name: "PM Surya Ghar Muft Bijli Yojana Maximum Subsidy",
          amountMinor: 7800000,
          category: "pos_utility_rebate" as const,
          timing: "instant" as const,
        },
        {
          id: "inc_better_state_incentive",
          name: "State DISCOM Clean Energy Incentive",
          amountMinor: 1500000,
          category: "federal_tax_credit" as const,
          timing: "after_installation" as const,
        },
      ] as IncentiveItem[],
      savings: "₹42,000 - ₹60,000 / yr",
    },
    best: {
      title: "Best: 5 kW Premium Solar + 5 kWh Lithium Battery Storage",
      equipment: "Adani Solar 5 kW N-Type TopCon Panels + Havells 5.12 kWh LiFePO4 Battery",
      priceMinor: 38000000,
      incentives: [
        {
          id: "inc_best_surya_ghar",
          name: "PM Surya Ghar Muft Bijli Yojana Maximum Subsidy",
          amountMinor: 7800000,
          category: "pos_utility_rebate" as const,
          timing: "instant" as const,
        },
        {
          id: "inc_best_state_incentive",
          name: "State Clean Energy Incentive / Tax Deduction",
          amountMinor: 2000000,
          category: "federal_tax_credit" as const,
          timing: "after_installation" as const,
        },
      ] as IncentiveItem[],
      savings: "₹70,000 - ₹95,000 / yr",
    },
  },
};
type QuoteData = typeof DEFAULT_QUOTE_DATA;

const TWO_DECIMALS = { minimumFractionDigits: 2, maximumFractionDigits: 2 };

const cardClass = "rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-8";
const headingClass = "font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl";
const labelClass = "mb-1.5 block text-sm font-semibold text-ink";
const inputClass =
  "block min-h-11 w-full min-w-0 rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-leaf focus:outline-none focus:ring-2 focus:ring-leaf/20 disabled:cursor-not-allowed disabled:bg-mist";
const primaryButtonClass =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-leaf px-6 py-2.5 text-base font-semibold text-white shadow-sm transition hover:bg-leaf-dark disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButtonClass =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-ink-soft transition hover:bg-mist hover:text-ink";
const checkboxClass = "mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded border-line accent-leaf";
const checkboxLabelClass =
  "flex cursor-pointer items-start gap-3 rounded-xl border border-line p-3 text-sm leading-relaxed text-ink-soft transition hover:border-leaf/50 has-[:checked]:border-leaf has-[:checked]:bg-leaf-light/50 sm:p-4";
// Phones: the step's main action sticks to the bottom of the screen. From `sm` up it sits in the flow.
const stickyBarClass =
  "sticky bottom-0 z-20 -mx-4 mt-6 border-t border-line bg-white px-4 pb-safe shadow-[0_-8px_16px_-12px_rgba(16,35,28,0.35)] sm:static sm:z-auto sm:mx-0 sm:mt-8 sm:border-t-0 sm:px-0 sm:pb-0 sm:shadow-none";

function InlineError({ message }: { message: string }) {
  return (
    <p role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <span className="min-w-0 break-words">{message}</span>
    </p>
  );
}

export default function HomeownerQuotePage() {
  const routerParams = useParams();
  const token = typeof routerParams?.token === "string" ? routerParams.token : "demo-token";

  const [lang, setLang] = useState<"en" | "hi">("en");
  const t = translations[lang];

  // API Quote Loading & Verification States
  const [loadingQuote, setLoadingQuote] = useState(true);
  const [quoteLoaded, setQuoteLoaded] = useState(false);
  const [quoteFetchError, setQuoteFetchError] = useState<string | null>(null);
  const [isVerified, setIsVerified] = useState(false);
  const [requiresVerification, setRequiresVerification] = useState(false);
  const [quoteId, setQuoteId] = useState<string | null>(null);

  // OTP Verification Modal State
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [otpInput, setOtpInput] = useState("");
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  // Demo deployments have no SMS provider, so the API returns the code and we show it in the modal.
  const [otpTestCode, setOtpTestCode] = useState<string | null>(null);
  // Set when verification was started from the "check your rate" path, so we continue there afterwards.
  const [resumePrequalAfterOtp, setResumePrequalAfterOtp] = useState(false);
  const otpInputRef = useRef<HTMLInputElement>(null);

  // Prequal & Offer Submission State
  const [prequalSubmitting, setPrequalSubmitting] = useState(false);
  const [prequalError, setPrequalError] = useState<string | null>(null);
  const [prequalId, setPrequalId] = useState<string | null>(null);
  const [backendOffers, setBackendOffers] = useState<Offer[]>([]);
  const [isStreamingOffers, setIsStreamingOffers] = useState(false);

  // E-Sign Submission State
  const [esignSubmitting, setEsignSubmitting] = useState(false);
  const [esignError, setEsignError] = useState<string | null>(null);
  const [esignSuccessData, setEsignSuccessData] = useState<{ documentId?: string; signatureHash?: string } | null>(null);

  // Step State: "quote_view" | "prequal_form" | "offers" | "esign" | "completed"
  const [currentStep, setCurrentStep] = useState<Step>("quote_view");

  const [selectedTier, setSelectedTier] = useState<"good" | "better" | "best">("better");
  const [downPayment, setDownPayment] = useState(20000);
  const [selectedTerm, setSelectedTerm] = useState(60);

  // Pre-qual Form State - Affirmative consent required under RBI guidelines
  const [applicant, setApplicant] = useState({
    fullName: "Rajesh Kumar Sharma",
    phone: "+91 98765 43210",
    email: "rajesh.sharma@example.in",
    dateOfBirth: "1984-07-16",
    annualIncome: 1200000,
    housingPayment: 25000,
    panNumber: "ABCDE1234F",
    softPullConsent: false,
  });

  // Co-Applicant State
  const [hasCoApplicant, setHasCoApplicant] = useState(false);
  const [coApplicant, setCoApplicant] = useState({
    fullName: "",
    dateOfBirth: "",
    annualIncome: 0,
    relationship: "Spouse",
  });

  // Selected Offer State - Signature must start empty
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null);
  const [signatureName, setSignatureName] = useState("");
  const [tilaAcknowledged, setTilaAcknowledged] = useState(false);
  const [esignConsent, setEsignConsent] = useState(false);
  const [jobCompletionConfirmed, setJobCompletionConfirmed] = useState(false);
  const [rescissionExercised, setRescissionExercised] = useState(false);

  // Dynamic Quote Data populated from backend
  const [quoteData, setQuoteData] = useState<QuoteData>(DEFAULT_QUOTE_DATA);

  // Fetch real quote data from /v1/quotes/public/:token
  const loadPublicQuote = useCallback(async () => {
    setLoadingQuote(true);
    setQuoteFetchError(null);
    try {
      const res = await apiFetch(`/v1/quotes/public/${token}`);
      if (res.status === 404) {
        setQuoteFetchError("This quote link is invalid or has expired.");
        return;
      }
      if (!res.ok) {
        throw new Error(await readApiError(res, `We couldn’t load your quote (error ${res.status}). Please try again.`));
      }
      const data = (await res.json()) as PublicQuoteResponse;
      setQuoteId(data._id ?? null);
      setIsVerified(Boolean(data.isVerified));
      setRequiresVerification(Boolean(data.requiresVerification));

      // Populate applicant PII if unmasked/available
      const homeowner = data.homeowner;
      if (homeowner) {
        setApplicant((prev) => ({
          ...prev,
          fullName: homeowner.fullName || prev.fullName,
          phone: homeowner.phone || prev.phone,
          email: homeowner.email || prev.email,
        }));
      }

      const backendOptions = Array.isArray(data.options) ? data.options : [];
      const property = data.property;
      const contractor = data.contractor;

      // Functional update: merge onto the latest state instead of a stale closure.
      setQuoteData((prev) => {
        // Map dynamic options if received from backend
        const mappedOptions: QuoteData["options"] = { ...prev.options };
        for (const opt of backendOptions) {
          const tierKey = (opt.tier || "").toLowerCase();
          if (tierKey === "good" || tierKey === "better" || tierKey === "best") {
            const incMapped: IncentiveItem[] = (opt.incentives || []).map((i) => ({
              id: i.programmeId,
              name: i.name,
              amountMinor: i.amountMinor,
              category: i.paid === "instant" ? "pos_utility_rebate" : "post_install_rebate",
              timing: i.paid === "instant" ? "instant" : "after_installation",
            }));

            mappedOptions[tierKey] = {
              title: opt.title || mappedOptions[tierKey].title,
              equipment: mappedOptions[tierKey].equipment,
              priceMinor: opt.priceMinor || mappedOptions[tierKey].priceMinor,
              incentives: incMapped.length > 0 ? incMapped : mappedOptions[tierKey].incentives,
              savings: opt.estimatedSavings?.assumptions || mappedOptions[tierKey].savings,
            };
          }
        }

        const propStr = property
          ? [property.streetAddress, property.city, property.state].filter(Boolean).join(", ")
          : "";

        return {
          ...prev,
          contractor: contractor?.name
            ? {
                name: contractor.name,
                phone: contractor.phone || prev.contractor.phone,
                license: contractor.license || prev.contractor.license,
              }
            : prev.contractor,
          property: propStr || prev.property,
          options: mappedOptions,
        };
      });
      setQuoteLoaded(true);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "We couldn’t load your quote. Please try again.";
      setQuoteFetchError(message);
    } finally {
      setLoadingQuote(false);
    }
  }, [token]);

  useEffect(() => {
    loadPublicQuote();
  }, [loadPublicQuote]);

  // Each step starts at the top of the page (otherwise phones land halfway down the next step).
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [currentStep]);

  // OTP modal: focus the code field, close on Escape, stop the page scrolling behind it.
  useEffect(() => {
    if (!otpModalOpen) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    otpInputRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOtpModalOpen(false);
        setResumePrequalAfterOtp(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [otpModalOpen]);

  const closeOtpModal = () => {
    setOtpModalOpen(false);
    setResumePrequalAfterOtp(false);
  };

  // Request Homeowner OTP
  const handleRequestOtp = async () => {
    setOtpSending(true);
    setOtpError(null);
    setOtpTestCode(null);
    setOtpInput("");
    // Open straight away so the homeowner sees progress, and any send error lands inside the dialog.
    setOtpModalOpen(true);
    try {
      const res = await apiFetch("/v1/auth/homeowner/request-otp", {
        method: "POST",
        body: JSON.stringify({ quoteToken: token, channel: "sms" }),
      });
      if (!res.ok) {
        throw new Error(await readApiError(res, "We couldn’t send a verification code. Please try again."));
      }
      const data = (await res.json().catch(() => ({}))) as { testOtp?: unknown };
      const testOtp = typeof data.testOtp === "string" ? data.testOtp.replace(/\D/g, "").slice(0, 6) : "";
      setOtpTestCode(testOtp.length === 6 ? testOtp : null);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "We couldn’t send a verification code. Please try again.";
      setOtpError(message);
    } finally {
      setOtpSending(false);
    }
  };

  // Verify Homeowner OTP
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otpInput.length !== 6 || otpVerifying) return;
    setOtpVerifying(true);
    setOtpError(null);
    try {
      const res = await apiFetch("/v1/auth/homeowner/verify-otp", {
        method: "POST",
        body: JSON.stringify({ quoteToken: token, code: otpInput }),
      });
      if (!res.ok) {
        throw new Error(await readApiError(res, "That code didn’t work. Check it and try again."));
      }
      setIsVerified(true);
      setRequiresVerification(false);
      setOtpModalOpen(false);
      setOtpInput("");
      setOtpTestCode(null);
      setPrequalError(null);
      setEsignError(null);
      if (resumePrequalAfterOtp) {
        setResumePrequalAfterOtp(false);
        setCurrentStep("prequal_form");
      }
      // Reload quote with authenticated credentials to reveal unmasked PII
      await loadPublicQuote();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Verification failed. Please try again.";
      setOtpError(message);
    } finally {
      setOtpVerifying(false);
    }
  };

  // Checking a rate needs an OTP-verified homeowner session, so verify first if needed.
  const handleStartPrequal = () => {
    setPrequalError(null);
    if (!isVerified) {
      setResumePrequalAfterOtp(true);
      void handleRequestOtp();
      return;
    }
    setCurrentStep("prequal_form");
  };

  // Submit Prequalification to /v1/prequalifications
  const handlePrequalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (prequalSubmitting) return;
    setPrequalError(null);

    if (!isVerified) {
      setPrequalError("Verify your mobile number first, then submit again.");
      setResumePrequalAfterOtp(true);
      void handleRequestOtp();
      return;
    }

    setPrequalSubmitting(true);

    try {
      const idempotencyKey = `idemp_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      const payload = {
        quoteId: quoteId || "qte_sample_123",
        selectedTier,
        downPaymentMinor: downPayment * 100,
        applicant: {
          dateOfBirth: applicant.dateOfBirth,
          annualIncomeMinor: applicant.annualIncome * 100,
          housingPaymentMinor: applicant.housingPayment * 100,
          panNumber: applicant.panNumber,
        },
        consent: {
          softPullAgreed: true,
          tcpaAgreed: true,
          consentVersion: "2026-v1",
        },
      };

      const res = await apiFetch("/v1/prequalifications", {
        method: "POST",
        headers: {
          "idempotency-key": idempotencyKey,
        },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        // Session missing or expired: verify the phone again, then the homeowner resubmits.
        setIsVerified(false);
        setRequiresVerification(true);
        setPrequalError("Please verify your mobile number first. Enter the code, then submit again.");
        setResumePrequalAfterOtp(true);
        void handleRequestOtp();
        return;
      }

      if (!res.ok) {
        setPrequalError(await readApiError(res, "We couldn’t check your rate right now. Please try again."));
        return;
      }

      const resData = (await res.json()) as {
        prequalification?: { _id?: string };
        offers?: RawBackendOffer[];
      };
      setPrequalId(resData.prequalification?._id ?? null);

      const offers = Array.isArray(resData.offers)
        ? resData.offers.map(normalizeBackendOffer).filter((offer): offer is Offer => offer !== null)
        : [];
      setBackendOffers(offers);
      setSelectedOffer(null);
      setEsignError(null);
      setCurrentStep("offers");
    } catch {
      setPrequalError("We couldn’t reach the server. Check your connection and try again.");
    } finally {
      setPrequalSubmitting(false);
    }
  };

  // Execute E-Sign via POST /v1/esign/submit
  const handleExecuteEsign = async () => {
    if (esignSubmitting || !selectedOffer) return;
    setEsignError(null);

    if (selectedOffer.isEstimate) {
      setEsignError("This is an estimate, not a lender offer, so it can’t be signed. Go back and check your rate to get offers you can sign.");
      return;
    }

    setEsignSubmitting(true);

    try {
      const res = await apiFetch("/v1/esign/submit", {
        method: "POST",
        body: JSON.stringify({
          offerId: selectedOffer.id,
          signatureDataUrl: `data:image/svg+xml;utf8,<svg>${encodeURIComponent(signatureName)}</svg>`,
          esignConsentAgreed: true,
          tilaAcknowledged: true,
        }),
      });

      if (res.status === 401) {
        setIsVerified(false);
        setRequiresVerification(true);
        setEsignError("Your session has expired, so the agreement was not signed. Verify your mobile number, then sign again.");
        void handleRequestOtp();
        return;
      }

      if (!res.ok) {
        setEsignError(await readApiError(res, "We couldn’t record your signature, so the agreement was not signed. Please try again."));
        return;
      }

      const data = (await res.json().catch(() => ({}))) as { documentId?: string; signatureHash?: string };
      setEsignSuccessData(data);
      setCurrentStep("completed");
    } catch {
      setEsignError("We couldn’t reach the server, so the agreement was not signed. Check your connection and try again.");
    } finally {
      setEsignSubmitting(false);
    }
  };

  const currentOption = quoteData.options[selectedTier];
  const cashPrice = currentOption.priceMinor / 100;

  // Centralized Financial Engine: calculate initial breakdown
  const financingBreakdown = calculateFinancingBreakdown({
    grossPriceMinor: currentOption.priceMinor,
    downPaymentMinor: downPayment * 100,
    incentives: currentOption.incentives,
    annualRatePct: 7.00,
    termMonths: 60,
  });

  // Clamped down payment to ensure at least ₹500 remains financed for loan calculations
  const maxDownPayment = Math.max(0, Math.floor(financingBreakdown.netInvoiceMinor / 100) - 500);
  const clampedDownPayment = Math.min(downPayment, maxDownPayment);

  // Multi-Lender Offers computed safely with minor-unit precision using centralized engine
  const calc1 = calculateFinancingBreakdown({
    grossPriceMinor: currentOption.priceMinor,
    downPaymentMinor: clampedDownPayment * 100,
    incentives: currentOption.incentives,
    annualRatePct: 7.00,
    termMonths: 60,
  });

  const calc2 = calculateFinancingBreakdown({
    grossPriceMinor: currentOption.priceMinor,
    downPaymentMinor: clampedDownPayment * 100,
    incentives: currentOption.incentives,
    annualRatePct: 8.25,
    termMonths: 84,
    contractorBuyDownPct: 2.5,
  });

  const calc3 = calculateFinancingBreakdown({
    grossPriceMinor: currentOption.priceMinor,
    downPaymentMinor: clampedDownPayment * 100,
    incentives: currentOption.incentives,
    annualRatePct: 7.50,
    termMonths: 120,
  });

  // Real lender offers whenever the API returned any; local estimates only as a labelled fallback.
  const usingEstimatedOffers = backendOffers.length === 0;
  const activeOffers: Offer[] = !usingEstimatedOffers ? backendOffers : [
    {
      id: "ofr_1",
      lenderName: "State Bank of India (Surya Ghar Solar Loan)",
      aprPct: 7.00,
      termMonths: 60,
      monthlyPaymentMinor: calc1.monthlyPaymentMinor,
      amountFinancedMinor: calc1.amountFinancedMinor,
      totalCostOfCreditMinor: calc1.totalPaymentsMinor,
      totalInterestMinor: calc1.financeChargeMinor,
      contractorBuyDownMinor: 0,
      isEstimate: true,
    },
    {
      id: "ofr_2",
      lenderName: "Tata Capital Clean Energy / Rooftop Loan",
      aprPct: 8.25,
      termMonths: 84,
      monthlyPaymentMinor: calc2.monthlyPaymentMinor,
      amountFinancedMinor: calc2.amountFinancedMinor,
      totalCostOfCreditMinor: calc2.totalPaymentsMinor,
      totalInterestMinor: calc2.financeChargeMinor,
      contractorBuyDownMinor: calc2.contractorBuyDownMinor,
      isEstimate: true,
    },
    {
      id: "ofr_3",
      lenderName: "Canara Bank / IREDA Green Finance",
      aprPct: 7.50,
      termMonths: 120,
      monthlyPaymentMinor: calc3.monthlyPaymentMinor,
      amountFinancedMinor: calc3.amountFinancedMinor,
      totalCostOfCreditMinor: calc3.totalPaymentsMinor,
      totalInterestMinor: calc3.financeChargeMinor,
      contractorBuyDownMinor: 0,
      isEstimate: true,
    },
  ].sort((a, b) => a.totalCostOfCreditMinor - b.totalCostOfCreditMinor);
  const offersAmountFinancedMinor = usingEstimatedOffers
    ? calc1.amountFinancedMinor
    : backendOffers[0].amountFinancedMinor;

  const instantSubsidyFor = (incentives: IncentiveItem[]) =>
    incentives.filter((i) => i.timing === "instant").reduce((s, i) => s + i.amountMinor, 0);

  const stepLabels = [t.step1, t.step2, t.step3, t.step4, t.step5];
  const stepIndex = STEP_ORDER.indexOf(currentStep);
  const stepCountLabel = t.stepOf
    .replace("{current}", String(stepIndex + 1))
    .replace("{total}", String(STEP_ORDER.length));

  return (
    <div className="min-h-screen bg-mist pb-10 text-ink">
      {/* Session status */}
      <div className="border-b border-ink bg-ink px-4 py-2 text-center text-xs text-white/80">
        <span className="font-semibold text-white">GreenQuote ·</span>{" "}
        {isVerified ? "Phone verified: showing your full quote" : "Preview: personal details are hidden until you verify your phone"}
      </div>

      {/* Verification Notice Banner */}
      {requiresVerification && !isVerified && (
        <div className="border-b border-line bg-white">
          <div className="mx-auto flex max-w-4xl flex-col items-stretch gap-3 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
            <div className="flex min-w-0 items-start gap-2.5 text-sm text-ink-soft">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-leaf" aria-hidden />
              <span>
                Your name and address are hidden. Verify your mobile number to see your full quote and check loan offers.
              </span>
            </div>
            <button
              type="button"
              onClick={() => void handleRequestOtp()}
              disabled={otpSending}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-leaf px-4 text-sm font-semibold text-white transition hover:bg-leaf-dark disabled:opacity-60"
            >
              {otpSending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : (
                <KeyRound className="h-4 w-4" aria-hidden />
              )}
              <span>{otpSending ? "Sending code…" : "Verify via OTP"}</span>
            </button>
          </div>
        </div>
      )}

      {/* OTP Modal */}
      {otpModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/60 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeOtpModal();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="otp-dialog-title"
            aria-describedby="otp-dialog-desc"
            className="relative max-h-[90dvh] w-full overflow-y-auto rounded-t-2xl bg-white shadow-2xl sm:max-w-md sm:rounded-2xl"
          >
            <div className="space-y-4 p-5 sm:p-6">
              <button
                type="button"
                onClick={closeOtpModal}
                aria-label="Close"
                className="absolute right-2 top-2 inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted transition hover:bg-mist hover:text-ink"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>

              <div className="space-y-1 text-center">
                <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-leaf-light text-leaf">
                  <KeyRound className="h-5 w-5" aria-hidden />
                </div>
                <h2 id="otp-dialog-title" className="font-display text-xl font-semibold text-ink">
                  Homeowner OTP verification
                </h2>
                <p id="otp-dialog-desc" className="text-sm text-ink-soft">
                  {resumePrequalAfterOtp && "Confirm it’s you before we check your loan offers. "}
                  {otpSending
                    ? "Sending a 6-digit code…"
                    : otpTestCode
                      ? "Enter the 6-digit code to verify your mobile number."
                      : "Enter the 6-digit code sent to your registered mobile number."}
                </p>
              </div>

              {otpTestCode && (
                <div className="rounded-xl border border-line bg-mist p-3 text-sm text-ink">
                  <p className="flex items-start gap-2">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-leaf" aria-hidden />
                    <span>
                      Demo mode: no SMS is sent. Your code is{" "}
                      <strong className="tabular font-mono tracking-wider">{otpTestCode}</strong>
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpInput(otpTestCode);
                      otpInputRef.current?.focus();
                    }}
                    className="mt-2 inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-leaf bg-white px-3 text-sm font-semibold text-leaf-dark transition hover:bg-leaf-light"
                  >
                    Fill in the code
                  </button>
                </div>
              )}

              {otpError && <InlineError message={otpError} />}

              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div>
                  <label htmlFor="otp-code" className="sr-only">
                    6-digit code
                  </label>
                  <input
                    id="otp-code"
                    ref={otpInputRef}
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="\d{6}"
                    maxLength={6}
                    required
                    placeholder="e.g. 123456"
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    className="tabular block min-h-14 w-full rounded-xl border border-line py-3 text-center font-mono text-2xl tracking-[0.3em] text-ink placeholder:text-base placeholder:tracking-normal placeholder:text-ink-muted/60 focus:border-leaf focus:outline-none focus:ring-2 focus:ring-leaf/20"
                  />
                </div>

                <div className="flex flex-col-reverse gap-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={closeOtpModal}
                    className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-line px-4 text-sm font-semibold text-ink-soft transition hover:bg-mist"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={otpInput.length !== 6 || otpVerifying}
                    className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-leaf px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-leaf-dark disabled:opacity-50"
                  >
                    {otpVerifying && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                    {otpVerifying ? "Verifying…" : "Verify & unlock"}
                  </button>
                </div>
              </form>

              <button
                type="button"
                onClick={() => void handleRequestOtp()}
                disabled={otpSending}
                className="inline-flex min-h-11 w-full items-center justify-center text-sm font-semibold text-leaf transition hover:text-leaf-dark disabled:opacity-50"
              >
                Didn’t get a code? Send a new one
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Trust Header */}
      <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex min-h-16 max-w-4xl items-center justify-between gap-3 px-3 py-2 sm:px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandMark className="h-8 w-8" />
            <div className="min-w-0">
              <span className="block truncate font-display text-sm font-semibold leading-tight text-ink sm:text-base">
                {quoteLoaded ? quoteData.contractor.name : "GreenQuote"}
              </span>
              {quoteLoaded && (
                <span className="flex min-w-0 items-center gap-1 text-[11px] font-semibold text-leaf">
                  <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden />
                  <span className="truncate">{t.installerBadge}</span>
                </span>
              )}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            {quoteLoaded && (
              <div className="hidden max-w-[16rem] text-right md:block">
                <span className="block text-xs text-ink-muted">{t.property}</span>
                <span className="block truncate text-xs font-semibold text-ink">{quoteData.property}</span>
              </div>
            )}
            <button
              type="button"
              onClick={() => setLang((current) => (current === "en" ? "hi" : "en"))}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-line px-3 text-sm font-semibold text-ink-soft transition hover:bg-mist"
              title="भाषा बदलें / Change language"
              aria-label={lang === "en" ? "हिंदी में देखें (View in Hindi)" : "View in English"}
            >
              <Globe className="h-4 w-4 text-leaf" aria-hidden />
              <span>{lang === "en" ? "हिंदी" : "English"}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Flow Container */}
      <main className="mx-auto max-w-4xl px-3 pt-5 sm:px-4 sm:pt-8">
        {loadingQuote && !quoteLoaded ? (
          <div className={`${cardClass} flex items-center justify-center gap-3 py-16 text-ink-soft`} role="status">
            <Loader2 className="h-5 w-5 animate-spin text-leaf" aria-hidden />
            <span>Loading your quote…</span>
          </div>
        ) : quoteFetchError && !quoteLoaded ? (
          <div className={`${cardClass} space-y-4 text-center`}>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-700">
              <AlertTriangle className="h-6 w-6" aria-hidden />
            </div>
            <div>
              <h1 className={headingClass}>We couldn’t open this quote</h1>
              <p className="mx-auto mt-2 max-w-md break-words text-sm text-ink-soft">{quoteFetchError}</p>
              <p className="mx-auto mt-1 max-w-md text-sm text-ink-muted">
                If the link has expired, ask your installer to send a new one.
              </p>
            </div>
            <button type="button" onClick={() => void loadPublicQuote()} className={`${primaryButtonClass} w-full sm:w-auto`}>
              <RefreshCw className="h-4 w-4" aria-hidden />
              Try again
            </button>
          </div>
        ) : (
          <>
            {quoteFetchError && (
              <div className="mb-4 flex flex-col gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between">
                <span className="flex min-w-0 items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  <span className="break-words">{quoteFetchError}</span>
                </span>
                <button
                  type="button"
                  onClick={() => void loadPublicQuote()}
                  className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-3 font-semibold"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden />
                  Try again
                </button>
              </div>
            )}

            {/* Step Indicator */}
            <nav aria-label={t.progress} className="mb-5 sm:mb-8">
              {/* Phones: compact label + progress bar */}
              <div className="rounded-xl border border-line bg-white p-3 sm:hidden">
                <p className="text-sm font-semibold text-ink">
                  <span className="font-medium text-ink-muted">{stepCountLabel} · </span>
                  {stepLabels[stepIndex]}
                </p>
                <div
                  className="mt-2 h-1.5 overflow-hidden rounded-full bg-mist"
                  role="progressbar"
                  aria-label={t.progress}
                  aria-valuemin={1}
                  aria-valuemax={STEP_ORDER.length}
                  aria-valuenow={stepIndex + 1}
                  aria-valuetext={`${stepCountLabel}: ${stepLabels[stepIndex]}`}
                >
                  <div
                    className="h-full rounded-full bg-leaf transition-all"
                    style={{ width: `${((stepIndex + 1) / STEP_ORDER.length) * 100}%` }}
                  />
                </div>
              </div>

              {/* sm and up: the full numbered row */}
              <ol className="hidden items-center gap-2 rounded-xl border border-line bg-white p-3 sm:flex">
                {stepLabels.map((label, i) => {
                  const isDone = i < stepIndex;
                  const isCurrent = i === stepIndex;
                  const isLast = i === stepLabels.length - 1;
                  return (
                    <li
                      key={label}
                      aria-current={isCurrent ? "step" : undefined}
                      className={`flex min-w-0 items-center gap-2 ${isLast ? "" : "flex-1"}`}
                    >
                      <span
                        className={`tabular flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          isDone
                            ? "bg-leaf text-white"
                            : isCurrent
                              ? "bg-leaf-light text-leaf-dark ring-1 ring-leaf"
                              : "bg-mist text-ink-muted"
                        }`}
                      >
                        {isDone ? <Check className="h-3.5 w-3.5" aria-hidden /> : i + 1}
                      </span>
                      <span
                        title={label}
                        className={`truncate text-xs font-semibold ${
                          isCurrent ? "text-ink" : isDone ? "text-ink-soft" : "text-ink-muted"
                        }`}
                      >
                        {label}
                      </span>
                      {!isLast && <span aria-hidden className="h-px min-w-4 flex-1 bg-line" />}
                    </li>
                  );
                })}
              </ol>
            </nav>

            {/* STEP 1: QUOTE REVIEW & FINANCING ESTIMATOR */}
            {currentStep === "quote_view" && (
              <div className={cardClass}>
                <h1 className={`${headingClass} mb-2`}>Choose your solar system</h1>
                <p className="mb-2 text-sm text-ink-soft">
                  Every option includes MNRE ALMM-listed panels, installation, DISCOM net-metering approval and
                  warranty. The price is the same whether you pay in cash or take a loan.
                </p>
                <p className="mb-6 break-words text-sm text-ink-muted md:hidden">
                  {t.property}: <span className="font-semibold text-ink-soft">{quoteData.property}</span>
                </p>

                {/* 3 Tier Selector */}
                <div className="mb-6 grid grid-cols-1 gap-4 pt-2 md:grid-cols-3 md:gap-3">
                  {(["good", "better", "best"] as const).map((tierKey) => {
                    const opt = quoteData.options[tierKey];
                    const isSel = selectedTier === tierKey;
                    return (
                      <button
                        key={tierKey}
                        type="button"
                        onClick={() => setSelectedTier(tierKey)}
                        aria-pressed={isSel}
                        className={`relative flex min-w-0 flex-col rounded-xl border-2 p-4 text-left transition ${
                          isSel
                            ? "border-leaf bg-leaf-light/50 shadow-sm ring-1 ring-leaf"
                            : "border-line bg-white hover:border-ink-muted/50"
                        }`}
                      >
                        {tierKey === "better" && (
                          <span className="absolute -top-2.5 right-3 rounded-full bg-leaf px-2 py-0.5 text-[11px] font-semibold text-white">
                            {t.bestValue}
                          </span>
                        )}
                        <span className="mb-0.5 block text-sm font-semibold text-ink-muted">{t[tierKey]}</span>
                        <span className="line-clamp-2 block break-words text-sm font-semibold text-ink">{opt.title}</span>
                        <span className="tabular mt-2 block text-xl font-extrabold text-ink">
                          {formatCurrency(opt.priceMinor, "INR")}
                        </span>
                        <span className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-full bg-sun-light px-2 py-0.5 text-xs font-semibold text-ink">
                          <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-sun" />
                          <span className="tabular">−{formatCurrency(instantSubsidyFor(opt.incentives), "INR")}</span>
                          instant subsidy
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Tier Breakdown Card */}
                <div className="space-y-4 rounded-xl border border-line bg-mist p-4 sm:p-5">
                  <div className="flex flex-col justify-between gap-2 border-b border-line pb-3 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <h2 className="break-words text-sm font-semibold text-ink sm:text-base">{currentOption.title}</h2>
                      <p className="break-words text-xs text-ink-muted">{currentOption.equipment}</p>
                    </div>
                    <div className="shrink-0 sm:text-right">
                      <span className="block text-xs font-semibold text-ink-muted">Gross system price</span>
                      <span className="tabular text-xl font-extrabold text-ink sm:text-2xl">
                        {formatCurrency(financingBreakdown.grossPriceMinor, "INR")}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
                    <div className="rounded-lg border border-sun/50 bg-sun-light p-3">
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-ink-soft">
                        <Sparkles className="h-3.5 w-3.5 shrink-0 text-sun-dark" aria-hidden />
                        PM Surya Ghar subsidy
                      </span>
                      <span className="tabular block text-base font-bold text-ink">
                        −{formatCurrency(financingBreakdown.posRebatesMinor, "INR")}
                      </span>
                      <span className="mt-0.5 block text-xs text-ink-soft">Deducted upfront from your quote</span>
                    </div>
                    <div className="rounded-lg border border-line bg-white p-3">
                      <span className="block text-xs font-semibold text-ink-soft">Net payable</span>
                      <span className="tabular block text-base font-bold text-ink">
                        {formatCurrency(financingBreakdown.netInvoiceMinor, "INR")}
                      </span>
                      <span className="mt-0.5 block text-xs text-ink-muted">Pay by down payment or bank loan</span>
                    </div>
                    <div className="rounded-lg border border-line bg-white p-3">
                      <span className="block text-xs font-semibold text-ink-soft">Est. yearly power bill savings</span>
                      <span className="tabular block break-words text-base font-bold text-leaf-dark">{currentOption.savings}</span>
                      <span className="mt-0.5 block text-xs text-ink-muted">Based on your state DISCOM tariffs</span>
                    </div>
                  </div>

                  {/* Future incentive transparency card */}
                  {financingBreakdown.taxCreditsMinor > 0 && (
                    <div className="flex items-start gap-2.5 rounded-lg border border-line bg-white p-3 text-sm">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-leaf" aria-hidden />
                      <div className="min-w-0">
                        <span className="block font-semibold text-ink">
                          Extra state incentive after installation:{" "}
                          <span className="tabular">{formatCurrency(financingBreakdown.taxCreditsMinor, "INR")}</span>
                        </span>
                        <p className="mt-0.5 text-xs text-ink-soft">
                          You claim this after commissioning, through your tax return or your state nodal agency. It
                          does <strong>not</strong> reduce today’s price or your loan amount.
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Down Payment Slider with Dynamic Safe Clamping */}
                <div className="mt-6 border-t border-line pt-6">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <label htmlFor="downPaymentSlider" className="text-sm font-semibold text-ink">
                      Down payment (optional)
                    </label>
                    <span className="tabular text-base font-bold text-ink">
                      {formatCurrency(clampedDownPayment * 100, "INR")}
                    </span>
                  </div>
                  <input
                    id="downPaymentSlider"
                    type="range"
                    min="0"
                    max={maxDownPayment}
                    step="5000"
                    value={clampedDownPayment}
                    onChange={(e) => setDownPayment(parseInt(e.target.value, 10) || 0)}
                    className="h-8 w-full cursor-pointer accent-leaf"
                    aria-valuemin={0}
                    aria-valuemax={maxDownPayment}
                    aria-valuenow={clampedDownPayment}
                    aria-valuetext={formatCurrency(clampedDownPayment * 100, "INR")}
                  />
                  <div className="mt-1 flex flex-wrap justify-between gap-x-4 gap-y-1 text-xs text-ink-muted">
                    <span>₹0 down</span>
                    <span>
                      Amount to finance:{" "}
                      <strong className="tabular text-ink">{formatCurrency(calc1.amountFinancedMinor, "INR")}</strong>{" "}
                      after the <span className="tabular">{formatCurrency(financingBreakdown.posRebatesMinor, "INR")}</span> instant
                      subsidy
                    </span>
                  </div>
                </div>

                {/* Action */}
                <div className={stickyBarClass}>
                  <div className="flex flex-col gap-1.5 py-3 sm:flex-row-reverse sm:items-center sm:justify-between sm:gap-4 sm:py-0">
                    <button
                      type="button"
                      onClick={handleStartPrequal}
                      disabled={otpSending && resumePrequalAfterOtp}
                      className={`${primaryButtonClass} w-full sm:w-auto`}
                    >
                      <span>Check real loan offers</span>
                      <ArrowRight className="h-5 w-5" aria-hidden />
                    </button>
                    <p className="text-center text-xs text-ink-muted sm:text-left">
                      {isVerified
                        ? "Soft check only. No impact on your CIBIL score."
                        : "We’ll verify your mobile number first. No impact on your CIBIL score."}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: PRE-QUALIFICATION FORM */}
            {currentStep === "prequal_form" && (
              <div className={cardClass}>
                <div className="mb-4 flex w-fit max-w-full items-center gap-2 rounded-full border border-leaf/30 bg-leaf-light px-3 py-1 text-xs font-semibold text-leaf-dark">
                  <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden />
                  <span>Soft credit check · free · no impact on your score</span>
                </div>
                <h1 className={`${headingClass} mb-1`}>Pre-qualify in under 60 seconds</h1>
                <p className="mb-4 text-sm text-ink-soft">
                  We check your rate with up to 3 partner lenders at once. No hard credit check happens until you
                  review the final terms and choose to go ahead.
                </p>
                <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-mist px-3 py-2 text-sm text-ink-soft">
                  <span>
                    Option: <strong className="text-ink">{t[selectedTier]}</strong>
                  </span>
                  <span>
                    Amount to finance:{" "}
                    <strong className="tabular text-ink">{formatCurrency(calc1.amountFinancedMinor, "INR")}</strong>
                  </span>
                </div>

                <form onSubmit={handlePrequalSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="min-w-0">
                      <label htmlFor="fullName" className={labelClass}>Full legal name</label>
                      <input
                        id="fullName"
                        type="text"
                        required
                        autoComplete="name"
                        value={applicant.fullName}
                        onChange={(e) => setApplicant({ ...applicant, fullName: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div className="min-w-0">
                      <label htmlFor="dateOfBirth" className={labelClass}>Date of birth</label>
                      <input
                        id="dateOfBirth"
                        type="date"
                        required
                        autoComplete="bday"
                        value={applicant.dateOfBirth}
                        onChange={(e) => setApplicant({ ...applicant, dateOfBirth: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="min-w-0">
                      <label htmlFor="phone" className={labelClass}>Mobile number</label>
                      <input
                        id="phone"
                        type="tel"
                        required
                        autoComplete="tel"
                        value={applicant.phone}
                        onChange={(e) => setApplicant({ ...applicant, phone: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div className="min-w-0">
                      <label htmlFor="email" className={labelClass}>Email</label>
                      <input
                        id="email"
                        type="email"
                        required
                        autoComplete="email"
                        value={applicant.email}
                        onChange={(e) => setApplicant({ ...applicant, email: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="min-w-0">
                      <label htmlFor="annualIncome" className={labelClass}>Annual household income (₹)</label>
                      <input
                        id="annualIncome"
                        type="number"
                        inputMode="numeric"
                        required
                        min="100000"
                        value={applicant.annualIncome}
                        onChange={(e) => setApplicant({ ...applicant, annualIncome: parseInt(e.target.value, 10) || 0 })}
                        className={`${inputClass} tabular`}
                      />
                    </div>
                    <div className="min-w-0">
                      <label htmlFor="housingPayment" className={labelClass}>Monthly rent or home EMI (₹)</label>
                      <input
                        id="housingPayment"
                        type="number"
                        inputMode="numeric"
                        required
                        value={applicant.housingPayment}
                        onChange={(e) => setApplicant({ ...applicant, housingPayment: parseInt(e.target.value, 10) || 0 })}
                        className={`${inputClass} tabular`}
                      />
                    </div>
                    <div className="min-w-0">
                      <label htmlFor="panNumber" className={labelClass}>PAN</label>
                      <input
                        id="panNumber"
                        type="text"
                        maxLength={10}
                        required
                        autoCapitalize="characters"
                        autoComplete="off"
                        spellCheck={false}
                        value={applicant.panNumber}
                        onChange={(e) => setApplicant({ ...applicant, panNumber: e.target.value.toUpperCase().slice(0, 10) })}
                        placeholder="ABCDE1234F"
                        className={`${inputClass} font-mono uppercase tracking-wider`}
                      />
                    </div>
                  </div>
                  <p className="flex items-start gap-2 pt-1 text-xs text-ink-muted">
                    <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-leaf" aria-hidden />
                    <span>Your details are encrypted and handled under the DPDP Act, 2023 and RBI privacy rules.</span>
                  </p>

                  {/* Co-Applicant Support */}
                  <div className="border-t border-line pt-4">
                    <label htmlFor="hasCoApplicant" className="flex min-h-11 cursor-pointer items-center justify-between gap-3">
                      <span className="flex min-w-0 items-center gap-2">
                        <UserPlus className="h-4 w-4 shrink-0 text-leaf" aria-hidden />
                        <span className="text-sm font-semibold text-ink">{t.addCoApplicant}</span>
                      </span>
                      <span className="relative h-6 w-11 shrink-0">
                        <input
                          id="hasCoApplicant"
                          type="checkbox"
                          role="switch"
                          aria-describedby="coApplicantDesc"
                          checked={hasCoApplicant}
                          onChange={(e) => setHasCoApplicant(e.target.checked)}
                          className="peer sr-only"
                        />
                        <span
                          aria-hidden
                          className="absolute inset-0 rounded-full bg-line transition peer-checked:bg-leaf peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-leaf"
                        />
                        <span
                          aria-hidden
                          className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5"
                        />
                      </span>
                    </label>
                    <p id="coApplicantDesc" className="mb-3 text-xs text-ink-muted">{t.coApplicantDesc}</p>

                    {hasCoApplicant && (
                      <div className="space-y-4 rounded-xl border border-line bg-mist p-4">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div className="min-w-0">
                            <label htmlFor="coApplicantName" className={labelClass}>{t.coApplicantName}</label>
                            <input
                              id="coApplicantName"
                              type="text"
                              required={hasCoApplicant}
                              value={coApplicant.fullName}
                              onChange={(e) => setCoApplicant({ ...coApplicant, fullName: e.target.value })}
                              placeholder="e.g. Priya Sharma"
                              className={inputClass}
                            />
                          </div>
                          <div className="min-w-0">
                            <label htmlFor="coApplicantDob" className={labelClass}>{t.coApplicantDob}</label>
                            <input
                              id="coApplicantDob"
                              type="date"
                              required={hasCoApplicant}
                              value={coApplicant.dateOfBirth}
                              onChange={(e) => setCoApplicant({ ...coApplicant, dateOfBirth: e.target.value })}
                              className={inputClass}
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div className="min-w-0">
                            <label htmlFor="coApplicantIncome" className={labelClass}>{t.coApplicantIncome}</label>
                            <input
                              id="coApplicantIncome"
                              type="number"
                              inputMode="numeric"
                              required={hasCoApplicant}
                              min="0"
                              value={coApplicant.annualIncome || ""}
                              onChange={(e) => setCoApplicant({ ...coApplicant, annualIncome: parseInt(e.target.value, 10) || 0 })}
                              placeholder="600000"
                              className={`${inputClass} tabular`}
                            />
                          </div>
                          <div className="min-w-0">
                            <label htmlFor="coApplicantRelationship" className={labelClass}>{t.relationship}</label>
                            <select
                              id="coApplicantRelationship"
                              value={coApplicant.relationship}
                              onChange={(e) => setCoApplicant({ ...coApplicant, relationship: e.target.value })}
                              className={inputClass}
                            >
                              <option value="Spouse">{t.spouse}</option>
                              <option value="Domestic Partner">{t.partner}</option>
                              <option value="Other">{t.other}</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* RBI CIBIL Soft-Pull Consent Checkbox - Unchecked by Default */}
                  <div className="border-t border-line pt-4">
                    <label htmlFor="softPullConsent" className={checkboxLabelClass}>
                      <input
                        id="softPullConsent"
                        type="checkbox"
                        required
                        checked={applicant.softPullConsent}
                        onChange={(e) => setApplicant({ ...applicant, softPullConsent: e.target.checked })}
                        className={checkboxClass}
                      />
                      <span>
                        <strong className="text-ink">Credit check consent.</strong> I allow GreenQuote and its partner
                        lenders (State Bank of India, Tata Capital, Canara Bank / IREDA) to check my credit profile with
                        a soft bureau enquiry, as permitted under RBI digital lending guidelines. This does{" "}
                        <strong className="text-ink">not</strong> affect my CIBIL score.
                      </span>
                    </label>
                  </div>

                  <div className={stickyBarClass}>
                    <div className="space-y-2 py-3 sm:py-0">
                      {prequalError && <InlineError message={prequalError} />}
                      {!applicant.softPullConsent && !prequalError && (
                        <p className="text-center text-xs text-ink-muted sm:text-right">
                          Tick the consent box to continue.
                        </p>
                      )}
                      <div className="flex flex-col-reverse items-stretch justify-between gap-2 sm:flex-row sm:items-center sm:gap-3">
                        <button type="button" onClick={() => setCurrentStep("quote_view")} className={secondaryButtonClass}>
                          <ArrowLeft className="h-4 w-4" aria-hidden />
                          {t.backToQuote}
                        </button>
                        <button
                          type="submit"
                          disabled={!applicant.softPullConsent || prequalSubmitting}
                          className={`${primaryButtonClass} w-full sm:w-auto`}
                        >
                          {prequalSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                          <span>{prequalSubmitting ? "Checking your rate…" : t.submitPrequal}</span>
                          {!prequalSubmitting && <ArrowRight className="h-4 w-4" aria-hidden />}
                        </button>
                      </div>
                    </div>
                  </div>
                </form>
              </div>
            )}

            {/* STEP 3: MULTI-LENDER OFFERS */}
            {currentStep === "offers" && (
              <div className={cardClass}>
                <div className="flex flex-col items-start justify-between gap-3 border-b border-line pb-5 sm:flex-row sm:items-center sm:gap-4">
                  <div className="min-w-0">
                    <h1 className={headingClass}>Your pre-qualified loan offers</h1>
                    <p className="mt-1 text-sm text-ink-soft">
                      {activeOffers.length} {usingEstimatedOffers ? "estimates" : "offers"}, sorted by lowest total cost.
                    </p>
                  </div>
                  <div className="shrink-0 rounded-lg border border-line bg-mist px-3 py-1.5 text-sm text-ink-soft">
                    Amount financed:{" "}
                    <strong className="tabular text-ink">{formatCurrency(offersAmountFinancedMinor, "INR")}</strong>
                  </div>
                </div>

                {usingEstimatedOffers && (
                  <div className="mt-5 flex flex-col gap-3 rounded-xl border border-line bg-mist p-3 text-sm text-ink-soft sm:flex-row sm:items-center sm:justify-between">
                    <span className="flex min-w-0 items-start gap-2">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-leaf" aria-hidden />
                      <span>
                        These are estimates, not lender offers, so they can’t be signed. Check your rate again to get
                        offers from our partner lenders.
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setCurrentStep("prequal_form")}
                      className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg border border-leaf bg-white px-4 font-semibold text-leaf-dark transition hover:bg-leaf-light"
                    >
                      Check your rate again
                    </button>
                  </div>
                )}

                {/* Offer Cards List */}
                <ul className="mt-5 space-y-4">
                  {activeOffers.map((offer, idx) => {
                    const isTopPick = idx === 0;
                    const nameId = `offer-name-${idx}`;
                    return (
                      <li
                        key={offer.id}
                        className={`rounded-2xl border-2 p-4 transition sm:p-5 ${
                          isTopPick ? "border-leaf bg-leaf-light/30 shadow-sm" : "border-line bg-white"
                        }`}
                      >
                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h2 id={nameId} className="min-w-0 break-words text-base font-semibold text-ink">
                                {offer.lenderName}
                              </h2>
                              {isTopPick && (
                                <span className="rounded-full bg-leaf-light px-2 py-0.5 text-[11px] font-semibold text-leaf-dark">
                                  Lowest total cost
                                </span>
                              )}
                              {offer.isEstimate && (
                                <span className="rounded-full bg-mist px-2 py-0.5 text-[11px] font-semibold text-ink-muted">
                                  Estimate
                                </span>
                              )}
                            </div>
                            <div className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                              <span className="tabular text-2xl font-extrabold text-ink">
                                {formatCurrency(offer.monthlyPaymentMinor, "INR", TWO_DECIMALS)}
                                <span className="text-xs font-normal text-ink-muted"> / month</span>
                              </span>
                              <span className="tabular text-sm font-semibold text-ink-soft">
                                {offer.aprPct}% p.a. · {offer.termMonths} months
                              </span>
                            </div>

                            {/* Contractor-Paid Buy-Down Line */}
                            {offer.contractorBuyDownMinor > 0 && (
                              <div className="mt-2 inline-flex items-start gap-1.5 rounded-md bg-leaf-light px-2.5 py-1 text-xs font-semibold text-leaf-dark">
                                <BadgePercent className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
                                <span>
                                  Your installer pays{" "}
                                  <span className="tabular">{formatCurrency(offer.contractorBuyDownMinor, "INR")}</span> upfront
                                  to lower your interest rate
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="flex w-full shrink-0 flex-col items-stretch border-t border-line pt-4 sm:w-auto sm:items-end sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0 sm:text-right">
                            <div className="flex items-baseline justify-between gap-3 sm:block">
                              <span className="block text-xs font-semibold text-ink-muted">Total repayable</span>
                              <span className="tabular text-sm font-bold text-ink">
                                {formatCurrency(offer.totalCostOfCreditMinor, "INR")}
                              </span>
                            </div>
                            {!offer.isEstimate && (
                              <button
                                type="button"
                                aria-describedby={nameId}
                                onClick={() => {
                                  setSelectedOffer(offer);
                                  setEsignError(null);
                                  setCurrentStep("esign");
                                }}
                                className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-ink px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-ink-soft sm:w-auto"
                              >
                                Select this offer
                                <ArrowRight className="h-4 w-4" aria-hidden />
                              </button>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-6">
                  <button type="button" onClick={() => setCurrentStep("prequal_form")} className={secondaryButtonClass}>
                    <ArrowLeft className="h-4 w-4" aria-hidden />
                    Back to your details
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: RBI KEY FACT STATEMENT (KFS) & E-SIGNATURE */}
            {currentStep === "esign" && selectedOffer && (
              <div className={`${cardClass} space-y-6`}>
                <div>
                  <h1 className={headingClass}>Review KFS disclosures & sign agreement</h1>
                  <p className="mt-1 break-words text-sm text-ink-soft">
                    Lender: <strong className="text-ink">{selectedOffer.lenderName}</strong>
                  </p>
                </div>

                {/* RBI KFS Box */}
                <section aria-labelledby="kfs-title" className="rounded-xl border-2 border-ink bg-mist p-3 sm:p-5">
                  <h2 id="kfs-title" className="mb-3 text-sm font-semibold text-ink">
                    Key Fact Statement (KFS) · RBI digital lending guidelines
                  </h2>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-4">
                    {[
                      {
                        label: "Annual rate of interest",
                        value: `${selectedOffer.aprPct}% p.a.`,
                        note: "Reducing balance APR",
                      },
                      {
                        label: "Interest and charges",
                        value: formatCurrency(selectedOffer.totalInterestMinor, "INR", TWO_DECIMALS),
                        note: "Total payable over the term",
                      },
                      {
                        label: "Sanctioned amount",
                        value: formatCurrency(selectedOffer.amountFinancedMinor, "INR", TWO_DECIMALS),
                        note: "Paid directly to your installer",
                      },
                      {
                        label: "Total repayable",
                        value: formatCurrency(selectedOffer.totalCostOfCreditMinor, "INR", TWO_DECIMALS),
                        note: "Over the full loan term",
                      },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="flex items-start justify-between gap-3 rounded-lg border border-line bg-white p-3 sm:block sm:text-center"
                      >
                        <div className="min-w-0">
                          <span className="block text-xs font-semibold text-ink-soft">{item.label}</span>
                          <span className="block text-xs text-ink-muted sm:hidden">{item.note}</span>
                        </div>
                        <span className="tabular shrink-0 text-base font-extrabold text-ink sm:mt-1 sm:block sm:text-xl">
                          {item.value}
                        </span>
                        <span className="mt-0.5 hidden text-xs text-ink-muted sm:block">{item.note}</span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 flex flex-col justify-between gap-1 border-t border-line pt-3 text-sm text-ink-soft sm:flex-row sm:gap-4">
                    <span>
                      Repayment:{" "}
                      <strong className="tabular text-ink">
                        {selectedOffer.termMonths} monthly EMIs of{" "}
                        {formatCurrency(selectedOffer.monthlyPaymentMinor, "INR", TWO_DECIMALS)}
                      </strong>{" "}
                      by eNACH / UPI AutoPay
                    </span>
                    <span>
                      Foreclosure charges: <strong className="text-ink">₹0 (nil, as per RBI Master Direction)</strong>
                    </span>
                  </div>

                  {/* RBI Fair Lending Notice */}
                  <div className="mt-3 rounded-lg border border-line bg-white p-3 text-xs leading-relaxed text-ink-soft">
                    <span className="mb-1 block text-sm font-semibold text-ink">Your rights under RBI guidelines</span>
                    This loan follows the RBI digital lending guidelines. The lender pays your installer directly, and
                    only after each installation milestone is verified. You can cancel without any penalty during the
                    3-day cooling-off period after signing.
                  </div>
                </section>

                {/* KFS acknowledgement and e-sign consent */}
                <div className="space-y-3">
                  <label htmlFor="kfsAcknowledged" className={checkboxLabelClass}>
                    <input
                      id="kfsAcknowledged"
                      type="checkbox"
                      required
                      checked={tilaAcknowledged}
                      onChange={(e) => setTilaAcknowledged(e.target.checked)}
                      className={checkboxClass}
                    />
                    <span>I have read and received the Key Fact Statement (KFS) and the loan terms shown above.</span>
                  </label>

                  <label htmlFor="esignConsent" className={checkboxLabelClass}>
                    <input
                      id="esignConsent"
                      type="checkbox"
                      required
                      checked={esignConsent}
                      onChange={(e) => setEsignConsent(e.target.checked)}
                      className={checkboxClass}
                    />
                    <span>
                      I agree to sign this agreement electronically under Section 10A of the Information Technology
                      Act, 2000, and to set up an eNACH / UPI AutoPay mandate for my EMIs.
                    </span>
                  </label>
                </div>

                {/* Signature (active only after both boxes are ticked) */}
                <div
                  className={`rounded-xl border p-4 sm:p-5 ${
                    tilaAcknowledged && esignConsent ? "border-line bg-white" : "border-line bg-mist"
                  }`}
                >
                  <label htmlFor="signatureName" className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
                    <PenTool className="h-4 w-4 shrink-0 text-leaf" aria-hidden />
                    <span>Type your full legal name to sign</span>
                  </label>
                  <input
                    id="signatureName"
                    type="text"
                    autoComplete="name"
                    disabled={!tilaAcknowledged || !esignConsent}
                    placeholder="e.g. Rajesh Kumar Sharma"
                    value={signatureName}
                    onChange={(e) => setSignatureName(e.target.value)}
                    className="block min-h-12 w-full min-w-0 border-b-2 border-ink-muted/60 bg-transparent px-1 py-2 font-serif text-lg italic text-ink focus:border-leaf focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                  />
                  <p className="mt-2 break-words text-xs text-ink-muted">
                    {tilaAcknowledged && esignConsent
                      ? `Signer: ${applicant.fullName || "Primary applicant"} · Date: ${new Date().toLocaleDateString("en-IN")} · Your consent and signature are recorded with a timestamp.`
                      : "Tick both boxes above to sign."}
                  </p>
                </div>

                {/* Complete E-Sign Action */}
                <div className={stickyBarClass}>
                  <div className="space-y-2 py-3 sm:py-0">
                    {esignError && <InlineError message={esignError} />}
                    <div className="flex flex-col-reverse items-stretch justify-between gap-2 sm:flex-row sm:items-center sm:gap-3">
                      <button type="button" onClick={() => setCurrentStep("offers")} className={secondaryButtonClass}>
                        <ArrowLeft className="h-4 w-4" aria-hidden />
                        Back to offers
                      </button>
                      <button
                        type="button"
                        disabled={!tilaAcknowledged || !esignConsent || !signatureName.trim() || esignSubmitting}
                        onClick={handleExecuteEsign}
                        className={`${primaryButtonClass} w-full sm:w-auto`}
                      >
                        {esignSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                        {esignSubmitting ? "Signing your agreement…" : "Sign loan agreement"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 5: COMPLETED & POST-INSTALL CONFIRMATION */}
            {currentStep === "completed" && (
              <div className={`${cardClass} space-y-6 text-center`}>
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-leaf-light text-leaf">
                  <Check className="h-8 w-8 stroke-[3]" aria-hidden />
                </div>

                <div>
                  <h1 className={headingClass}>Pre-qualification confirmed & agreement executed</h1>
                  <p className="mx-auto mt-2 max-w-md text-sm text-ink-soft">
                    Your loan agreement with <strong className="text-ink">{selectedOffer?.lenderName}</strong> is signed
                    and has been sent to the lender. {quoteData.contractor.name} has been told to schedule your
                    installation.
                  </p>
                  {esignSuccessData?.documentId && (
                    <p className="mx-auto mt-2 max-w-md break-all text-xs text-ink-muted">
                      Agreement reference: <span className="font-mono">{esignSuccessData.documentId}</span>
                    </p>
                  )}
                </div>

                {/* Statutory cooling-off right */}
                <div className="mx-auto max-w-lg space-y-3 rounded-xl border border-line bg-mist p-4 text-left sm:p-6">
                  <div className="flex items-start gap-2 text-sm font-semibold text-ink">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-leaf" aria-hidden />
                    <span>Mandatory 3-day cooling-off period (RBI digital lending norms)</span>
                  </div>
                  <p className="text-sm leading-relaxed text-ink-soft">
                    Under RBI digital lending guidelines, you can cancel this loan within 3 days without any penalty or
                    foreclosure charge.
                  </p>

                  {rescissionExercised ? (
                    <div role="status" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900">
                      <p className="font-semibold">Loan cancellation requested</p>
                      <p className="mt-0.5 text-red-800">
                        Your loan is cancelled under your cooling-off right. No EMI will be debited and the eNACH
                        mandate is revoked.
                      </p>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setRescissionExercised(true)}
                      className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-red-200 bg-white px-3 text-sm font-semibold text-red-700 transition hover:bg-red-50"
                    >
                      Cancel this loan (cooling-off right)
                    </button>
                  )}
                </div>

                {/* Homeowner completion sign-off */}
                {!rescissionExercised && (
                  <div className="mx-auto max-w-lg rounded-xl border border-line bg-white p-4 text-left sm:p-6">
                    <h2 className="mb-2 flex items-start gap-2 text-sm font-semibold text-ink">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-leaf" aria-hidden />
                      <span>Installation and net-metering sign-off</span>
                    </h2>
                    <p className="mb-4 text-sm leading-relaxed text-ink-soft">
                      The lender <strong className="text-ink">won’t pay your installer</strong> until you confirm that
                      the solar installation and the DISCOM net-meter connection are complete and working.
                    </p>

                    {jobCompletionConfirmed ? (
                      <div role="status" className="flex items-start gap-2 rounded-lg bg-leaf-light p-3 text-sm font-semibold text-leaf-dark">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-leaf" aria-hidden />
                        <span>
                          Thanks for confirming. The final payment goes to your installer by RTGS after the cooling-off
                          period.
                        </span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setJobCompletionConfirmed(true)}
                        className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-leaf px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-leaf-dark"
                      >
                        Confirm installation is complete
                      </button>
                    )}
                  </div>
                )}

                <div>
                  <button type="button" onClick={() => setCurrentStep("quote_view")} className={secondaryButtonClass}>
                    <ArrowLeft className="h-4 w-4" aria-hidden />
                    Back to your quote
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {isVerified && !requiresVerification && quoteId && (
          <div className="mt-8">
            <QuoteChatPanel quoteId={quoteId} />
          </div>
        )}
      </main>
    </div>
  );
}
