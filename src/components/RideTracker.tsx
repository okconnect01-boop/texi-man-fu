"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, type ReactNode } from "react";
import { cancelRideAction } from "@/app/actions/rides";
import ActionButton from "@/components/ActionButton";
import RatingForm from "@/components/RatingForm";
import StatusBadge from "@/components/StatusBadge";
import type { MapMarker } from "@/components/RideMap";
import { formatFcfa, PAYMENT_LABELS } from "@/lib/geo";
import type { RideView } from "@/lib/rides";

const RideMap = dynamic(() => import("@/components/RideMap"), {
  ssr: false,
  loading: () => <div className="h-80 animate-pulse rounded-2xl bg-slate-200" />,
});

const MESSAGES: Record<string, string> = {
  searching: "Recherche d'un chauffeur à proximité…",
  accepted: "Votre chauffeur est en route vers vous.",
  in_progress: "Course en cours. Bon trajet !",
  completed: "Course terminée. Merci d'avoir voyagé avec Texi-Man.",
  cancelled: "Cette course a été annulée.",
  no_driver: "Aucun chauffeur disponible pour le moment. Réessayez dans quelques minutes.",
};

export default function RideTracker({ initial }: { initial: RideView }) {
  const [view, setView] = useState<RideView>(initial);

  useEffect(() => {
    let alive = true;
    const tick = async () => {
      try {
        const res = await fetch(`/api/rides/${initial.id}`, { cache: "no-store" });
        if (res.ok && alive) setView((await res.json()) as RideView);
      } catch {
        // Network hiccup: the next tick retries.
      }
    };
    const timer = setInterval(tick, 3000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [initial.id]);

  const driverPos =
    view.driver && view.driver.lat !== null && view.driver.lng !== null
      ? { lat: view.driver.lat, lng: view.driver.lng }
      : null;
  const showDriver = !!driverPos && (view.status === "accepted" || view.status === "in_progress");

  const markers: MapMarker[] = [
    { lat: view.pickup.lat, lng: view.pickup.lng, color: "#0b7a3b", label: `Départ : ${view.pickup.name}` },
    { lat: view.dropoff.lat, lng: view.dropoff.lng, color: "#dc2626", label: `Arrivée : ${view.dropoff.name}` },
  ];
  let line: [number, number][] = [
    [view.pickup.lat, view.pickup.lng],
    [view.dropoff.lat, view.dropoff.lng],
  ];
  if (showDriver && driverPos) {
    markers.push({ ...driverPos, color: "#f7c600", label: `Chauffeur : ${view.driver?.name ?? ""}`, radius: 11 });
    const target = view.status === "accepted" ? view.pickup : view.dropoff;
    line = [
      [driverPos.lat, driverPos.lng],
      [target.lat, target.lng],
    ];
  }

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="lg:col-span-3">
        <RideMap markers={markers} line={line} fitKey={`${view.id}-${view.status}`} />
        <p className="mt-2 text-xs text-slate-500">
          Position du chauffeur mise à jour automatiquement toutes les 3 secondes.
        </p>
      </div>

      <div className="space-y-6 lg:col-span-2">
        <section className="rounded-3xl bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-xl font-bold text-slate-950">Course #{view.id}</h1>
            <StatusBadge status={view.status} />
          </div>
          <p className="mt-2 text-sm text-slate-600">{MESSAGES[view.status] ?? ""}</p>

          <div className="mt-5 space-y-3 text-sm">
            <Row label="Départ" value={view.pickup.name} />
            <Row label="Arrivée" value={view.dropoff.name} />
            <Row label="Distance" value={`${view.distanceKm.toFixed(1)} km · ~${view.durationMin} min`} />
            <Row label="Tarif" value={formatFcfa(view.fareFcfa)} strong />
            <Row label="Paiement" value={PAYMENT_LABELS[view.paymentMethod] ?? view.paymentMethod} />
            {view.viewerIsDriver && view.payment?.driverEarningFcfa != null && (
              <Row
                label="Vous percevez"
                value={`${formatFcfa(view.payment.driverEarningFcfa)} (commission ${formatFcfa(view.payment.commissionFcfa ?? 0)})`}
                strong
              />
            )}
          </div>

          {view.canCancel && (
            <div className="mt-5">
              <ActionButton
                action={() => cancelRideAction(view.id)}
                label="Annuler la course"
                variant="danger"
                confirm="Voulez-vous vraiment annuler cette course ?"
              />
            </div>
          )}
        </section>

        {view.driver ? (
          <section className="rounded-3xl bg-white p-6 shadow-sm">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Chauffeur</h2>
            <p className="mt-2 text-lg font-bold text-slate-950">{view.driver.name}</p>
            <p className="text-sm text-slate-600">
              {view.driver.vehicle ?? "Véhicule non renseigné"}
              {view.driver.plate ? ` · ${view.driver.plate}` : ""}
            </p>
            {view.driver.rating !== null && (
              <p className="mt-1 text-sm font-medium text-amber-700">
                ★ {view.driver.rating.toFixed(1)} / 5
              </p>
            )}
          </section>
        ) : (
          view.status === "searching" && (
            <section className="rounded-3xl bg-white p-6 text-sm text-slate-600 shadow-sm">
              Nous contactons les chauffeurs les plus proches. Cela prend généralement moins d'une minute.
            </section>
          )
        )}

        {view.status === "completed" && (view.viewerIsClient || view.viewerIsDriver) && (
          <Section title={view.viewerIsClient ? "Notez votre chauffeur" : "Notez votre client"}>
            {view.myRating ? (
              <p className="text-sm text-slate-700">
                Votre note : <span className="font-semibold">{"★".repeat(view.myRating.stars)}</span>
                {view.myRating.comment ? ` — « ${view.myRating.comment} »` : ""}
              </p>
            ) : (
              <RatingForm rideId={view.id} />
            )}
          </Section>
        )}
      </div>
    </div>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-slate-500">{label}</span>
      <span className={`text-right ${strong ? "font-bold text-teranga-dark" : "font-medium text-slate-900"}`}>
        {value}
      </span>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl bg-white p-6 shadow-sm">
      <h2 className="mb-3 font-semibold text-slate-950">{title}</h2>
      {children}
    </section>
  );
}
