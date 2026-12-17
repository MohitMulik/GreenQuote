"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Download, Share, Smartphone, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

function isIosDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function isStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function InstallAppButton({ variant = "hero" }: { variant?: "header" | "hero" }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    setInstalled(isStandaloneMode());
    setIsIos(isIosDevice());

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
      setShowGuide(false);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  async function handleInstallClick() {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setInstalled(true);
      }
      setDeferredPrompt(null);
      return;
    }
    setShowGuide(true);
  }

  if (installed) {
    if (variant === "header") return null;
    return (
      <span className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 text-sm font-semibold text-emerald-800">
        <CheckCircle2 className="h-4 w-4" aria-hidden />
        App installed
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void handleInstallClick()}
        className={
          variant === "header"
            ? "inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-white px-3 text-sm font-semibold text-ink hover:bg-mist"
            : "inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-leaf/30 bg-leaf-light px-6 text-base font-semibold text-leaf-dark hover:bg-leaf-light/80"
        }
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden />
        <span>Install app</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-app-title"
            className="w-full rounded-t-2xl border border-line bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-xl sm:max-w-md sm:rounded-2xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-leaf-light text-leaf-dark">
                  <Smartphone className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <h2 id="install-app-title" className="font-display text-lg font-semibold text-ink">
                    Install GreenQuote App
                  </h2>
                  <p className="text-xs text-ink-muted">Add GreenQuote to your home screen for instant access</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close"
                className="-mr-2 -mt-2 inline-flex h-10 w-10 items-center justify-center rounded-xl text-ink-muted hover:bg-mist hover:text-ink"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>

            <div className="mt-4 space-y-3 rounded-xl border border-line bg-mist p-4 text-sm text-ink-soft">
              {isIos ? (
                <>
                  <p className="font-semibold text-ink">On iPhone or iPad (Safari):</p>
                  <ol className="list-decimal space-y-1.5 pl-4">
                    <li>
                      Tap the <Share className="inline h-4 w-4 text-ink" aria-hidden /> <strong>Share</strong> button in
                      Safari&apos;s toolbar.
                    </li>
                    <li>
                      Scroll down and tap <strong>Add to Home Screen</strong>.
                    </li>
                    <li>
                      Tap <strong>Add</strong> in the top-right corner.
                    </li>
                  </ol>
                </>
              ) : (
                <>
                  <p className="font-semibold text-ink">Install from your browser:</p>
                  <ol className="list-decimal space-y-1.5 pl-4">
                    <li>
                      In Chrome, Edge, or Android, open your browser menu (<strong>⋮</strong> or address bar install icon).
                    </li>
                    <li>
                      Select <strong>Install GreenQuote</strong> or <strong>Add to Home screen</strong>.
                    </li>
                  </ol>
                </>
              )}
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-leaf px-5 text-sm font-semibold text-white hover:bg-leaf-dark"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
