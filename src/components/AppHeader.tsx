import Link from "next/link";
import SignOutButton from "@/components/SignOutButton";
import { homeFor, type CurrentUser } from "@/lib/auth";

const NAV: Record<CurrentUser["role"], { href: string; label: string }[]> = {
  client: [
    { href: "/ride", label: "Réserver" },
    { href: "/rides", label: "Mes courses" },
  ],
  driver: [
    { href: "/driver", label: "Tableau de bord" },
    { href: "/driver/revenus", label: "Revenus" },
    { href: "/driver/profile", label: "Mon profil" },
    { href: "/vehicles", label: "Mes véhicules" },
  ],
  admin: [
    { href: "/admin", label: "Vue d'ensemble" },
    { href: "/admin/users", label: "Utilisateurs" },
    { href: "/admin/drivers", label: "Chauffeurs" },
    { href: "/admin/rides", label: "Courses" },
    { href: "/admin/finance", label: "Finances" },
    { href: "/admin/pricing", label: "Tarifs" },
    { href: "/admin/logs", label: "Journal" },
  ],
};

const ROLE_LABEL: Record<CurrentUser["role"], string> = {
  client: "Client",
  driver: "Chauffeur",
  admin: "Admin",
};

export default function AppHeader({ user }: { user: CurrentUser }) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href={homeFor(user.role)} className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-soleil text-lg font-black text-nuit">
            TM
          </span>
          <span>
            <span className="block text-lg font-bold leading-none text-nuit">Texi-Man</span>
            <span className="block text-xs font-medium text-teranga">VTC · Dakar, Sénégal</span>
          </span>
        </Link>
        <nav className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          {NAV[user.role].map((item) => (
            <Link key={item.href} href={item.href} className="font-medium text-slate-700 hover:text-teranga">
              {item.label}
            </Link>
          ))}
          <span className="hidden text-slate-500 lg:inline">
            {user.name} · {ROLE_LABEL[user.role]}
          </span>
          <SignOutButton />
        </nav>
      </div>
    </header>
  );
}
