import { desc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { payments, rides, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const csv = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;

/** Admin-only CSV export of all payments and commissions (opens in Excel). */
export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return Response.json({ error: "Accès refusé" }, { status: 403 });
  }

  const clientUser = alias(users, "client_user");
  const driverUser = alias(users, "driver_user");
  const rows = await db
    .select({
      payment: payments,
      clientName: clientUser.name,
      driverName: driverUser.name,
      pickupName: rides.pickupName,
      dropoffName: rides.dropoffName,
    })
    .from(payments)
    .innerJoin(rides, eq(rides.id, payments.rideId))
    .innerJoin(clientUser, eq(clientUser.id, payments.clientId))
    .leftJoin(driverUser, eq(driverUser.id, payments.driverId))
    .orderBy(desc(payments.createdAt));

  const header = [
    "paiement_id",
    "course_id",
    "date",
    "client",
    "chauffeur",
    "depart",
    "arrivee",
    "montant_fcfa",
    "commission_fcfa",
    "gain_chauffeur_fcfa",
    "mode",
    "statut",
  ];
  const lines = rows.map((r) =>
    [
      r.payment.id,
      r.payment.rideId,
      r.payment.createdAt.toISOString(),
      r.clientName,
      r.driverName ?? "",
      r.pickupName,
      r.dropoffName,
      r.payment.amountFcfa,
      r.payment.commissionFcfa,
      r.payment.driverEarningFcfa,
      r.payment.method,
      r.payment.status,
    ]
      .map(csv)
      .join(";"),
  );

  return new Response("\uFEFF" + [header.join(";"), ...lines].join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="texi-man-paiements.csv"',
    },
  });
}
