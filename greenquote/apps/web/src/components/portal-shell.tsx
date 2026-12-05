"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ComponentType, type ReactNode } from "react";
import { BarChart3, FilePlus2, Landmark, LayoutList, LogOut, ScanText, ShieldCheck } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { BrandMark } from "./brand-mark";

export type Portal = "installer" | "operations" | "lender";

interface NavItem {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  /** Extra path prefixes that should also highlight this item. */
  match?: string[];
}

const PORTALS: Record<Portal, { name: string; nav: NavItem[] }> = {
  installer: {
    name: "Installer",
    nav: [
      { href: "/contractor/pipeline", label: "Pipeline", icon: LayoutList, match: ["/contractor/milestones"] },
      { href: "/contractor/quote/new", label: "New quote", icon: FilePlus2 },
      { href: "/contractor/quote/import", label: "Import", icon: ScanText },
    ],
  },
  operations: {
    name: "Operations",
    nav: [
      { href: "/admin/review-queue", label: "Review queue", icon: ShieldCheck },
      { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
    ],
  },
  lender: {
    name: "Lender",
    nav: [{ href: "/lender/dashboard", label: "Dashboard", icon: Landmark }],
  },
};

function isActive(pathname: string, item: NavItem): boolean {
  return [item.href, ...(item.match ?? [])].some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function SignOutButton({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    try {
      await apiFetch("/v1/auth/logout", { method: "POST", body: "{}" });
    } finally {
      router.push("/contractor/login");
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      onClick={signOut}
      disabled={busy}
      className={
        compact
          ? "inline-flex h-11 w-11 items-center justify-center rounded-xl text-ink-soft hover:bg-mist disabled:opacity-50"
          : "inline-flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-ink-soft hover:bg-mist disabled:opacity-50"
      }
      aria-label="Sign out"
    >
      <LogOut className="h-4 w-4" aria-hidden />
      {!compact && <span>Sign out</span>}
    </button>
  );
}

/**
 * Shared chrome for the signed-in portals.
 * Desktop: one sticky top bar with inline navigation.
 * Phone: a slim top bar plus a thumb-reachable bottom tab bar (advisors use this on-site).
 */
export function PortalShell({ portal, children }: { portal: Portal; children: ReactNode }) {
  const pathname = usePathname() ?? "";
  const { name, nav } = PORTALS[portal];
  const showTabBar = nav.length > 1;

  return (
    <div className="min-h-dvh bg-mist">
      <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4 sm:h-16 sm:px-6 lg:px-8">
          <Link href="/" className="flex min-w-0 items-center gap-2.5" aria-label="GreenQuote home">
            <BrandMark />
            <span className="truncate font-display text-lg font-semibold tracking-tight text-ink">
              GreenQuote <span className="font-sans text-base font-medium text-ink-muted">{name}</span>
            </span>
          </Link>

          <nav aria-label={`${name} navigation`} className="ml-4 hidden items-center gap-1 md:flex">
            {nav.map((item) => {
              const active = isActive(pathname, item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold transition-colors ${
                    active ? "bg-leaf-light text-leaf-dark" : "text-ink-soft hover:bg-mist hover:text-ink"
                  }`}
                >
                  <item.icon className="h-4 w-4" aria-hidden />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center">
            <span className="hidden md:block">
              <SignOutButton />
            </span>
            <span className="md:hidden">
              <SignOutButton compact />
            </span>
          </div>
        </div>
      </header>

      <div className={showTabBar ? "pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0" : ""}>{children}</div>

      {showTabBar && (
        <nav
          aria-label={`${name} navigation`}
          className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-safe backdrop-blur md:hidden"
        >
          <ul className="mx-auto grid max-w-md" style={{ gridTemplateColumns: `repeat(${nav.length}, minmax(0, 1fr))` }}>
            {nav.map((item) => {
              const active = isActive(pathname, item);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold ${
                      active ? "text-leaf" : "text-ink-muted"
                    }`}
                  >
                    <span
                      className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                        active ? "bg-leaf-light" : ""
                      }`}
                    >
                      <item.icon className="h-5 w-5" aria-hidden />
                    </span>
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}

/** Minimal public header (sign-in, partner registration). */
export function PublicHeader({ action }: { action?: ReactNode }) {
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:h-16 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5" aria-label="GreenQuote home">
          <BrandMark />
          <span className="font-display text-lg font-semibold tracking-tight text-ink">GreenQuote</span>
        </Link>
        {action}
      </div>
    </header>
  );
}
