import Link from "next/link";
import { count, desc, eq, sql } from "drizzle-orm";
import StatusBadge from "@/components/StatusBadge";
import { db } from "@/db";
import { driverProfiles, payments, rides, users } from "@/db/schema";
import { formatFcfa, PAYMENT_LABELS } from "@/lib/geo";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [userStats] = await db
    .select({
      total: count(),
      drivers: sql<number>`count(*) filter (where ${users.role} = 'driver')::int`,
      clients: sql<number>`count(*) filter (where ${users.role} = 'client')::int`,
    })
    .from(users);

  const [pending] = await db
    .select({ n: count() })
    .from(driverProfiles)
    .where(eq(driverProfiles.verificationStatus, "pending"));

  const [rideStats] = await db
    .select({
      total: count(),
      completed: sql<number>`count(*) filter (where ${rides.status} = 'completed')::int`,
      active: sql<number>`count(*) filter (where ${rides.status} in ('searching','accepted','in_progress'))::int`,
    })
    .from(rides);

  const [money] = await db
    .select({
      gross: sql<number>`coalesce(sum(${payments.amountFcfa}),0)::int`,
      commission: sql<number>`coalesce(sum(${payments.commissionFcfa}),0)::int`,
    })
    .from(payments);

  const recent = await db
    .select({
      id: rides.id,
      pickupName: rides.pickupName,
      dropoffName: rides.dropoffName,
      status: rides.status,
      fareFcfa: rides.fareFcfa,
      paymentMethod: rides.paymentMethod,
      createdAt: rides.createdAt,
    })
    .from(rides)
    .orderBy(desc(rides.createdAt))
    .limit(8);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-950">Vue d'ensemble</h1>
        <p className="mt-1 text-sm text-slate-600">Supervision de la plateforme Texi-Man.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Utilisateurs" value={String(userStats.total)} sub={`${userStats.clients} clients · ${userStats.drivers} chauffeurs`} />
        <Stat label="Chauffeurs à valider" value={String(pending.n)} href="/admin/drivers" highlight={pending.n > 0} />
        <Stat label="Courses en cours" value={String(rideStats.active)} sub={`${rideStats.completed} terminées / ${rideStats.total}`} href="/admin/rides" />
        <Stat label="Volume encaissé" value={formatFcfa(money.gross)} sub={`Commission : ${formatFcfa(money.commission)}`} href="/admin/finance" />
      </div>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-slate-900">Dernières courses</h2>
        <div className="overflow-x-auto rounded-3xl bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Trajet</th>
                <th className="px-4 py-3">Paiement</th>
                <th className="px-4 py-3">Tarif</th>
                <th className="px-4 py-3">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recent.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link href={`/rides/${r.id}`} className="font-medium text-teranga hover:underline">
                      {r.id}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    {r.pickupName} → {r.dropoffName}
                  </td>
                  <td className="px-4 py-3">{PAYMENT_LABELS[r.paymentMethod] ?? r.paymentMethod}</td>
                  <td className="px-4 py-3 font-semibold">{formatFcfa(r.fareFcfa)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={r.status} />
                  </td>
                </tr>
              ))}
              {recent.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                    Aucune course pour le moment.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Stat({
  label,
  value,
  sub,
  href,
  highlight,
}: {
  label: string;
  value: string;
  sub?: string;
  href?: string;
  highlight?: boolean;
}) {
  const body = (
    <div className={`h-full rounded-2xl p-5 shadow-sm ${highlight ? "bg-soleil text-nuit" : "bg-white"}`}>
      <p className="text-xs uppercase tracking-wide opacity-70">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
      {sub && <p className="mt-1 text-xs opacity-70">{sub}</p>}
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}
