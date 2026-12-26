import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { updateVehicleAction } from "@/app/actions/vehicles";
import VehicleForm, { type VehicleValues } from "@/components/VehicleForm";
import { db } from "@/db";
import { vehicles } from "@/db/schema";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function EditVehiclePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id: idParam } = await params;
  const id = Number(idParam);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const [v] = await db
    .select()
    .from(vehicles)
    .where(and(eq(vehicles.id, id), eq(vehicles.userId, user.id)))
    .limit(1);
  if (!v) notFound();

  const defaults: VehicleValues = {
    unitNumber: v.unitNumber,
    plate: v.plate,
    make: v.make,
    model: v.model,
    year: String(v.year),
    city: v.city,
    driverName: v.driverName ?? "",
    status: v.status,
    notes: v.notes ?? "",
  };

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-bold text-slate-950">Modifier le véhicule {v.unitNumber}</h1>
      <p className="mt-1 text-sm text-slate-600">Mettez à jour les informations, le chauffeur ou le statut.</p>
      <section className="mt-6 rounded-3xl bg-white p-8 shadow-sm">
        <VehicleForm action={updateVehicleAction.bind(null, v.id)} defaults={defaults} submitLabel="Enregistrer" />
      </section>
    </div>
  );
}
