"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { toggleOnlineAction } from "@/app/actions/driver";
import {
  cancelRideAction,
  driverAcceptOfferAction,
  driverCompleteRideAction,
  driverDeclineOfferAction,
  driverStartRideAction,
} from "@/app/actions/rides";
import ActionButton from "@/components/ActionButton";
import StatusBadge from "@/components/StatusBadge";
import type { MapMarker } from "@/components/RideMap";
import { formatFcfa, haversineKm, PAYMENT_LABELS, type LatLng, type Zone } from "@/lib/geo";
import type { RideView } from "@/lib/rides";

const RideMap = dynamic(() => import("@/components/RideMap"), {
  ssr: false,
  loading: () => <div className="h-80 animate-pulse rounded-2xl bg-slate-200" />,
});

type Offer = {
  rideId: number;
  distanceKm: number;
  createdAt: string;
  pickupName: string;
  dropoffName: string;
  fareFcfa: number;
  tripKm: number;
  durationMin: number;
  paymentMethod: string;
  clientName: string;
};

type DriverState = {
  profile: {
    verificationStatus: string;
    isOnline: boolean;
    lat: number | null;
    lng: number | null;
    hasVehicle: boolean;
    licenseNumber: string | null;
    idNumber: string | null;
    insuranceNumber: string | null;
  } | null;
  offers: Offer[];
  activeRide: RideView | null;
  stats: {
    todayEarnings: number;
    todayRides: number;
    totalEarnings: number;
    totalRides: number;
    rating: number | null;
  } | null;
};

async function postLocation(p: LatLng) {
  try {
    await fetch("/api/driver/location", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lat: p.lat, lng: p.lng }),
    });
  } catch {
    // Retried on the next heartbeat.
  }
}

