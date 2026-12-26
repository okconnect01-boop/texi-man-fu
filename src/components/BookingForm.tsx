"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { estimateRideAction, requestRideAction, type RideFormState } from "@/app/actions/rides";
import { formatFcfa, type Zone } from "@/lib/geo";

type Estimate = { distanceKm: number; durationMin: number; fareFcfa: number };

const selectClass =
  "mt-1 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none focus:border-teranga focus:ring-2 focus:ring-teranga/20";

export default function BookingForm({
  zones,
  paymentMethods,
}: {
  zones: Zone[];
  paymentMethods: { value: string; label: string }[];
}) {
  const [state, formAction, pending] = useActionState<RideFormState, FormData>(requestRideAction, undefined);
  const [pickup, setPickup] = useState(zones[0]?.id ?? "");
  const [dropoff, setDropoff] = useState(zones[1]?.id ?? "");
  const [method, setMethod] = useState(paymentMethods[0]?.value ?? "cash");
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const [estError, setEstError] = useState<string | null>(null);
  const [estimating, startEstimate] = useTransition();

  useEffect(() => {
    let cancelled = false;
    startEstimate(async () => {
      const r = await estimateRideAction(pickup, dropoff);
      if (cancelled) return;
      if (r.ok) {
        setEstimate({ distanceKm: r.distanceKm, durationMin: r.durationMin, fareFcfa: r.fareFcfa });
        setEstError(null);
      } else {
        setEstimate(null);
        setEstError(r.error);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [pickup, dropoff]);

  return (
    <form action={formAction} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-slate-700">
          Point de départ
          <select name="pickup" value={pickup} onChange={(e) => setPickup(e.target.value)} className={selectClass}>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Destination
          <select name="dropoff" value={dropoff} onChange={(e) => setDropoff(e.target.value)} className={selectClass}>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="-mt-3 flex justify-end">
        <button
          type="button"
          onClick={() => {
            setPickup(dropoff);
            setDropoff(pickup);
          }}
          className="text-sm font-medium text-teranga hover:underline"
        >
          ⇅ Inverser le trajet
        </button>
      </div>

      <div className="rounded-2xl bg-slate-50 p-5">
        {estimate ? (
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">Distance</p>
              <p className="mt-1 text-lg font-bold">{estimate.distanceKm.toFixed(1)} km</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">Durée</p>
              <p className="mt-1 text-lg font-bold">~{estimate.durationMin} min</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500">Tarif estimé</p>
              <p className="mt-1 text-lg font-bold text-teranga">{formatFcfa(estimate.fareFcfa)}</p>
            </div>
          </div>
        ) : (
          <p className={`text-sm ${estimating ? "text-slate-500" : "text-red-600"}`}>
            {estimating ? "Calcul de l'estimation…" : estError}
          </p>
        )}
      </div>

      <fieldset>
        <legend className="text-sm font-medium text-slate-700">Mode de paiement</legend>
        <div className="mt-2 grid grid-cols-3 gap-3">
          {paymentMethods.map((m) => (
            <label
              key={m.value}
              className={`cursor-pointer rounded-xl border px-3 py-3 text-center text-sm font-medium transition ${
                method === m.value ? "border-teranga bg-teranga/5 text-teranga-dark" : "border-slate-300 text-slate-700"
              }`}
            >
              <input
                type="radio"
                name="paymentMethod"
                value={m.value}
                checked={method === m.value}
                onChange={() => setMethod(m.value)}
                className="sr-only"
              />
              {m.label}
            </label>
          ))}
        </div>
      </fieldset>

      {state?.error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending || !estimate || pickup === dropoff}
        className="w-full rounded-xl bg-teranga py-3.5 font-semibold text-white transition hover:bg-teranga-dark disabled:opacity-50"
      >
        {pending
          ? "Recherche d'un chauffeur…"
          : estimate
            ? `Commander · ${formatFcfa(estimate.fareFcfa)}`
            : "Choisissez un trajet"}
      </button>
    </form>
  );
}
