"use client";

import { useActionState } from "react";
import { updatePricingAction, type PricingState } from "@/app/actions/admin";
import { PRICING_LABELS, type PricingConfig } from "@/lib/geo";

const inputClass =
  "mt-1 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 outline-none focus:border-teranga";

export default function PricingForm({ defaults }: { defaults: PricingConfig }) {
  const [state, formAction, pending] = useActionState<PricingState, FormData>(updatePricingAction, undefined);
  const keys = Object.keys(PRICING_LABELS) as (keyof PricingConfig)[];

  return (
    <form action={formAction} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        {keys.map((k) => (
          <label key={k} className="block text-sm font-medium text-slate-700">
            {PRICING_LABELS[k]}
            <input name={k} type="number" min={0} required defaultValue={defaults[k]} className={inputClass} />
          </label>
        ))}
      </div>
      <p className="text-xs text-slate-500">
        Tarif = prise en charge + prix/km × distance + prix/min × durée, avec un minimum de course. Arrondi à 25 FCFA.
      </p>
      {state?.error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p className="rounded-xl bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">Tarifs mis à jour.</p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded-xl bg-teranga px-5 py-2.5 font-semibold text-white hover:bg-teranga-dark disabled:opacity-60"
      >
        {pending ? "Enregistrement…" : "Enregistrer les tarifs"}
      </button>
    </form>
  );
}
