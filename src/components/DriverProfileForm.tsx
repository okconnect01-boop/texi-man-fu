"use client";

import Link from "next/link";
import { useActionState } from "react";
import { saveDriverProfileAction, type ProfileState } from "@/app/actions/driver";

type Props = {
  defaults: { licenseNumber: string; idNumber: string; insuranceNumber: string; vehicleId: string };
  vehicles: { id: number; label: string }[];
};

const inputClass =
  "mt-1 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 outline-none focus:border-teranga focus:ring-2 focus:ring-teranga/20";

export default function DriverProfileForm({ defaults, vehicles }: Props) {
  const [state, formAction, pending] = useActionState<ProfileState, FormData>(saveDriverProfileAction, undefined);

  return (
    <form action={formAction} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm font-medium text-slate-700">
          Numéro de permis de conduire *
          <input name="licenseNumber" required maxLength={40} defaultValue={defaults.licenseNumber} className={inputClass} />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Numéro de CNI / passeport *
          <input name="idNumber" required maxLength={40} defaultValue={defaults.idNumber} className={inputClass} />
        </label>
        <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
          Numéro d'assurance VTC *
          <input name="insuranceNumber" required maxLength={40} defaultValue={defaults.insuranceNumber} className={inputClass} />
        </label>
        <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
          Véhicule utilisé
          <select name="vehicleId" defaultValue={defaults.vehicleId} className={inputClass}>
            <option value="">Aucun véhicule pour l'instant</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>
          <span className="mt-1 block text-xs text-slate-500">
            Pas encore de véhicule ?{" "}
            <Link href="/vehicles/new" className="font-semibold text-teranga hover:underline">
              Ajouter un véhicule
            </Link>
          </span>
        </label>
      </div>

      {state?.error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p className="rounded-xl bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          Profil enregistré. L'équipe Texi-Man va vérifier votre dossier.
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="rounded-xl bg-teranga px-5 py-2.5 font-semibold text-white hover:bg-teranga-dark disabled:opacity-60"
      >
        {pending ? "Enregistrement…" : "Enregistrer mon profil"}
      </button>
    </form>
  );
}
