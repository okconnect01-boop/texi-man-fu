import { createVehicleAction } from "@/app/actions/vehicles";
import VehicleForm, { type VehicleValues } from "@/components/VehicleForm";

export const dynamic = "force-dynamic";

const emptyValues: VehicleValues = {
  unitNumber: "",
  plate: "",
  make: "",
  model: "",
  year: String(new Date().getFullYear()),
  city: "Dakar",
  driverName: "",
  status: "active",
  notes: "",
};

export default function NewVehiclePage() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-bold text-slate-950">Ajouter un véhicule</h1>
      <p className="mt-1 text-sm text-slate-600">Enregistrez un taxi que vous utilisez sur Texi-Man.</p>
      <section className="mt-6 rounded-3xl bg-white p-8 shadow-sm">
        <VehicleForm action={createVehicleAction} defaults={emptyValues} submitLabel="Créer le véhicule" />
      </section>
    </div>
  );
}
