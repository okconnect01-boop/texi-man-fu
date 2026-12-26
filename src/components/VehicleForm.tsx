"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { VehicleFormState } from "@/app/actions/vehicles";
import { SN_CITIES, STATUS_LABELS, VEHICLE_STATUSES } from "@/lib/vehicle-constants";

export type VehicleValues = {
  unitNumber: string;
  plate: string;
  make: string;
  model: string;
  year: string;
  city: string;
  driverName: string;
  status: string;
  notes: string;
};

type Props = {
  action: (prev: VehicleFormState, formData: FormData) => Promise<VehicleFormState>;
  defaults: VehicleValues;
  submitLabel: string;
};

const inputClass =
  "mt-1 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 outline-none focus:border-teranga focus:ring-2 focus:ring-teranga/20";

export default function VehicleForm({ action, defaults, submitLabel }: Props) {
  const [state, formAction, pending] = useActionState<VehicleFormState, FormData>(action, undefined);
  const v: VehicleValues = { ...defaults, ...(state?.values as Partial<VehicleValues> | undefined) };

  return (
    <form action={formAction} className="grid gap-5 sm:grid-cols-2">
      <label className="block text-sm font-medium text-slate-700">
        Numéro d'unité *
        <input name="unitNumber" required maxLength={20} defaultValue={v.unitNumber} className={inputClass} />
      </label>
      <label className="block text-sm font-medium text-slate-700">
        Immatriculation *
        <input name="plate" required maxLength={15} defaultValue={v.plate} placeholder="DK 1234 AB" className={`${inputClass} uppercase`} />
      </label>
      <label className="block text-sm font-medium text-slate-700">
        Marque *
        <input name="make" required maxLength={60} defaultValue={v.make} placeholder="Toyota" className={inputClass} />
      </label>
      <label className="block text-sm font-medium text-slate-700">
        Modèle *
        <input name="model" required maxLength={60} defaultValue={v.model} placeholder="Corolla" className={inputClass} />
      </label>
      <label className="block text-sm font-medium text-slate-700">
        Année *
        <input
          name="year"
          type="number"
          required
          min={1980}
          max={new Date().getFullYear() + 1}
          defaultValue={v.year}
          className={inputClass}
        />
      </label>
      <label className="block text-sm font-medium text-slate-700">
        Ville *
        <input name="city" required maxLength={80} list="sn-cities" defaultValue={v.city} className={inputClass} />
        <datalist id="sn-cities">
          {SN_CITIES.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </label>
      <label className="block text-sm font-medium text-slate-700">
        Chauffeur assigné
        <input name="driverName" maxLength={120} defaultValue={v.driverName} className={inputClass} />
      </label>
      <label className="block text-sm font-medium text-slate-700">
        Statut
        <select name="status" defaultValue={v.status || "active"} className={inputClass}>
          {VEHICLE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
        Notes
        <textarea name="notes" rows={4} defaultValue={v.notes} className={inputClass} />
      </label>

      {state?.error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700 sm:col-span-2">
          {state.error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-xl bg-teranga px-5 py-2.5 font-semibold text-white transition hover:bg-teranga-dark disabled:opacity-60"
        >
          {pending ? "Enregistrement…" : submitLabel}
        </button>
        <Link href="/vehicles" className="rounded-xl px-4 py-2.5 font-medium text-slate-600 hover:bg-slate-100">
          Annuler
        </Link>
      </div>
    </form>
  );
}
