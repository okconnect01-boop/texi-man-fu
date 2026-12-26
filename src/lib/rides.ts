import { and, eq, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { driverProfiles, payments, ratings, rides, users, vehicles } from "@/db/schema";
import type { CurrentUser, Role } from "@/lib/auth";

export type RideView = {
  id: number;
  status: string;
  pickup: { name: string; lat: number; lng: number };
  dropoff: { name: string; lat: number; lng: number };
  distanceKm: number;
  durationMin: number;
  fareFcfa: number;
  paymentMethod: string;
  createdAt: string;
  completedAt: string | null;
  clientName: string;
  viewerRole: Role;
  viewerIsClient: boolean;
  viewerIsDriver: boolean;
  canCancel: boolean;
  driver: {
    name: string;
    rating: number | null;
    lat: number | null;
    lng: number | null;
    vehicle: string | null;
    plate: string | null;
  } | null;
  payment: {
    amountFcfa: number;
    method: string;
    status: string;
    commissionFcfa: number | null; // only visible to the driver and admins
    driverEarningFcfa: number | null; // only visible to the driver and admins
  } | null;
  myRating: { stars: number; comment: string | null } | null;
};

/** Loads a ride as seen by a given user. Returns null when the user is not a party to the ride. */
export async function loadRideView(rideId: number, user: CurrentUser): Promise<RideView | null> {
  const clientUser = alias(users, "client_user");
  const driverUser = alias(users, "driver_user");

  const [row] = await db
    .select({
      ride: rides,
      clientName: clientUser.name,
      driverName: driverUser.name,
      driverLat: driverProfiles.lat,
      driverLng: driverProfiles.lng,
      vehicleMake: vehicles.make,
      vehicleModel: vehicles.model,
      vehiclePlate: vehicles.plate,
    })
    .from(rides)
    .innerJoin(clientUser, eq(clientUser.id, rides.clientId))
    .leftJoin(driverUser, eq(driverUser.id, rides.driverId))
    .leftJoin(driverProfiles, eq(driverProfiles.userId, rides.driverId))
    .leftJoin(vehicles, eq(vehicles.id, driverProfiles.vehicleId))
    .where(eq(rides.id, rideId))
    .limit(1);

  if (!row) return null;
  const { ride } = row;
  const viewerIsClient = ride.clientId === user.id;
  const viewerIsDriver = ride.driverId === user.id;
  if (!(user.role === "admin" || viewerIsClient || viewerIsDriver)) return null;

  let driver: RideView["driver"] = null;
  if (ride.driverId && row.driverName) {
    const [agg] = await db
      .select({ avg: sql<number | null>`avg(${ratings.stars})::float` })
      .from(ratings)
      .where(eq(ratings.toUserId, ride.driverId));
    driver = {
      name: row.driverName,
      rating: agg?.avg ?? null,
      lat: row.driverLat,
      lng: row.driverLng,
      vehicle: row.vehicleMake ? `${row.vehicleMake} ${row.vehicleModel}` : null,
      plate: row.vehiclePlate ?? null,
    };
  }

  const [mine] = await db
    .select({ stars: ratings.stars, comment: ratings.comment })
    .from(ratings)
    .where(and(eq(ratings.rideId, rideId), eq(ratings.fromUserId, user.id)))
    .limit(1);

  const [pay] = await db.select().from(payments).where(eq(payments.rideId, rideId)).limit(1);
  const seesFinance = user.role === "admin" || viewerIsDriver;

  return {
    id: ride.id,
    status: ride.status,
    pickup: { name: ride.pickupName, lat: ride.pickupLat, lng: ride.pickupLng },
    dropoff: { name: ride.dropoffName, lat: ride.dropoffLat, lng: ride.dropoffLng },
    distanceKm: ride.distanceKm,
    durationMin: ride.durationMin,
    fareFcfa: ride.fareFcfa,
    paymentMethod: ride.paymentMethod,
    createdAt: ride.createdAt.toISOString(),
    completedAt: ride.completedAt ? ride.completedAt.toISOString() : null,
    clientName: row.clientName,
    viewerRole: user.role,
    viewerIsClient,
    viewerIsDriver,
    canCancel:
      (ride.status === "searching" || ride.status === "accepted") &&
      (viewerIsClient || viewerIsDriver || user.role === "admin"),
    driver,
    payment: pay
      ? {
          amountFcfa: pay.amountFcfa,
          method: pay.method,
          status: pay.status,
          commissionFcfa: seesFinance ? pay.commissionFcfa : null,
          driverEarningFcfa: seesFinance ? pay.driverEarningFcfa : null,
        }
      : null,
    myRating: mine ?? null,
  };
}
