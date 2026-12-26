import { desc, eq } from "drizzle-orm";
import { deleteAnyVehicleAction } from "@/app/actions/admin";
import ConfirmButton from "@/components/ConfirmButton";
import { db } from "@/db";
import { users, vehicles } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminVehiclesPage() {
  await requireAdmin();
  const rows = await db
    .select({
      id: vehicles.id,
      unitNumber: vehicles.unitNumber,
      plate: vehicles.plate,
      make: vehicles.make,
      model: vehicles.model,
      year: vehicles.year,
      city: vehicles.city,
      status: vehicles.status,
      ownerName: users.name,
      ownerEmail: users.email,
    })
    .from(vehicles)
    .innerJoin(users, eq(users.id, vehicles.userId))
    .orderBy(desc(vehicles.updatedAt));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-950">Véhicules</h1>
        <p className="mt-1 text-sm text-slate-600">Tous les véhicules enregistrés sur la plateforme.</p>
      </div>
      <div className="overflow-x-auto rounded-3xl bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Unité</th>
              <th className="px-4 py-3">Véhicule</th>
              <th className="px-4 py-3">Plaque</th>
              <th className="px-4 py-3">Ville</th>
              <th className="px-4 py-3">Propriétaire</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((v) => (
              <tr key={v.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-semibold">{v.unitNumber}</td>
                <td className="px-4 py-3">
                  {v.year} {v.make} {v.model}
                </td>
                <td className="px-4 py-3 font-mono">{v.plate}</td>
                <td className="px-4 py-3">{v.city}</td>
                <td className="px-4 py-3">
                  <div>{v.ownerName}</div>
                  <div className="text-xs text-slate-500">{v.ownerEmail}</div>
                </td>
                <td className="px-4 py-3 text-right">
                  <ConfirmButton
                    action={deleteAnyVehicleAction.bind(null, v.id)}
                    message={`Supprimer le véhicule ${v.unitNumber} (${v.plate}) ?`}
                    label="Supprimer"
                  />
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                  Aucun véhicule.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
