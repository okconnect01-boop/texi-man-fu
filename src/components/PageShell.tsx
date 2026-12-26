import type { ReactNode } from "react";
import AppHeader from "@/components/AppHeader";
import type { CurrentUser } from "@/lib/auth";

export default function PageShell({ user, children }: { user: CurrentUser; children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <AppHeader user={user} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
