"use server";

import { revalidatePath } from "next/cache";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { driverProfiles, pricingSettings, rideOffers, rides, sessions, users, vehicles } from "@/db/schema";
import { logAudit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth";
import { PRICING_LABELS, type PricingConfig } from "@/lib/geo";

export type PricingState = { error?: string; ok?: boolean } | undefined;

const ROLES = ["client", "driver", "admin"];

export async function setUserRoleAction(userId: number, formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const role = String(formData.get("role") ?? "");
  if (!ROLES.includes(role) || userId === admin.id) return;

  await db.update(users).set({ role }).where(eq(users.id, userId));
  await logAudit(admin.id, "user.role_change", `user=${userId} role=${role}`);
  revalidatePath("/admin/users");
}

export async function toggleBlockUserAction(userId: number): Promise<void> {
  const admin = await requireAdmin();
  if (userId === admin.id) return;

  const [target] = await db.select({ blocked: users.blocked }).from(users).where(eq(users.id, userId)).limit(1);
  if (!target) return;

  const blocked = !target.blocked;
  await db.update(users).set({ blocked }).where(eq(users.id, userId));
  if (blocked) {
    await db.delete(sessions).where(eq(sessions.userId, userId)); // sign the user out everywhere
    await db.update(driverProfiles).set({ isOnline: false }).where(eq(driverProfiles.userId, userId));
  }
  await logAudit(admin.id, blocked ? "user.block" : "user.unblock", `user=${userId}`);
  revalidatePath("/admin/users");
  revalidatePath("/admin/drivers");
}

export async function deleteUserAction(userId: number): Promise<void> {
  const admin = await requireAdmin();
  if (userId === admin.id) return;

  await logAudit(admin.id, "user.delete", `user=${userId}`);
  await db.delete(users).where(eq(users.id, userId)); // cascades to vehicles, sessions, profile
  revalidatePath("/admin");
  revalidatePath("/admin/users");
  revalidatePath("/admin/drivers");
}

export async function setDriverVerificationAction(userId: number, formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const status = String(formData.get("status") ?? "");
  if (!["pending", "approved", "rejected"].includes(status)) return;

  await db
    .update(driverProfiles)
    .set({ verificationStatus: status, isOnline: status === "approved" ? undefined : false })
    .where(eq(driverProfiles.userId, userId));
  await logAudit(admin.id, "driver.verification", `user=${userId} status=${status}`);
  revalidatePath("/admin/drivers");
  revalidatePath("/driver");
}

export async function deleteAnyVehicleAction(vehicleId: number): Promise<void> {
  const admin = await requireAdmin();
  await db.delete(vehicles).where(eq(vehicles.id, vehicleId));
  await logAudit(admin.id, "vehicle.delete", `vehicle=${vehicleId}`);
  revalidatePath("/admin/vehicles");
  revalidatePath("/vehicles");
}

export async function adminCancelRideAction(rideId: number): Promise<void> {
  const admin = await requireAdmin();
  const cancellable = ["searching", "accepted"];
  await db
    .update(rides)
    .set({ status: "cancelled", cancelledBy: "admin", cancelledAt: new Date(), updatedAt: new Date() })
    .where(and(eq(rides.id, rideId), inArray(rides.status, cancellable)));
  await db
    .update(rideOffers)
    .set({ status: "expired" })
    .where(and(eq(rideOffers.rideId, rideId), eq(rideOffers.status, "offered")));
  await logAudit(admin.id, "ride.admin_cancel", `ride=${rideId}`);
  revalidatePath("/admin/rides");
  revalidatePath(`/rides/${rideId}`);
}

export async function updatePricingAction(_prev: PricingState, formData: FormData): Promise<PricingState> {
  const admin = await requireAdmin();
  const keys = Object.keys(PRICING_LABELS) as (keyof PricingConfig)[];
  const values = {} as PricingConfig;

  for (const key of keys) {
    const n = Number(formData.get(key));
    if (!Number.isInteger(n) || n < 0) return { error: `Valeur invalide : ${PRICING_LABELS[key]}.` };
    values[key] = n;
  }
  if (values.commissionPercent > 50) return { error: "La commission ne peut pas dépasser 50 %." };
  if (values.minimumFare < 0) return { error: "Le minimum doit être positif." };

  await db
    .insert(pricingSettings)
    .values({ id: 1, ...values })
    .onConflictDoUpdate({ target: pricingSettings.id, set: { ...values, updatedAt: new Date() } });

  await logAudit(admin.id, "pricing.update", JSON.stringify(values));
  revalidatePath("/admin/pricing");
  return { ok: true };
}
