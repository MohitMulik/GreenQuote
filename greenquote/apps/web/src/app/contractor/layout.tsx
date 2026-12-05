"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PortalShell, PublicHeader } from "@/components/portal-shell";

/**
 * - /contractor/login, /contractor/onboarding: public pages → minimal header.
 * - /contractor/quote/new: the quote builder is a full-screen tool with its own header
 *   (and a customer-facing presentation mode), so it renders without portal chrome.
 * - everything else: signed-in installer portal shell.
 */
export default function ContractorLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "";

  if (pathname.startsWith("/contractor/quote/new")) {
    return <>{children}</>;
  }

  if (pathname.startsWith("/contractor/login") || pathname.startsWith("/contractor/onboarding")) {
    const onLogin = pathname.startsWith("/contractor/login");
    return (
      <div className="min-h-dvh bg-mist">
        <PublicHeader
          action={
            <Link
              href={onLogin ? "/contractor/onboarding" : "/contractor/login"}
              className="inline-flex h-10 items-center rounded-xl px-3 text-sm font-semibold text-leaf hover:bg-leaf-light"
            >
              {onLogin ? "Register as installer" : "Sign in"}
            </Link>
          }
        />
        {children}
      </div>
    );
  }

  return <PortalShell portal="installer">{children}</PortalShell>;
}
