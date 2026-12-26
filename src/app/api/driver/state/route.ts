import { and, count, desc, eq, gte, gt, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { driverProfiles, payments, ratings, rideOffers, rides, users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { dispatchPending, OFFER_TTL_MS } from "@/lib/dispatch";
import { loadRideView } from "@/lib/rides";

export const dynamic = "force-dynamic";

/** Driver dashboard state: profile, incoming offers, active ride and earnings. Polled every 3 s. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "driver") {
    return Response.json({ error: "Accès refusé" }, { status: 403 });
  }

  await dispatchPending();

  const [profile] = await db
    .select({
      verificationStatus: driverProfiles.verificationStatus,
      isOnline: driverProfiles.isOnline,
      lat: driverProfiles.lat,
      lng: driverProfiles.lng,
      vehicleId: driverProfiles.vehicleId,
      licenseNumber: driverProfiles.licenseNumber,
      idNumber: driverProfiles.idNumber,
      insuranceNumber: driverProfiles.insuranceNumber,
    })
    .from(driverProfiles)
    .where(eq(driverProfiles.userId, user.id))
    .limit(1);

  if (!profile) {
    return Response.json({ profile: null, offers: [], activeRide: null, stats: null });
  }

  const offers = await db
    .select({
      rideId: rideOffers.rideId,
      distanceKm: rideOffers.distanceKm,
      createdAt: rideOffers.createdAt,
      pickupName: rides.pickupName,
      dropoffName: rides.dropoffName,
      pickupLat: rides.pickupLat,
      pickupLng: rides.pickupLng,
      dropoffLat: rides.dropoffLat,
      dropoffLng: rides.dropoffLng,
      fareFcfa: rides.fareFcfa,
      tripKm: rides.distanceKm,
      durationMin: rides.durationMin,
      paymentMethod: rides.paymentMethod,
      clientName: users.name,
    })
    .from(rideOffers)
    .innerJoin(rides, eq(rides.id, rideOffers.rideId))
    .innerJoin(users, eq(users.id, rides.clientId))
    .where(
      and(
        eq(rideOffers.driverId, user.id),
        eq(rideOffers.status, "offered"),
        eq(rides.status, "searching"),
        gt(rideOffers.createdAt, new Date(Date.now() - OFFER_TTL_MS)),
      ),
    )
    .orderBy(desc(rideOffers.createdAt));

  const [active] = await db
    .select({ id: rides.id })
    .from(rides)
    .where(and(eq(rides.driverId, user.id), inArray(rides.status, ["accepted", "in_progress"])))
    .limit(1);
  const activeRide = active ? await loadRideView(active.id, user) : null;

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [today] = await db
    .select({
      total: sql<number>`coalesce(sum(${payments.driverEarningFcfa}),0)::int`,
      rides: count(),
    })
    .from(payments)
    .where(and(eq(payments.driverId, user.id), gte(payments.createdAt, startOfDay)));

  const [all] = await db
    .select({
      total: sql<number>`coalesce(sum(${payments.driverEarningFcfa}),0)::int`,
      rides: count(),
    })
    .from(payments)
    .where(eq(payments.driverId, user.id));

  const [rating] = await db
    .select({ avg: sql<number | null>`avg(${ratings.stars})::float` })
    .from(ratings)
    .where(eq(ratings.toUserId, user.id));

  return Response.json({
    profile: {
      verificationStatus: profile.verificationStatus,
      isOnline: profile.isOnline,
      lat: profile.lat,
      lng: profile.lng,
      hasVehicle: profile.vehicleId !== null,
      licenseNumber: profile.licenseNumber,
      idNumber: profile.idNumber,
      insuranceNumber: profile.insuranceNumber,
    },
    offers: offers.map((o) => ({ ...o, createdAt: o.createdAt.toISOString() })),
    activeRide,
    stats: {
      todayEarnings: today.total,
      todayRides: today.rides,
      totalEarnings: all.total,
      totalRides: all.rides,
      rating: rating?.avg ?? null,
    },
  });
}