export default function DriverConsole({ driverName, zones }: { driverName: string; zones: Zone[] }) {
  const [data, setData] = useState<DriverState | null>(null);
  const [pos, setPos] = useState<LatLng | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const posRef = useRef<LatLng | null>(null);
  const rideRef = useRef<RideView | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/driver/state", { cache: "no-store" });
      if (res.ok) setData((await res.json()) as DriverState);
    } catch {
      // Keep the last known state.
    }
  }, []);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 3000);
    return () => clearInterval(timer);
  }, [refresh]);

  // Keep refs in sync with the latest server state and initialise the driver position once.
  useEffect(() => {
    rideRef.current = data?.activeRide ?? null;
    if (!posRef.current && data?.profile?.lat != null && data.profile.lng != null) {
      const p = { lat: data.profile.lat, lng: data.profile.lng };
      posRef.current = p;
      setPos(p);
    }
  }, [data]);

  // GPS simulation + heartbeat: while on a ride, the driver moves towards the pickup, then the destination.
  useEffect(() => {
    let ticks = 0;
    const timer = setInterval(() => {
      ticks += 1;
      const cur = posRef.current;
      const ride = rideRef.current;
      if (!cur) return;

      const target =
        ride?.status === "accepted" ? ride.pickup : ride?.status === "in_progress" ? ride.dropoff : null;
      if (!target) {
        if (ticks % 6 === 0) postLocation(cur); // heartbeat every ~18 s when idle
        return;
      }

      const d = haversineKm(cur, target);
      const next =
        d < 0.03
          ? { lat: target.lat, lng: target.lng }
          : { lat: cur.lat + (target.lat - cur.lat) * 0.2, lng: cur.lng + (target.lng - cur.lng) * 0.2 };
      posRef.current = next;
      setPos(next);
      postLocation(next);
    }, 3000);
    return () => clearInterval(timer);
  }, []);

  function setPosition(p: LatLng) {
    posRef.current = p;
    setPos(p);
    postLocation(p);
    setNotice(null);
  }

  function locateGps() {
    if (!navigator.geolocation) {
      setNotice("La géolocalisation n'est pas disponible sur cet appareil. Choisissez une zone.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (g) => setPosition({ lat: g.coords.latitude, lng: g.coords.longitude }),
      () => setNotice("Position GPS indisponible. Choisissez votre zone dans la liste."),
    );
  }

  const profile = data?.profile ?? null;
  const ride = data?.activeRide ?? null;
  const verified = profile?.verificationStatus === "approved";
  const isOnline = profile?.isOnline ?? false;
  const target = ride ? (ride.status === "accepted" ? ride.pickup : ride.status === "in_progress" ? ride.dropoff : null) : null;
  const navUrl = target
    ? `https://www.google.com/maps/dir/?api=1&destination=${target.lat},${target.lng}&travelmode=driving`
    : null;

  const markers: MapMarker[] = [];
  if (ride) {
    markers.push({ lat: ride.pickup.lat, lng: ride.pickup.lng, color: "#0b7a3b", label: `Client : ${ride.pickup.name}` });
    markers.push({ lat: ride.dropoff.lat, lng: ride.dropoff.lng, color: "#dc2626", label: `Arrivée : ${ride.dropoff.name}` });
  }
  if (pos) markers.push({ lat: pos.lat, lng: pos.lng, color: "#f7c600", label: "Vous", radius: 11 });
  const line: [number, number][] | undefined =
    pos && target ? [[pos.lat, pos.lng], [target.lat, target.lng]] : undefined;

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-white p-6 shadow-sm">
        <div>
          <p className="text-sm text-slate-500">Bonjour,</p>
          <h1 className="text-2xl font-bold text-slate-950">{driverName}</h1>
          <p className="mt-2 flex items-center gap-2 text-sm text-slate-700">
            <span className={`h-2.5 w-2.5 rounded-full ${isOnline ? "bg-emerald-500" : "bg-slate-400"}`} />
            {isOnline ? "En ligne : vous recevez les demandes proches" : "Hors ligne"}
          </p>
        </div>
        {profile && verified && profile.hasVehicle && !ride && (
          <ActionButton
            action={() => toggleOnlineAction(!isOnline)}
            label={isOnline ? "Passer hors ligne" : "Passer en ligne"}
            variant={isOnline ? "ghost" : "primary"}
            onDone={refresh}
          />
        )}
      </section>

      {!data && <p className="text-sm text-slate-500">Chargement de votre tableau de bord…</p>}
      {data && !profile && (
        <Banner tone="warn">
          Complétez votre profil chauffeur (permis, CNI, assurance) pour commencer.{" "}
          <Link href="/driver/profile" className="font-semibold underline">
            Compléter mon profil
          </Link>
        </Banner>
      )}
      {profile && profile.verificationStatus === "pending" && (
        <Banner tone="info">Votre dossier est en cours de vérification par l'équipe Texi-Man.</Banner>
      )}
      {profile && profile.verificationStatus === "rejected" && (
        <Banner tone="error">
          Votre dossier a été refusé. Mettez à jour vos informations sur{" "}
          <Link href="/driver/profile" className="font-semibold underline">
            Mon profil
          </Link>
          .
        </Banner>
      )}
      {profile && verified && !profile.hasVehicle && (
        <Banner tone="warn">
          Associez un véhicule à votre profil pour passer en ligne.{" "}
          <Link href="/driver/profile" className="font-semibold underline">
            Choisir mon véhicule
          </Link>
        </Banner>
      )}

      {data?.stats && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <Stat label="Gains du jour" value={formatFcfa(data.stats.todayEarnings)} />
          <Stat label="Courses aujourd'hui" value={String(data.stats.todayRides)} />
          <Stat label="Note moyenne" value={data.stats.rating ? `★ ${data.stats.rating.toFixed(1)}` : "—"} />
          <Stat label="Total gains" value={formatFcfa(data.stats.totalEarnings)} />
        </div>
      )}

      {profile && (
        <section className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4 shadow-sm">
          <span className="text-sm font-medium text-slate-700">Ma position :</span>
          <select
            defaultValue=""
            onChange={(e) => {
              const z = zones.find((zone) => zone.id === e.target.value);
              if (z) setPosition({ lat: z.lat, lng: z.lng });
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">Choisir ma zone…</option>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={locateGps}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-100"
          >
            📍 Utiliser mon GPS
          </button>
          {pos && (
            <span className="text-xs text-slate-500">
              {pos.lat.toFixed(4)}, {pos.lng.toFixed(4)}
            </span>
          )}
          {notice && <span className="text-xs text-red-600">{notice}</span>}
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <RideMap markers={markers} line={line} fitKey={ride ? `${ride.id}-${ride.status}` : "idle"} />
        </div>

        <div className="space-y-4 lg:col-span-2">
          {ride ? (
            <section className="space-y-4 rounded-3xl bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-950">Course #{ride.id}</h2>
                <StatusBadge status={ride.status} />
              </div>
              <div className="space-y-1 text-sm text-slate-700">
                <p>
                  <span className="text-slate-500">Client :</span> {ride.clientName}
                </p>
                <p>
                  {ride.pickup.name} → {ride.dropoff.name}
                </p>
                <p>
                  {formatFcfa(ride.fareFcfa)} · {ride.distanceKm.toFixed(1)} km · {PAYMENT_LABELS[ride.paymentMethod]}
                </p>
                {ride.status === "accepted" && (
                  <p className="font-medium text-teranga-dark">Rendez-vous au point de départ pour récupérer le client.</p>
                )}
                {ride.status === "in_progress" && (
                  <p className="font-medium text-teranga-dark">Course en cours vers {ride.dropoff.name}.</p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {navUrl && (
                  <a
                    href={navUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold hover:bg-slate-100"
                  >
                    🧭 Naviguer
                  </a>
                )}
                {ride.status === "accepted" && (
                  <ActionButton
                    label="Démarrer la course"
                    variant="success"
                    action={() => driverStartRideAction(ride.id)}
                    onDone={refresh}
                  />
                )}
                {ride.status === "in_progress" && (
                  <ActionButton
                    label="Terminer et encaisser"
                    variant="success"
                    action={() => driverCompleteRideAction(ride.id)}
                    onDone={refresh}
                    confirm="Confirmer la fin de course et l'encaissement du paiement ?"
                  />
                )}
                {ride.status === "accepted" && (
                  <ActionButton
                    label="Annuler"
                    variant="danger"
                    action={() => cancelRideAction(ride.id)}
                    onDone={refresh}
                    confirm="Annuler cette course ?"
                  />
                )}
              </div>
              <Link href={`/rides/${ride.id}`} className="inline-block text-sm font-medium text-teranga hover:underline">
                Voir le détail et noter le client →
              </Link>
            </section>
          ) : (
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-950">Demandes de course</h2>
              {data && data.offers.length === 0 && (
                <p className="rounded-2xl bg-white p-5 text-sm text-slate-600 shadow-sm">
                  {isOnline
                    ? "En attente de demandes à proximité…"
                    : verified
                      ? "Passez en ligne pour recevoir des demandes."
                      : "Les demandes apparaîtront une fois votre compte validé."}
                </p>
              )}
              {data?.offers.map((o) => (
                <div key={o.rideId} className="space-y-3 rounded-2xl border border-teranga/30 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-950">{o.clientName}</span>
                    <span className="text-lg font-bold text-teranga">{formatFcfa(o.fareFcfa)}</span>
                  </div>
                  <p className="text-sm text-slate-700">
                    {o.pickupName} → {o.dropoffName}
                  </p>
                  <p className="text-xs text-slate-500">
                    À {o.distanceKm.toFixed(1)} km de vous · trajet {o.tripKm.toFixed(1)} km · ~{o.durationMin} min ·{" "}
                    {PAYMENT_LABELS[o.paymentMethod]}
                  </p>
                  <div className="flex gap-2">
                    <ActionButton
                      label="Accepter"
                      variant="success"
                      action={() => driverAcceptOfferAction(o.rideId)}
                      onDone={refresh}
                    />
                    <ActionButton
                      label="Refuser"
                      variant="ghost"
                      action={() => driverDeclineOfferAction(o.rideId)}
                      onDone={refresh}
                    />
                  </div>
                </div>
              ))}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

function Banner({ tone, children }: { tone: "info" | "warn" | "error"; children: ReactNode }) {
  const styles = {
    info: "bg-sky-50 text-sky-900",
    warn: "bg-amber-50 text-amber-900",
    error: "bg-red-50 text-red-800",
  };
  return <div className={`rounded-2xl px-5 py-3 text-sm ${styles[tone]}`}>{children}</div>;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-bold text-slate-950">{value}</p>
    </div>
  );
}
