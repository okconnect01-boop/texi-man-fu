export const VEHICLE_STATUSES = ["active", "on_trip", "maintenance", "retired"] as const;
export type VehicleStatus = (typeof VEHICLE_STATUSES)[number];

export const STATUS_LABELS: Record<VehicleStatus, string> = {
  active: "Disponible",
  on_trip: "En course",
  maintenance: "Maintenance",
  retired: "Retiré",
};

export const STATUS_STYLES: Record<VehicleStatus, string> = {
  active: "bg-emerald-100 text-emerald-800",
  on_trip: "bg-sky-100 text-sky-800",
  maintenance: "bg-amber-100 text-amber-800",
  retired: "bg-slate-200 text-slate-700",
};

export const SN_CITIES = [
  "Dakar",
  "Pikine",
  "Guédiawaye",
  "Rufisque",
  "Keur Massar",
  "Diamniadio",
  "Thiès",
  "Mbour",
  "Saint-Louis",
  "Kaolack",
  "Ziguinchor",
  "Touba",
];
