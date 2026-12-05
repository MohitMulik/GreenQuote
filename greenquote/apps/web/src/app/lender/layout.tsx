import type { Metadata } from "next";
import { PortalShell } from "@/components/portal-shell";

export const metadata: Metadata = { title: "Lender portal" };

export default function LenderLayout({ children }: { children: React.ReactNode }) {
  return <PortalShell portal="lender">{children}</PortalShell>;
}
