import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminLogsPage() {
  await requireAdmin();
  const rows = await db
    .select({
      id: auditLogs.id,
      action: auditLogs.action,
      details: auditLogs.details,
      createdAt: auditLogs.createdAt,
      actorName: users.name,
      actorEmail: users.email,
    })
    .from(auditLogs)
    .leftJoin(users, eq(users.id, auditLogs.actorId))
    .orderBy(desc(auditLogs.createdAt))
    .limit(200);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-950">Journal d'activité</h1>
        <p className="mt-1 text-sm text-slate-600">
          Connexions, inscriptions, validations, courses, paiements et changements de tarifs (200 derniers).
        </p>
      </div>
      <div className="overflow-x-auto rounded-3xl bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Acteur</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Détails</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 whitespace-nowrap">{r.createdAt.toLocaleString("fr-FR")}</td>
                <td className="px-4 py-3">
                  {r.actorName ? (
                    <>
                      <div>{r.actorName}</div>
                      <div className="text-xs text-slate-500">{r.actorEmail}</div>
                    </>
                  ) : (
                    <span className="text-slate-400">Système</span>
                  )}
                </td>
                <td className="px-4 py-3 font-mono text-xs">{r.action}</td>
                <td className="px-4 py-3 text-xs text-slate-600">{r.details ?? "—"}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                  Aucune activité.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
