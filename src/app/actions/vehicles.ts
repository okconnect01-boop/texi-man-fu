"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { vehicles } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { VEHICLE_STATUSES, type VehicleStatus } from "@/lib/vehicle-constants";

export type VehicleFormState =
  | { error?: string; values?: Record<string, string> }
  | undefined;

type ParsedVehicle = {
  unitNumber: string;
  plate: string;
  make: string;
  model: string;
  year: number;
  city: string;
  driverName: string | null;
  status: VehicleStatus;
  notes: string | null;
};

function parseVehicle(formData: FormData): { data?: ParsedVehicle; error?: string; values: Record<string, string> } {
  const get = (key: string) => String(formData.get(key) ?? "").trim();
  const values = {
    unitNumber: get("unitNumber"),
    plate: get("plate"),
    make: get("make"),
    model: get("model"),
    year: get("year"),
    city: get("city"),
    driverName: get("driverName"),
    status: get("status"),
    notes: get("notes"),
  };

  const required = ["unitNumber", "plate", "make", "model", "year", "city"] as const;
  if (required.some((k) => !values[k])) {
    return { error: "Le numéro d'unité, la plaque, la marque, le modèle, l'année et la ville sont obligatoires.", values };
  }
  if (values.unitNumber.length > 20) return { error: "Le numéro d'unité ne doit pas dépasser 20 caractères.", values };
  if (values.plate.length > 15) return { error: "La plaque ne doit pas dépasser 15 caractères.", values };
  if (values.make.length > 60 || values.model.length > 60) {
    return { error: "La marque et le modèle ne doivent pas dépasser 60 caractères.", values };
  }
  if (values.city.length > 80) return { error: "La ville ne doit pas dépasser 80 caractères.", values };
  if (values.driverName.length > 120) return { error: "Le nom du chauffeur ne doit pas dépasser 120 caractères.", values };

  const year = Number(values.year);
  const maxYear = new Date().getFullYear() + 1;
  if (!Number.isInteger(year) || year < 1980 || year > maxYear) {
    return { error: `L'année doit être comprise entre 1980 et ${maxYear}.`, values };
  }

  if (!(VEHICLE_STATUSES as readonly string[]).includes(values.status)) {
    return { error: "Veuillez choisir un statut valide.", values };
  }

  return {
    values,
    data: {
      unitNumber: values.unitNumber,
      plate: values.plate.toUpperCase(),
      make: values.make,
      model: values.model,
      year,
      city: values.city,
      driverName: values.driverName || null,
      status: values.status as VehicleStatus,
      notes: values.notes || null,
    },
  };
}

export async function createVehicleAction(
  _prev: VehicleFormState,
  formData: FormData,
): Promise<VehicleFormState> {
  const user = await requireRole(["driver", "admin"]);
  const parsed = parseVehicle(formData);
  if (!parsed.data) return { error: parsed.error, values: parsed.values };

  const [created] = await db
    .insert(vehicles)
    .values({ ...parsed.data, userId: user.id })
    .returning({ id: vehicles.id });
  await logAudit(user.id, "vehicle.create", `vehicle=${created.id}`);
  revalidatePath("/vehicles");
  redirect("/vehicles");
}

export async function updateVehicleAction(
  id: number,
  _prev: VehicleFormState,
  formData: FormData,
): Promise<VehicleFormState> {
  const user = await requireRole(["driver", "admin"]);
  const parsed = parseVehicle(formData);
  if (!parsed.data) return { error: parsed.error, values: parsed.values };

  const [updated] = await db
    .update(vehicles)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(and(eq(vehicles.id, id), eq(vehicles.userId, user.id)))
    .returning({ id: vehicles.id });

  if (!updated) return { error: "Véhicule introuvable.", values: parsed.values };

  revalidatePath("/vehicles");
  redirect("/vehicles");
}

export async function deleteVehicleAction(id: number): Promise<void> {
  const user = await requireRole(["driver", "admin"]);
  await db.delete(vehicles).where(and(eq(vehicles.id, id), eq(vehicles.userId, user.id)));
  await logAudit(user.id, "vehicle.delete", `vehicle=${id}`);
  revalidatePath("/vehicles");
  redirect("/vehicles");
}
