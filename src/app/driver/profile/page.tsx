import DriverProfileForm from "@/components/DriverProfileForm";
import { db } from "@/db";
import { driverProfiles, vehicles } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function DriverProfilePage() {
  const user = await requireRole(["driver"]);
  const [profile] = await db.select().from(driverProfiles).where(eq(driverProfiles.userId, user.id)).limit(1);
  const myVehicles = await db
    .select({ id: vehicles.id, make: vehicles.make, model: vehicles.model, plate: vehicles.plate })
    .from(vehicles)
    .where(eq(vehicles.userId, user.id));

  const status = profile?.verificationStatus ?? "pending";
  const statusLabel = status === "approved" ? "Validé" : status === "rejected" ? "Refusé" : "En attente de validation";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-950">Mon profil chauffeur</h1>
        <p className="mt-1 text-sm text-slate-600">
          Renseignez vos documents. Statut du dossier : <span className="font-semibold">{statusLabel}</span>
        </p>
      </div>
      <section className="rounded-3xl bg-white p-8 shadow-sm">
        <DriverProfileForm
          defaults={{
            licenseNumber: profile?.licenseNumber ?? "",
            idNumber: profile?.idNumber ?? "",
            insuranceNumber: profile?.insuranceNumber ?? "",
            vehicleId: profile?.vehicleId ? String(profile.vehicleId) : "",
          }}
          vehicles={myVehicles.map((v) => ({ id: v.id, label: `${v.make} ${v.model} · ${v.plate}` }))}
        />
      </section>
    </div>
  );
}
