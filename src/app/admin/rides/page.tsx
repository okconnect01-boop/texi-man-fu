import { desc } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { eq } from "drizzle-orm";
import { adminCancelRideAction } from "@/app/actions/admin";
import ConfirmButton from "@/components/ConfirmButton";
import StatusBadge from "@/components/StatusBadge";
import { db } from "@/db";
import { rides, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { formatFcfa, PAYMENT_LABELS } from "@/lib/geo";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function AdminRidesPage() {
  await requireAdmin();
  const clientUser = alias(users, "client_user");
  const driverUser = alias(users, "driver_user");
  const rows = await db
    .select({
      id: rides.id,
      pickupName: rides.pickupName,
      dropoffName: rides.dropoffName,
      status: rides.status,
      fareFcfa: rides.fareFcfa,
      distanceKm: rides.distanceKm,
      paymentMethod: rides.paymentMethod,
      createdAt: rides.createdAt,
      clientName: clientUser.name,
      driverName: driverUser.name,
    })
    .from(rides)
    .innerJoin(clientUser, eq(clientUser.id, rides.clientId))
    .leftJoin(driverUser, eq(driverUser.id, rides.driverId))
    .orderBy(desc(rides.createdAt))
    .limit(200);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-950">Courses</h1>
        <p className="mt-1 text-sm text-slate-600">Suivi de toutes les courses (200 plus récentes).</p>
      </div>
      <div className="overflow-x-auto rounded-3xl bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">#</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Client / Chauffeur</th>
              <th className="px-4 py-3">Trajet</th>
              <th className="px-4 py-3">Tarif</th>
              <th className="px-4 py-3">Paiement</th>
              <th className="px-4 py-3">Statut</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <Link href={`/rides/${r.id}`} className="font-medium text-teranga hover:underline">
                    {r.id}
                  </Link>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">{r.createdAt.toLocaleString("fr-FR")}</td>
                <td className="px-4 py-3">
                  <div>{r.clientName}</div>
                  <div className="text-xs text-slate-500">{r.driverName ?? "Pas de chauffeur"}</div>
                </td>
                <td className="px-4 py-3">
                  {r.pickupName} → {r.dropoffName}
                  <div className="text-xs text-slate-500">{r.distanceKm.toFixed(1)} km</div>
                </td>
                <td className="px-4 py-3 font-semibold">{formatFcfa(r.fareFcfa)}</td>
                <td className="px-4 py-3">{PAYMENT_LABELS[r.paymentMethod] ?? r.paymentMethod}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={r.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  {(r.status === "searching" || r.status === "accepted") && (
                    <ConfirmButton
                      action={adminCancelRideAction.bind(null, r.id)}
                      message={`Annuler la course #${r.id} ?`}
                      label="Annuler"
                    />
                  )}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-6 text-center text-slate-500">
                  Aucune course.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
