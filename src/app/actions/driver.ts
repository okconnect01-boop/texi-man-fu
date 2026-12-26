"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { driverProfiles, vehicles } from "@/db/schema";
import type { ActionResult } from "@/lib/action-types";
import { logAudit } from "@/lib/audit";
import { requireRole } from "@/lib/auth";

export type ProfileState = { error?: string; ok?: boolean } | undefined;

export async function saveDriverProfileAction(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const user = await requireRole(["driver"]);
  const licenseNumber = String(formData.get("licenseNumber") ?? "").trim().toUpperCase();
  const idNumber = String(formData.get("idNumber") ?? "").trim().toUpperCase();
  const insuranceNumber = String(formData.get("insuranceNumber") ?? "").trim().toUpperCase();
  const vehicleIdRaw = String(formData.get("vehicleId") ?? "");

  if (!licenseNumber || !idNumber || !insuranceNumber) {
    return { error: "Numéro de permis, de CNI et d'assurance obligatoires." };
  }
  if (licenseNumber.length > 40 || idNumber.length > 40 || insuranceNumber.length > 40) {
    return { error: "Les numéros ne doivent pas dépasser 40 caractères." };
  }

  let vehicleId: number | null = null;
  if (vehicleIdRaw) {
    const id = Number(vehicleIdRaw);
    if (!Number.isInteger(id)) return { error: "Véhicule invalide." };
    const [v] = await db
      .select({ id: vehicles.id })
      .from(vehicles)
      .where(and(eq(vehicles.id, id), eq(vehicles.userId, user.id)))
      .limit(1);
    if (!v) return { error: "Véhicule invalide." };
    vehicleId = v.id;
  }

  await db
    .insert(driverProfiles)
    .values({ userId: user.id, licenseNumber, idNumber, insuranceNumber, vehicleId })
    .onConflictDoUpdate({
      target: driverProfiles.userId,
      set: { licenseNumber, idNumber, insuranceNumber, vehicleId },
    });

  await logAudit(user.id, "driver.profile_update");
  revalidatePath("/driver");
  revalidatePath("/driver/profile");
  return { ok: true };
}

export async function toggleOnlineAction(online: boolean): Promise<ActionResult> {
  const user = await requireRole(["driver"]);
  const [profile] = await db
    .select()
    .from(driverProfiles)
    .where(eq(driverProfiles.userId, user.id))
    .limit(1);
  if (!profile) return { ok: false, error: "Complétez d'abord votre profil chauffeur." };

  if (online) {
    if (profile.verificationStatus !== "approved") {
      return { ok: false, error: "Votre compte doit être validé par l'administration." };
    }
    if (!profile.vehicleId) return { ok: false, error: "Associez un véhicule à votre profil." };
    if (profile.lat === null || profile.lng === null) {
      return { ok: false, error: "Indiquez votre position avant de passer en ligne." };
    }
  }

  await db.update(driverProfiles).set({ isOnline: online }).where(eq(driverProfiles.userId, user.id));
  revalidatePath("/driver");
  return { ok: true, message: online ? "Vous êtes en ligne." : "Vous êtes hors ligne." };
}
