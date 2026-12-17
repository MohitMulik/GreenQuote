import Link from "next/link";
import { ArrowRight, Building2, Home as HomeIcon, Landmark, ShieldCheck } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { InstallAppButton } from "@/components/install-app-button";

const roles = [
  {
    icon: Building2,
    title: "Installers",
    body: "Build Good / Better / Best quotes in rupees from ALMM-listed equipment, send them by link, and track every deal to payout.",
    href: "/contractor/pipeline",
    cta: "Open the installer pipeline",
  },
  {
    icon: HomeIcon,
    title: "Homeowners",
    body: "Open the quote on your phone, verify with an OTP, check your rate without affecting your CIBIL score, and e-sign.",
    href: "/quote/demo-token",
    cta: "See a homeowner quote",
  },
  {
    icon: Landmark,
    title: "Banks and NBFCs",
    body: "Set rate sheets and credit limits, then release funds only after the installation is confirmed and the cooling-off period ends.",
    href: "/lender/dashboard",
    cta: "Open the lender portal",
  },
  {
    icon: ShieldCheck,
    title: "Operations",
    body: "Verify installer GSTIN and MNRE empanelment, review flagged installations, and approve rate changes with a second officer.",
    href: "/admin/review-queue",
    cta: "Open the review queue",
  },
];

const steps = [
  { title: "Installer sends the quote", body: "Three system options, subsidy already deducted, an example EMI on each." },
  { title: "Homeowner verifies by OTP", body: "The quote link shows personal details only after the phone number is confirmed." },
  { title: "Soft credit check, real offers", body: "Partner lenders return rates without a hard enquiry. Offers are sorted by total cost." },
  { title: "E-sign the Key Fact Statement", body: "Rate, fees and total repayment are shown before the homeowner signs." },
  { title: "Lender pays after installation", body: "Funds release once the homeowner confirms the install and the 3-day cooling-off ends." },
];

function QuoteSlip() {
  return (
    <figure
      aria-label="Example quote: a 3 kW rooftop system costing ₹2,20,000 becomes an EMI of ₹2,416 a month after the PM Surya Ghar subsidy and down payment"
      className="relative mx-auto w-full max-w-md rounded-[28px] border border-line bg-white p-6 shadow-[0_24px_60px_-28px_rgba(16,35,28,0.35)] sm:p-8"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-ink-muted">Quote for Rajesh Sharma, Noida</p>
          <p className="mt-0.5 font-display text-lg font-semibold leading-snug text-ink">3 kW bifacial rooftop system</p>
        </div>
        <span className="shrink-0 rounded-full bg-leaf-light px-2.5 py-1 text-xs font-semibold text-leaf-dark">Better</span>
      </div>

      <dl className="tabular mt-6 space-y-3 text-[15px]">
        <div className="slip-line flex items-baseline justify-between gap-4" style={{ animationDelay: "80ms" }}>
          <dt className="text-ink-soft">System price</dt>
          <dd className="font-semibold text-ink">₹2,20,000</dd>
        </div>
        <div
          className="slip-line -mx-3 flex items-baseline justify-between gap-4 rounded-xl bg-sun-light px-3 py-2"
          style={{ animationDelay: "260ms" }}
        >
          <dt className="font-medium text-sun-dark">PM Surya Ghar subsidy</dt>
          <dd className="font-semibold text-sun-dark">−₹78,000</dd>
        </div>
        <div className="slip-line flex items-baseline justify-between gap-4" style={{ animationDelay: "440ms" }}>
          <dt className="text-ink-soft">Down payment</dt>
          <dd className="font-semibold text-ink">−₹20,000</dd>
        </div>
        <div
          className="slip-line flex items-baseline justify-between gap-4 border-t border-dashed border-line pt-3"
          style={{ animationDelay: "620ms" }}
        >
          <dt className="text-ink-soft">Financed</dt>
          <dd className="font-semibold text-ink">₹1,22,000</dd>
        </div>
      </dl>

      <div className="slip-line mt-6 rounded-2xl bg-ink px-5 py-4 text-white" style={{ animationDelay: "820ms" }}>
        <p className="tabular font-display text-4xl font-semibold tracking-tight sm:text-5xl">
          ₹2,416<span className="ml-1 font-sans text-lg font-medium text-white/70">/month</span>
        </p>
        <p className="mt-1 text-sm text-white/75">60 months at 7.0% with SBI Surya Ghar Solar Loan</p>
      </div>
      <figcaption className="mt-4 text-xs leading-relaxed text-ink-muted">
        Example from the demo quote. Your rate depends on the lender&apos;s credit check.
      </figcaption>
    </figure>
  );
}

