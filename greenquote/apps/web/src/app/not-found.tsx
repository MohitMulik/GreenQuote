import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-mist px-4 text-center">
      <BrandMark className="h-12 w-12" />
      <h1 className="mt-6 font-display text-3xl font-semibold tracking-tight text-ink">This page doesn&apos;t exist</h1>
      <p className="mt-2 max-w-sm text-ink-soft">
        If you followed a quote link, it may have expired. Ask your installer to send a new one.
      </p>
      <div className="mt-8 flex w-full max-w-xs flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center justify-center rounded-xl bg-leaf px-5 font-semibold text-white hover:bg-leaf-dark"
        >
          Go to the home page
        </Link>
        <Link
          href="/contractor/login"
          className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line bg-white px-5 font-semibold text-ink hover:border-ink-muted"
        >
          Sign in
        </Link>
      </div>
    </main>
  );
}
