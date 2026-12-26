import type { ReactNode } from "react";
import PageShell from "@/components/PageShell";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function DriverLayout({ children }: { children: ReactNode }) {
  const user = await requireRole(["driver"]);
  return <PageShell user={user}>{children}</PageShell>;
}
