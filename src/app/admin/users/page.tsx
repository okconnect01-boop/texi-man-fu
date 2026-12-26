import { desc } from "drizzle-orm";
import { deleteUserAction, setUserRoleAction, toggleBlockUserAction } from "@/app/actions/admin";
import ConfirmButton from "@/components/ConfirmButton";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const ROLE_LABELS: Record<string, string> = { client: "Client", driver: "Chauffeur", admin: "Admin" };

export default async function AdminUsersPage() {
  const admin = await requireAdmin();
  // passwordHash is intentionally not selected.
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      role: users.role,
      blocked: users.blocked,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(desc(users.createdAt));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-950">Utilisateurs</h1>
        <p className="mt-1 text-sm text-slate-600">Rôles, suspensions et suppressions.</p>
      </div>

      <div className="overflow-x-auto rounded-3xl bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Nom</th>
              <th className="px-4 py-3">Contact</th>
              <th className="px-4 py-3">Rôle</th>
              <th className="px-4 py-3">Statut</th>
              <th className="px-4 py-3">Inscrit le</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((u) => {
              const isSelf = u.id === admin.id;
              return (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {u.name} {isSelf && <span className="text-xs text-slate-500">(vous)</span>}
                  </td>
                  <td className="px-4 py-3">
                    <div>{u.email}</div>
                    <div className="text-xs text-slate-500">{u.phone ?? "—"}</div>
                  </td>
                  <td className="px-4 py-3">
                    {isSelf ? (
                      ROLE_LABELS[u.role] ?? u.role
                    ) : (
                      <form action={setUserRoleAction.bind(null, u.id)} className="flex gap-2">
                        <select name="role" defaultValue={u.role} className="rounded-lg border border-slate-300 px-2 py-1.5">
                          <option value="client">Client</option>
                          <option value="driver">Chauffeur</option>
                          <option value="admin">Admin</option>
                        </select>
                        <button type="submit" className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white">
                          OK
                        </button>
                      </form>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${u.blocked ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-800"}`}
                    >
                      {u.blocked ? "Suspendu" : "Actif"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{u.createdAt.toLocaleDateString("fr-FR")}</td>
                  <td className="px-4 py-3">
                    {!isSelf && (
                      <div className="flex items-center justify-end gap-1">
                        <ConfirmButton
                          action={toggleBlockUserAction.bind(null, u.id)}
                          message={u.blocked ? `Réactiver ${u.email} ?` : `Suspendre ${u.email} et le déconnecter ?`}
                          label={u.blocked ? "Réactiver" : "Suspendre"}
                          className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
                        />
                        <ConfirmButton
                          action={deleteUserAction.bind(null, u.id)}
                          message={`Supprimer ${u.email} et toutes ses données (véhicules, profil) ? Irréversible.`}
                          label="Supprimer"
                        />
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
