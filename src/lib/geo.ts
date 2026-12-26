// Pure helpers shared by server and client code (no database imports here).

export type LatLng = { lat: number; lng: number };
export type Zone = LatLng & { id: string; name: string };

// Approximate coordinates of Dakar and surroundings.
export const ZONES: Zone[] = [
  { id: "plateau", name: "Plateau", lat: 14.6928, lng: -17.4467 },
  { id: "medina", name: "Médina", lat: 14.688, lng: -17.452 },
  { id: "fann", name: "Fann", lat: 14.693, lng: -17.464 },
  { id: "point-e", name: "Point E", lat: 14.699, lng: -17.462 },
  { id: "mermoz", name: "Mermoz", lat: 14.704, lng: -17.465 },
  { id: "sacre-coeur", name: "Sacré-Cœur", lat: 14.716, lng: -17.47 },
  { id: "liberte-6", name: "Liberté 6", lat: 14.717, lng: -17.464 },
  { id: "ouakam", name: "Ouakam", lat: 14.723, lng: -17.487 },
  { id: "ngor", name: "Ngor", lat: 14.752, lng: -17.51 },
  { id: "almadies", name: "Almadies", lat: 14.745, lng: -17.5135 },
  { id: "yoff", name: "Yoff", lat: 14.76, lng: -17.49 },
  { id: "parcelles", name: "Parcelles Assainies", lat: 14.77, lng: -17.43 },
  { id: "pikine", name: "Pikine", lat: 14.755, lng: -17.395 },
  { id: "guediawaye", name: "Guédiawaye", lat: 14.78, lng: -17.39 },
  { id: "keur-massar", name: "Keur Massar", lat: 14.785, lng: -17.33 },
  { id: "rufisque", name: "Rufisque", lat: 14.716, lng: -17.267 },
  { id: "aibd", name: "Aéroport AIBD", lat: 14.67, lng: -17.073 },
];

export const PAYMENT_METHODS = [
  { value: "cash", label: "Espèces" },
  { value: "wave", label: "Wave" },
  { value: "orange_money", label: "Orange Money" },
] as const;
export const PAYMENT_METHOD_VALUES: string[] = PAYMENT_METHODS.map((m) => m.value);
export const PAYMENT_LABELS: Record<string, string> = Object.fromEntries(
  PAYMENT_METHODS.map((m) => [m.value, m.label]),
);

export const RIDE_STATUS_LABELS: Record<string, string> = {
  searching: "Recherche",
  accepted: "Chauffeur en route",
  in_progress: "En cours",
  completed: "Terminée",
  cancelled: "Annulée",
  no_driver: "Aucun chauffeur",
};

export const RIDE_STATUS_STYLES: Record<string, string> = {
  searching: "bg-amber-100 text-amber-800",
  accepted: "bg-sky-100 text-sky-800",
  in_progress: "bg-emerald-100 text-emerald-800",
  completed: "bg-slate-200 text-slate-700",
  cancelled: "bg-red-100 text-red-700",
  no_driver: "bg-red-100 text-red-700",
};

export type PricingConfig = {
  baseFare: number;
  perKm: number;
  perMinute: number;
  minimumFare: number;
  commissionPercent: number;
};

export const DEFAULT_PRICING: PricingConfig = {
  baseFare: 500,
  perKm: 300,
  perMinute: 50,
  minimumFare: 1000,
  commissionPercent: 15,
};

export const PRICING_LABELS: Record<keyof PricingConfig, string> = {
  baseFare: "Prise en charge (FCFA)",
  perKm: "Prix par km (FCFA)",
  perMinute: "Prix par minute (FCFA)",
  minimumFare: "Course minimum (FCFA)",
  commissionPercent: "Commission Texi-Man (%)",
};

const ROAD_FACTOR = 1.3; // straight-line distance -> estimated road distance
const AVG_SPEED_KMH = 25; // average city speed in Dakar

export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function roundFare(value: number): number {
  return Math.round(value / 25) * 25;
}

export function estimateTrip(from: LatLng, to: LatLng, pricing: PricingConfig) {
  const distanceKm = Math.max(0.5, Math.round(haversineKm(from, to) * ROAD_FACTOR * 10) / 10);
  const durationMin = Math.max(3, Math.round((distanceKm / AVG_SPEED_KMH) * 60));
  const raw = pricing.baseFare + pricing.perKm * distanceKm + pricing.perMinute * durationMin;
  return { distanceKm, durationMin, fareFcfa: roundFare(Math.max(pricing.minimumFare, raw)) };
}

export function formatFcfa(amount: number): string {
  return `${Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")} FCFA`;
}
