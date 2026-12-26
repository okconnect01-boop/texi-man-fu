import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import PageShell from "@/components/PageShell";
import StatusBadge from "@/components/StatusBadge";
import { db } from "@/db";
import { rides } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { formatFcfa, PAYMENT_LABELS } from "@/lib/geo";

export const dynamic = "force-dynamic";

export default async function MyRidesPage() {
  const user = await requireRole(["client"]);
  const list = await db
    .select()
    .from(rides)
    .where(eq(rides.clientId, user.id))
    .orderBy(desc(rides.createdAt))
    .limit(100);

  return (
    <PageShell user={user}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-950">Mes courses</h1>
            <p className="mt-1 text-sm text-slate-600">Historique de vos trajets avec Texi-Man.</p>
          </div>
          <Link href="/ride" className="rounded-xl bg-teranga px-4 py-2.5 font-semibold text-white hover:bg-teranga-dark">
            + Réserver un taxi
          </Link>
        </div>

        {list.length === 0 ? (
          <div className="rounded-3xl bg-white p-10 text-center shadow-sm">
            <p className="text-lg font-semibold text-slate-800">Aucune course pour le moment</p>
            <p className="mt-1 text-sm text-slate-600">Votre première course apparaîtra ici.</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-3xl bg-white shadow-sm">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Trajet</th>
                  <th className="px-4 py-3">Paiement</th>
                  <th className="px-4 py-3">Tarif</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3 text-right">Détail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 whitespace-nowrap">{r.createdAt.toLocaleString("fr-FR")}</td>
                    <td className="px-4 py-3">
                      {r.pickupName} → {r.dropoffName}
                    </td>
                    <td className="px-4 py-3">{PAYMENT_LABELS[r.paymentMethod] ?? r.paymentMethod}</td>
                    <td className="px-4 py-3 font-semibold">{formatFcfa(r.fareFcfa)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link href={`/rides/${r.id}`} className="font-medium text-teranga hover:underline">
                        Voir
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PageShell>
  );
}
