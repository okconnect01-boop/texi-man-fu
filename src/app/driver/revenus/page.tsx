import { count, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { payments, ratings, rides } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { formatFcfa, PAYMENT_LABELS } from "@/lib/geo";

export const dynamic = "force-dynamic";

export default async function DriverEarningsPage() {
  const user = await requireRole(["driver"]);

  const [totals] = await db
    .select({
      gross: sql<number>`coalesce(sum(${payments.amountFcfa}),0)::int`,
      commission: sql<number>`coalesce(sum(${payments.commissionFcfa}),0)::int`,
      earnings: sql<number>`coalesce(sum(${payments.driverEarningFcfa}),0)::int`,
      rides: count(),
    })
    .from(payments)
    .where(eq(payments.driverId, user.id));

  const history = await db
    .select({
      payment: payments,
      pickupName: rides.pickupName,
      dropoffName: rides.dropoffName,
    })
    .from(payments)
    .innerJoin(rides, eq(rides.id, payments.rideId))
    .where(eq(payments.driverId, user.id))
    .orderBy(desc(payments.createdAt))
    .limit(50);

  const received = await db
    .select({ stars: ratings.stars, comment: ratings.comment, createdAt: ratings.createdAt })
    .from(ratings)
    .where(eq(ratings.toUserId, user.id))
    .orderBy(desc(ratings.createdAt))
    .limit(10);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-950">Mes revenus</h1>
        <p className="mt-1 text-sm text-slate-600">Gains après commission Texi-Man.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Gains nets" value={formatFcfa(totals.earnings)} strong />
        <Stat label="Commission" value={formatFcfa(totals.commission)} />
        <Stat label="Volume encaissé" value={formatFcfa(totals.gross)} />
        <Stat label="Courses payées" value={String(totals.rides)} />
      </div>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-slate-900">Historique des paiements</h2>
        {history.length === 0 ? (
          <div className="rounded-3xl bg-white p-8 text-center text-sm text-slate-600 shadow-sm">
            Aucun paiement pour le moment.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-3xl bg-white shadow-sm">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Trajet</th>
                  <th className="px-4 py-3">Mode</th>
                  <th className="px-4 py-3">Montant</th>
                  <th className="px-4 py-3">Commission</th>
                  <th className="px-4 py-3">Vous percevez</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((h) => (
                  <tr key={h.payment.id}>
                    <td className="px-4 py-3 whitespace-nowrap">{h.payment.createdAt.toLocaleString("fr-FR")}</td>
                    <td className="px-4 py-3">
                      {h.pickupName} → {h.dropoffName}
                    </td>
                    <td className="px-4 py-3">{PAYMENT_LABELS[h.payment.method] ?? h.payment.method}</td>
                    <td className="px-4 py-3">{formatFcfa(h.payment.amountFcfa)}</td>
                    <td className="px-4 py-3 text-slate-500">{formatFcfa(h.payment.commissionFcfa)}</td>
                    <td className="px-4 py-3 font-semibold text-teranga-dark">
                      {formatFcfa(h.payment.driverEarningFcfa)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-slate-900">Avis reçus de vos clients</h2>
        {received.length === 0 ? (
          <p className="text-sm text-slate-600">Pas encore d'avis.</p>
        ) : (
          <ul className="space-y-3">
            {received.map((r, i) => (
              <li key={i} className="rounded-2xl bg-white p-4 shadow-sm">
                <p className="font-semibold text-amber-700">{"★".repeat(r.stars)}</p>
                {r.comment && <p className="mt-1 text-sm text-slate-700">« {r.comment} »</p>}
                <p className="mt-1 text-xs text-slate-500">{r.createdAt.toLocaleDateString("fr-FR")}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`rounded-2xl p-4 shadow-sm ${strong ? "bg-teranga text-white" : "bg-white"}`}>
      <p className={`text-xs uppercase tracking-wide ${strong ? "text-white/80" : "text-slate-500"}`}>{label}</p>
      <p className="mt-1 text-xl font-bold">{value}</p>
    </div>
  );
}
