import type { ReactNode } from "react";
import PageShell from "@/components/PageShell";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function VehiclesLayout({ children }: { children: ReactNode }) {
  const user = await requireRole(["driver", "admin"]);
  return <PageShell user={user}>{children}</PageShell>;
}
