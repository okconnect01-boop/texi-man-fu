import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { deleteVehicleAction } from "@/app/actions/vehicles";
import DeleteVehicleButton from "@/components/DeleteVehicleButton";
import { db } from "@/db";
import { vehicles } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { STATUS_LABELS, STATUS_STYLES, VEHICLE_STATUSES, type VehicleStatus } from "@/lib/vehicle-constants";

export const dynamic = "force-dynamic";

export default async function VehiclesPage() {
  const user = await requireUser();
  const rows = await db
    .select()
    .from(vehicles)
    .where(eq(vehicles.userId, user.id))
    .orderBy(desc(vehicles.updatedAt));

  const countFor = (s: VehicleStatus) => rows.filter((r) => r.status === s).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-950">Mes véhicules</h1>
          <p className="mt-1 text-sm text-slate-600">Les véhicules que vous utilisez pour vos courses.</p>
        </div>
        <Link href="/vehicles/new" className="rounded-xl bg-teranga px-4 py-2.5 font-semibold text-white hover:bg-teranga-dark">
          + Ajouter un véhicule
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <div className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-xs uppercase tracking-wide text-slate-500">Total</p>
          <p className="mt-1 text-2xl font-bold">{rows.length}</p>
        </div>
        {VEHICLE_STATUSES.map((s) => (
          <div key={s} className="rounded-2xl bg-white p-4 shadow-sm">
            <p className="text-xs uppercase tracking-wide text-slate-500">{STATUS_LABELS[s]}</p>
            <p className="mt-1 text-2xl font-bold">{countFor(s)}</p>
          </div>
        ))}
      </div>

      {rows.length === 0 ? (
        <div className="rounded-3xl bg-white p-10 text-center shadow-sm">
          <p className="text-lg font-semibold text-slate-800">Aucun véhicule pour le moment</p>
          <p className="mt-1 text-sm text-slate-600">Ajoutez votre véhicule, puis associez-le à votre profil chauffeur.</p>
          <Link href="/vehicles/new" className="mt-5 inline-block rounded-xl bg-slate-900 px-4 py-2.5 font-semibold text-white hover:bg-slate-800">
            Ajouter mon premier véhicule
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-3xl bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Unité</th>
                <th className="px-4 py-3">Véhicule</th>
                <th className="px-4 py-3">Immatriculation</th>
                <th className="px-4 py-3">Ville</th>
                <th className="px-4 py-3">Chauffeur</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((v) => (
                <tr key={v.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-900">{v.unitNumber}</td>
                  <td className="px-4 py-3">
                    {v.year} {v.make} {v.model}
                  </td>
                  <td className="px-4 py-3 font-mono">{v.plate}</td>
                  <td className="px-4 py-3">{v.city}</td>
                  <td className="px-4 py-3">{v.driverName ?? <span className="text-slate-400">Non assigné</span>}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[v.status as VehicleStatus] ?? STATUS_STYLES.active}`}>
                      {STATUS_LABELS[v.status as VehicleStatus] ?? v.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <Link href={`/vehicles/${v.id}/edit`} className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100">
                        Modifier
                      </Link>
                      <DeleteVehicleButton action={deleteVehicleAction.bind(null, v.id)} unitNumber={v.unitNumber} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
