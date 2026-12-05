import type { Metadata } from "next";
import { PortalShell } from "@/components/portal-shell";

export const metadata: Metadata = { title: "Operations" };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <PortalShell portal="operations">{children}</PortalShell>;
}
