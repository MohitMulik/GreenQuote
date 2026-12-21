"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Next.js App Router boundary caught error:", error);
  }, [error]);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-mist px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-line bg-white p-8 text-center shadow-sm">
        <BrandMark className="mx-auto mb-5 h-10 w-10" />
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-amber-200 bg-amber-50 text-amber-600">
          <AlertTriangle className="h-6 w-6" aria-hidden />
        </div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">Something went wrong</h1>
        <p className="mt-2 text-sm text-ink-soft">
          We encountered an unexpected interface error. Your session data is preserved.
        </p>

        {error.message && (
          <div className="mt-5 overflow-x-auto rounded-xl border border-line bg-mist p-3 text-left font-mono text-xs text-ink-muted">
            {error.message}
          </div>
        )}

        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-leaf px-5 text-sm font-semibold text-white transition-colors hover:bg-leaf-dark sm:w-auto"
          >
            <RotateCcw className="h-4 w-4" aria-hidden />
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-line bg-white px-5 text-sm font-semibold text-ink transition-colors hover:bg-mist sm:w-auto"
          >
            <Home className="h-4 w-4" aria-hidden />
            Home
          </Link>
        </div>
      </div>
    </main>
  );
}
