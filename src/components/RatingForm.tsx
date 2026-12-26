"use client";

import { useActionState } from "react";
import { rateRideAction, type RateState } from "@/app/actions/rides";

export default function RatingForm({ rideId }: { rideId: number }) {
  const [state, formAction, pending] = useActionState<RateState, FormData>(
    rateRideAction.bind(null, rideId),
    undefined,
  );

  return (
    <form action={formAction} className="space-y-3">
      <select
        name="stars"
        defaultValue="5"
        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 outline-none focus:border-teranga"
      >
        {[5, 4, 3, 2, 1].map((n) => (
          <option key={n} value={n}>
            {"★".repeat(n)} ({n}/5)
          </option>
        ))}
      </select>
      <textarea
        name="comment"
        rows={3}
        maxLength={500}
        placeholder="Commentaire (facultatif)"
        className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-slate-900 outline-none focus:border-teranga"
      />
      {state?.error && (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded-xl bg-soleil px-5 py-2.5 font-semibold text-nuit hover:brightness-95 disabled:opacity-60"
      >
        {pending ? "Envoi…" : "Envoyer ma note"}
      </button>
    </form>
  );
}
