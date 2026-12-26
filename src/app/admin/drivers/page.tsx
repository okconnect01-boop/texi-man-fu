import { desc, eq } from "drizzle-orm";
import { setDriverVerificationAction } from "@/app/actions/admin";
import { db } from "@/db";
import { driverProfiles, users, vehicles } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  approved: "bg-emerald-100 text-emerald-800",
  rejected: "bg-red-100 text-red-700",
};
const STATUS_LABELS: Record<string, string> = {
  pending: "En attente",
  approved: "Validé",
  rejected: "Refusé",
};

export default async function AdminDriversPage() {
  await requireAdmin();
  const rows = await db
    .select({
      userId: driverProfiles.userId,
      name: users.name,
      email: users.email,
      phone: users.phone,
      blocked: users.blocked,
      license: driverProfiles.licenseNumber,
      idNumber: driverProfiles.idNumber,
      insurance: driverProfiles.insuranceNumber,
      status: driverProfiles.verificationStatus,
      online: driverProfiles.isOnline,
      vehicleMake: vehicles.make,
      vehicleModel: vehicles.model,
      vehiclePlate: vehicles.plate,
    })
    .from(driverProfiles)
    .innerJoin(users, eq(users.id, driverProfiles.userId))
    .leftJoin(vehicles, eq(vehicles.id, driverProfiles.vehicleId))
    .orderBy(desc(driverProfiles.createdAt));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-950">Chauffeurs et vérification</h1>
        <p className="mt-1 text-sm text-slate-600">
          Contrôlez les documents avant de valider un chauffeur. Seuls les comptes validés reçoivent des courses.
        </p>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-3xl bg-white p-10 text-center text-sm text-slate-600 shadow-sm">
          Aucun profil chauffeur pour le moment.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-3xl bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Chauffeur</th>
                <th className="px-4 py-3">Documents</th>
                <th className="px-4 py-3">Véhicule</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3 text-right">Décision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((d) => (
                <tr key={d.userId} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{d.name}</div>
                    <div className="text-xs text-slate-500">
                      {d.email} · {d.phone ?? "—"}
                    </div>
                    {d.blocked && <span className="text-xs font-semibold text-red-600">Compte suspendu</span>}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">
                    <div>Permis : {d.license ?? "—"}</div>
                    <div>CNI : {d.idNumber ?? "—"}</div>
                    <div>Assurance : {d.insurance ?? "—"}</div>
                  </td>
                  <td className="px-4 py-3">
                    {d.vehicleMake ? `${d.vehicleMake} ${d.vehicleModel}` : <span className="text-slate-400">Aucun</span>}
                    {d.vehiclePlate && <div className="font-mono text-xs">{d.vehiclePlate}</div>}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[d.status] ?? ""}`}>
                      {STATUS_LABELS[d.status] ?? d.status}
                    </span>
                    {d.online && <div className="mt-1 text-xs text-emerald-700">● En ligne</div>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      {d.status !== "approved" && (
                        <form action={setDriverVerificationAction.bind(null, d.userId)}>
                          <input type="hidden" name="status" value="approved" />
                          <button type="submit" className="rounded-lg bg-teranga px-3 py-1.5 text-xs font-semibold text-white">
                            Valider
                          </button>
                        </form>
                      )}
                      {d.status !== "rejected" && (
                        <form action={setDriverVerificationAction.bind(null, d.userId)}>
                          <input type="hidden" name="status" value="rejected" />
                          <button type="submit" className="rounded-lg px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50">
                            Refuser
                          </button>
                        </form>
                      )}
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
