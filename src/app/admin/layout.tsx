import type { ReactNode } from "react";
import PageShell from "@/components/PageShell";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await requireAdmin();
  return <PageShell user={user}>{children}</PageShell>;
}
