import { and, eq, gt, inArray, isNotNull, lt, notInArray, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { driverProfiles, pricingSettings, rideOffers, rides, users } from "@/db/schema";
import { DEFAULT_PRICING, haversineKm, type PricingConfig } from "@/lib/geo";

export const OFFER_TTL_MS = 30_000; // a driver has 30 s to answer an offer
const SEARCH_TIMEOUT_MS = 5 * 60_000; // give up after 5 minutes without a driver
const MAX_RADIUS_KM = 20; // only drivers within 20 km of the pickup
const LOCATION_FRESH_MS = 5 * 60_000; // driver GPS must have been seen in the last 5 minutes

export async function getPricing(): Promise<PricingConfig> {
  const [row] = await db
    .select({
      baseFare: pricingSettings.baseFare,
      perKm: pricingSettings.perKm,
      perMinute: pricingSettings.perMinute,
      minimumFare: pricingSettings.minimumFare,
      commissionPercent: pricingSettings.commissionPercent,
    })
    .from(pricingSettings)
    .where(eq(pricingSettings.id, 1))
    .limit(1);
  if (row) return row;

  await db.insert(pricingSettings).values({ id: 1, ...DEFAULT_PRICING }).onConflictDoNothing();
  return DEFAULT_PRICING;
}

/** Tries to dispatch every ride that is still searching for a driver. */
export async function dispatchPending(): Promise<void> {
  const searching = await db.select({ id: rides.id }).from(rides).where(eq(rides.status, "searching"));
  for (const r of searching) {
    await dispatchRide(r.id);
  }
}

/**
 * Nearest-driver dispatch: offers the ride to the closest eligible driver
 * (approved, online, recent GPS, not busy, not already asked). Expired offers
 * move on to the next nearest driver on the next poll.
 */
export async function dispatchRide(rideId: number): Promise<void> {
  const [ride] = await db.select().from(rides).where(eq(rides.id, rideId)).limit(1);
  if (!ride || ride.status !== "searching") return;

  await db
    .update(rideOffers)
    .set({ status: "expired" })
    .where(
      and(
        eq(rideOffers.rideId, rideId),
        eq(rideOffers.status, "offered"),
        lt(rideOffers.createdAt, new Date(Date.now() - OFFER_TTL_MS)),
      ),
    );

  const [pending] = await db
    .select({ id: rideOffers.id })
    .from(rideOffers)
    .where(and(eq(rideOffers.rideId, rideId), eq(rideOffers.status, "offered")))
    .limit(1);
  if (pending) return;

  if (Date.now() - ride.createdAt.getTime() > SEARCH_TIMEOUT_MS) {
    await db
      .update(rides)
      .set({ status: "no_driver", updatedAt: new Date() })
      .where(and(eq(rides.id, rideId), eq(rides.status, "searching")));
    return;
  }

  const contacted = await db
    .select({ driverId: rideOffers.driverId })
    .from(rideOffers)
    .where(eq(rideOffers.rideId, rideId));
  const busy = await db
    .select({ driverId: rides.driverId })
    .from(rides)
    .where(inArray(rides.status, ["accepted", "in_progress"]));
  const excluded = [...contacted.map((c) => c.driverId), ...busy.map((b) => b.driverId)].filter(
    (x): x is number => x !== null,
  );

  const conditions: SQL[] = [
    eq(driverProfiles.verificationStatus, "approved"),
    eq(driverProfiles.isOnline, true),
    isNotNull(driverProfiles.lat),
    isNotNull(driverProfiles.lng),
    gt(driverProfiles.locationUpdatedAt, new Date(Date.now() - LOCATION_FRESH_MS)),
    eq(users.blocked, false),
  ];
  if (excluded.length > 0) conditions.push(notInArray(driverProfiles.userId, excluded));

  const candidates = await db
    .select({ userId: driverProfiles.userId, lat: driverProfiles.lat, lng: driverProfiles.lng })
    .from(driverProfiles)
    .innerJoin(users, eq(users.id, driverProfiles.userId))
    .where(and(...conditions));

  let best: { userId: number; distanceKm: number } | null = null;
  for (const c of candidates) {
    if (c.lat === null || c.lng === null) continue;
    const d = haversineKm({ lat: c.lat, lng: c.lng }, { lat: ride.pickupLat, lng: ride.pickupLng });
    if (d <= MAX_RADIUS_KM && (!best || d < best.distanceKm)) {
      best = { userId: c.userId, distanceKm: d };
    }
  }
  if (!best) return; // nobody nearby yet: retry on the next poll

  await db.insert(rideOffers).values({
    rideId,
    driverId: best.userId,
    distanceKm: Math.round(best.distanceKm * 100) / 100,
    status: "offered",
  });
}

/** Atomically assigns the ride to the driver who holds a valid offer. Throws a user-facing error otherwise. */
export async function acceptRideOffer(rideId: number, driverId: number): Promise<void> {
  await db.transaction(async (tx) => {
    const [offer] = await tx
      .update(rideOffers)
      .set({ status: "accepted" })
      .where(
        and(
          eq(rideOffers.rideId, rideId),
          eq(rideOffers.driverId, driverId),
          eq(rideOffers.status, "offered"),
          gt(rideOffers.createdAt, new Date(Date.now() - OFFER_TTL_MS)),
        ),
      )
      .returning({ id: rideOffers.id });
    if (!offer) throw new Error("Cette demande a expiré ou n'est plus disponible.");

    const [ride] = await tx
      .update(rides)
      .set({ driverId, status: "accepted", acceptedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(rides.id, rideId), eq(rides.status, "searching")))
      .returning({ id: rides.id });
    if (!ride) throw new Error("Cette course a déjà été prise ou annulée.");
  });

  await db
    .update(rideOffers)
    .set({ status: "expired" })
    .where(and(eq(rideOffers.rideId, rideId), eq(rideOffers.status, "offered")));
}
