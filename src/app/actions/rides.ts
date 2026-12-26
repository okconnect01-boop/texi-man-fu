"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { driverProfiles, payments, rideOffers, rides, ratings } from "@/db/schema";
import type { ActionResult } from "@/lib/action-types";
import { logAudit } from "@/lib/audit";
import { requireRole } from "@/lib/auth";
import { acceptRideOffer, dispatchRide, getPricing } from "@/lib/dispatch";
import { PAYMENT_METHOD_VALUES, ZONES, estimateTrip } from "@/lib/geo";

export type RideFormState = { error?: string } | undefined;
export type RateState = { error?: string; ok?: boolean } | undefined;
export type EstimateResult =
  | { ok: true; distanceKm: number; durationMin: number; fareFcfa: number }
  | { ok: false; error: string };

const zoneById = (id: string) => ZONES.find((z) => z.id === id);
const ACTIVE = ["searching", "accepted", "in_progress"];

function refreshRide(rideId: number) {
  revalidatePath("/rides");
  revalidatePath(`/rides/${rideId}`);
  revalidatePath("/driver");
  revalidatePath("/admin/rides");
}

export async function estimateRideAction(pickupId: string, dropoffId: string): Promise<EstimateResult> {
  await requireRole(["client"]);
  const from = zoneById(pickupId);
  const to = zoneById(dropoffId);
  if (!from || !to) return { ok: false, error: "Zone inconnue." };
  if (from.id === to.id) return { ok: false, error: "Le départ et la destination doivent être différents." };

  const pricing = await getPricing();
  return { ok: true, ...estimateTrip(from, to, pricing) };
}

export async function requestRideAction(_prev: RideFormState, formData: FormData): Promise<RideFormState> {
  const user = await requireRole(["client"]);
  const from = zoneById(String(formData.get("pickup") ?? ""));
  const to = zoneById(String(formData.get("dropoff") ?? ""));
  const method = String(formData.get("paymentMethod") ?? "");

  if (!from || !to) return { error: "Choisissez un point de départ et une destination." };
  if (from.id === to.id) return { error: "Le départ et la destination doivent être différents." };
  if (!PAYMENT_METHOD_VALUES.includes(method)) return { error: "Mode de paiement invalide." };

  const [active] = await db
    .select({ id: rides.id })
    .from(rides)
    .where(and(eq(rides.clientId, user.id), inArray(rides.status, ACTIVE)))
    .limit(1);
  if (active) return { error: "Vous avez déjà une course en cours." };

  const trip = estimateTrip(from, to, await getPricing());
  const [ride] = await db
    .insert(rides)
    .values({
      clientId: user.id,
      pickupName: from.name,
      pickupLat: from.lat,
      pickupLng: from.lng,
      dropoffName: to.name,
      dropoffLat: to.lat,
      dropoffLng: to.lng,
      distanceKm: trip.distanceKm,
      durationMin: trip.durationMin,
      fareFcfa: trip.fareFcfa,
      paymentMethod: method,
      status: "searching",
    })
    .returning({ id: rides.id });

  await dispatchRide(ride.id);
  await logAudit(user.id, "ride.request", `ride=${ride.id} fare=${trip.fareFcfa}`);
  refreshRide(ride.id);
  redirect(`/rides/${ride.id}`);
}

export async function cancelRideAction(rideId: number): Promise<ActionResult> {
  const user = await requireRole(["client", "driver", "admin"]);
  const [ride] = await db.select().from(rides).where(eq(rides.id, rideId)).limit(1);
  if (!ride) return { ok: false, error: "Course introuvable." };

  const isClient = ride.clientId === user.id;
  const isDriver = ride.driverId === user.id;
  if (!isClient && !isDriver && user.role !== "admin") return { ok: false, error: "Accès refusé." };

  const cancellable = ["searching", "accepted"];
  if (!cancellable.includes(ride.status)) {
    return { ok: false, error: "Cette course ne peut plus être annulée." };
  }

  const by = user.role === "admin" ? "admin" : isClient ? "client" : "driver";
  await db
    .update(rides)
    .set({ status: "cancelled", cancelledBy: by, cancelledAt: new Date(), updatedAt: new Date() })
    .where(and(eq(rides.id, rideId), inArray(rides.status, cancellable)));
  await db
    .update(rideOffers)
    .set({ status: "expired" })
    .where(and(eq(rideOffers.rideId, rideId), eq(rideOffers.status, "offered")));

  await logAudit(user.id, "ride.cancel", `ride=${rideId} by=${by}`);
  refreshRide(rideId);
  return { ok: true, message: "Course annulée." };
}

