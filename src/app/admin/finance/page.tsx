import Link from "next/link";
import { count, desc, eq, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { payments, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { formatFcfa, PAYMENT_LABELS } from "@/lib/geo";

export const dynamic = "force-dynamic";

export default async function AdminFinancePage() {
  await requireAdmin();

  const [totals] = await db
    .select({
      gross: sql<number>`coalesce(sum(${payments.amountFcfa}),0)::int`,
      commission: sql<number>`coalesce(sum(${payments.commissionFcfa}),0)::int`,
      drivers: sql<number>`coalesce(sum(${payments.driverEarningFcfa}),0)::int`,
      count: count(),
    })
    .from(payments);

  const byMethod = await db
    .select({
      method: payments.method,
      count: count(),
      total: sql<number>`coalesce(sum(${payments.amountFcfa}),0)::int`,
    })
    .from(payments)
    .groupBy(payments.method);

  const clientUser = alias(users, "client_user");
  const driverUser = alias(users, "driver_user");
  const list = await db
    .select({
      payment: payments,
      clientName: clientUser.name,
      driverName: driverUser.name,
    })
    .from(payments)
    .innerJoin(clientUser, eq(clientUser.id, payments.clientId))
    .leftJoin(driverUser, eq(driverUser.id, payments.driverId))
    .orderBy(desc(payments.createdAt))
    .limit(100);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-950">Finances</h1>
          <p className="mt-1 text-sm text-slate-600">Paiements, commissions et versements chauffeurs.</p>
        </div>
        <a
          href="/api/admin/reports"
          className="rounded-xl bg-teranga px-4 py-2.5 font-semibold text-white hover:bg-teranga-dark"
        >
          Exporter en CSV
        </a>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Volume encaissé" value={formatFcfa(totals.gross)} />
        <Stat label="Commissions Texi-Man" value={formatFcfa(totals.commission)} strong />
        <Stat label="Versé aux chauffeurs" value={formatFcfa(totals.drivers)} />
        <Stat label="Paiements" value={String(totals.count)} />
      </div>

      <section className="grid gap-4 md:grid-cols-3">
        {byMethod.length === 0 && <p className="text-sm text-slate-600">Aucun paiement.</p>}
        {byMethod.map((m) => (
          <div key={m.method} className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="text-sm font-semibold text-slate-900">{PAYMENT_LABELS[m.method] ?? m.method}</p>
            <p className="mt-1 text-xs text-slate-500">{m.count} paiement(s)</p>
            <p className="mt-2 text-lg font-bold">{formatFcfa(m.total)}</p>
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-slate-900">Derniers paiements</h2>
        <div className="overflow-x-auto rounded-3xl bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Course</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Chauffeur</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3">Montant</th>
                <th className="px-4 py-3">Commission</th>
                <th className="px-4 py-3">Gain chauffeur</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((p) => (
                <tr key={p.payment.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 whitespace-nowrap">{p.payment.createdAt.toLocaleString("fr-FR")}</td>
                  <td className="px-4 py-3">
                    <Link href={`/rides/${p.payment.rideId}`} className="text-teranga hover:underline">
                      #{p.payment.rideId}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{p.clientName}</td>
                  <td className="px-4 py-3">{p.driverName ?? "—"}</td>
                  <td className="px-4 py-3">{PAYMENT_LABELS[p.payment.method] ?? p.payment.method}</td>
                  <td className="px-4 py-3 font-semibold">{formatFcfa(p.payment.amountFcfa)}</td>
                  <td className="px-4 py-3">{formatFcfa(p.payment.commissionFcfa)}</td>
                  <td className="px-4 py-3">{formatFcfa(p.payment.driverEarningFcfa)}</td>
                </tr>
              ))}
              {list.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-slate-500">
                    Aucun paiement enregistré.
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

function Stat({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`rounded-2xl p-5 shadow-sm ${strong ? "bg-soleil text-nuit" : "bg-white"}`}>
      <p className="text-xs uppercase tracking-wide opacity-70">{label}</p>
      <p className="mt-1 text-xl font-bold">{value}</p>
    </div>
  );
}
