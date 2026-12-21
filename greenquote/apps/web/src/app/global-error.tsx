"use client";

import Link from "next/link";
import { AlertOctagon, RotateCcw } from "lucide-react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-dvh items-center justify-center bg-mist p-4 text-ink antialiased">
        <div className="w-full max-w-md rounded-2xl border border-line bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-red-200 bg-red-50 text-red-600">
            <AlertOctagon className="h-6 w-6" aria-hidden />
          </div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">Application error</h1>
          <p className="mt-2 text-sm text-ink-soft">
            A critical application error occurred. Please refresh or return to the home page.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-leaf px-5 text-sm font-semibold text-white transition-colors hover:bg-leaf-dark sm:w-auto"
            >
              <RotateCcw className="h-4 w-4" aria-hidden />
              Reload application
            </button>
            <Link
              href="/"
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-line bg-white px-5 text-sm font-semibold text-ink transition-colors hover:bg-mist sm:w-auto"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