export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col bg-mist">
      <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:h-16 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5" aria-label="GreenQuote home">
            <BrandMark />
            <span className="font-display text-lg font-semibold tracking-tight text-ink">GreenQuote</span>
          </Link>
          <nav aria-label="Main" className="flex items-center gap-1 sm:gap-2">
            <a href="#how-it-works" className="hidden h-10 items-center rounded-xl px-3 text-sm font-semibold text-ink-soft hover:bg-mist sm:inline-flex">
              How it works
            </a>
            <Link href="/lender/dashboard" className="hidden h-10 items-center rounded-xl px-3 text-sm font-semibold text-ink-soft hover:bg-mist md:inline-flex">
              For lenders
            </Link>
            <span className="hidden sm:inline-flex">
              <InstallAppButton variant="header" />
            </span>
            <Link
              href="/contractor/login"
              className="inline-flex h-10 items-center rounded-xl bg-ink px-4 text-sm font-semibold text-white hover:bg-ink-soft"
            >
              Sign in
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-10 sm:px-6 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pb-24 lg:pt-20">
          <div className="max-w-xl">
            <h1 className="font-display text-[2.6rem] font-semibold leading-[1.02] tracking-tight text-ink [font-stretch:87.5%] sm:text-6xl lg:text-[4.25rem]">
              Rooftop solar quotes with the EMI already worked out.
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-ink-soft">
              Installers send Good / Better / Best quotes in rupees with the PM Surya Ghar subsidy deducted upfront.
              Homeowners verify by OTP, compare bank offers with a soft credit check, and e-sign from their phone.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link
                href="/quote/demo-token"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-leaf px-6 text-base font-semibold text-white hover:bg-leaf-dark"
              >
                See the homeowner quote
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
              <Link
                href="/contractor/quote/new"
                className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-line bg-white px-6 text-base font-semibold text-ink hover:border-ink-muted"
              >
                Build a quote
              </Link>
              <InstallAppButton variant="hero" />
            </div>
            <p className="mt-5 text-sm text-ink-muted">
              No dealer fee: the cash price and the financed price are always the same.
            </p>
          </div>

          <QuoteSlip />
        </section>

        <section id="how-it-works" className="border-y border-line bg-white">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
            <h2 className="max-w-2xl font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              How a loan moves from quote to payout
            </h2>
            <ol className="mt-10 grid gap-0 md:grid-cols-5 md:gap-6">
              {steps.map((step, index) => (
                <li key={step.title} className="relative flex gap-4 pb-8 md:block md:pb-0">
                  {index < steps.length - 1 && (
                    <span aria-hidden className="absolute left-[17px] top-10 h-[calc(100%-2.75rem)] w-px bg-line md:left-11 md:-right-5 md:top-[17px] md:h-px md:w-auto" />
                  )}
                  <span className="tabular relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-white font-display text-base font-semibold text-leaf">
                    {index + 1}
                  </span>
                  <div className="md:mt-4">
                    <h3 className="font-semibold text-ink">{step.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-ink-soft">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
          <h2 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">One quote, four people</h2>
          <div className="mt-10 grid border-t border-line sm:grid-cols-2">
            {roles.map((role) => (
              <article key={role.title} className="border-b border-line py-7 sm:odd:pr-10 sm:even:border-l sm:even:pl-10">
                <role.icon className="h-6 w-6 text-leaf" aria-hidden />
                <h3 className="mt-3 font-display text-xl font-semibold text-ink">{role.title}</h3>
                <p className="mt-2 max-w-md leading-relaxed text-ink-soft">{role.body}</p>
                <Link
                  href={role.href}
                  className="mt-4 inline-flex min-h-10 items-center gap-1.5 font-semibold text-leaf hover:text-leaf-dark"
                >
                  {role.cta}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>GreenQuote demo. Lender offers, credit checks and e-signatures are simulated.</p>
          <p>© {new Date().getFullYear()} GreenQuote</p>
        </div>
      </footer>
    </div>
  );
}