export async function rateRideAction(rideId: number, _prev: RateState, formData: FormData): Promise<RateState> {
  const user = await requireRole(["client", "driver"]);
  const [ride] = await db.select().from(rides).where(eq(rides.id, rideId)).limit(1);
  if (!ride) return { error: "Course introuvable." };
  if (ride.status !== "completed") return { error: "La course doit être terminée pour être notée." };

  let toUserId: number | null = null;
  if (ride.clientId === user.id) toUserId = ride.driverId;
  else if (ride.driverId === user.id) toUserId = ride.clientId;
  if (!toUserId) return { error: "Accès refusé." };

  const stars = Number(formData.get("stars"));
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) return { error: "Choisissez une note de 1 à 5." };
  const comment = String(formData.get("comment") ?? "").trim().slice(0, 500) || null;

  const [existing] = await db
    .select({ id: ratings.id })
    .from(ratings)
    .where(and(eq(ratings.rideId, rideId), eq(ratings.fromUserId, user.id)))
    .limit(1);
  if (existing) return { error: "Vous avez déjà noté cette course." };

  await db.insert(ratings).values({ rideId, fromUserId: user.id, toUserId, stars, comment });
  refreshRide(rideId);
  return { ok: true };
}

// ----- Driver actions -----

export async function driverAcceptOfferAction(rideId: number): Promise<ActionResult> {
  const user = await requireRole(["driver"]);
  const [profile] = await db
    .select({ status: driverProfiles.verificationStatus, online: driverProfiles.isOnline })
    .from(driverProfiles)
    .where(eq(driverProfiles.userId, user.id))
    .limit(1);
  if (!profile || profile.status !== "approved") return { ok: false, error: "Compte non validé." };

  try {
    await acceptRideOffer(rideId, user.id);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Impossible d'accepter la course." };
  }
  await logAudit(user.id, "ride.accept", `ride=${rideId}`);
  refreshRide(rideId);
  return { ok: true, message: "Course acceptée. Rendez-vous au point de départ." };
}

export async function driverDeclineOfferAction(rideId: number): Promise<ActionResult> {
  const user = await requireRole(["driver"]);
  await db
    .update(rideOffers)
    .set({ status: "declined" })
    .where(
      and(eq(rideOffers.rideId, rideId), eq(rideOffers.driverId, user.id), eq(rideOffers.status, "offered")),
    );
  await dispatchRide(rideId); // pass the request to the next nearest driver
  refreshRide(rideId);
  return { ok: true, message: "Demande refusée." };
}

export async function driverStartRideAction(rideId: number): Promise<ActionResult> {
  const user = await requireRole(["driver"]);
  const [ride] = await db
    .update(rides)
    .set({ status: "in_progress", startedAt: new Date(), updatedAt: new Date() })
    .where(and(eq(rides.id, rideId), eq(rides.driverId, user.id), eq(rides.status, "accepted")))
    .returning({ id: rides.id });
  if (!ride) return { ok: false, error: "Impossible de démarrer cette course." };

  await logAudit(user.id, "ride.start", `ride=${rideId}`);
  refreshRide(rideId);
  return { ok: true, message: "Course démarrée." };
}

export async function driverCompleteRideAction(rideId: number): Promise<ActionResult> {
  const user = await requireRole(["driver"]);
  const pricing = await getPricing();

  try {
    await db.transaction(async (tx) => {
      const [ride] = await tx
        .update(rides)
        .set({ status: "completed", completedAt: new Date(), updatedAt: new Date() })
        .where(and(eq(rides.id, rideId), eq(rides.driverId, user.id), eq(rides.status, "in_progress")))
        .returning();
      if (!ride) throw new Error("Impossible de terminer cette course.");

      const commission = Math.round((ride.fareFcfa * pricing.commissionPercent) / 100);
      await tx.insert(payments).values({
        rideId,
        clientId: ride.clientId,
        driverId: user.id,
        amountFcfa: ride.fareFcfa,
        commissionFcfa: commission,
        driverEarningFcfa: ride.fareFcfa - commission,
        method: ride.paymentMethod,
        status: "paid",
      });
    });
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Erreur lors de la clôture." };
  }

  await logAudit(user.id, "ride.complete", `ride=${rideId}`);
  refreshRide(rideId);
  return { ok: true, message: "Course terminée, paiement enregistré." };
}
