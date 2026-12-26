import {
  boolean,
  doublePrecision,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

const ts = (name: string) => timestamp(name, { withTimezone: true });

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
  phone: varchar("phone", { length: 25 }),
  passwordHash: text("password_hash").notNull(),
  role: varchar("role", { length: 20 }).notNull().default("client"), // client | driver | admin
  blocked: boolean("blocked").notNull().default(false),
  createdAt: ts("created_at").defaultNow().notNull(),
});

export const sessions = pgTable("sessions", {
  id: varchar("id", { length: 128 }).primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: ts("expires_at").notNull(),
  createdAt: ts("created_at").defaultNow().notNull(),
});

export const vehicles = pgTable("vehicles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  unitNumber: varchar("unit_number", { length: 20 }).notNull(),
  plate: varchar("plate", { length: 15 }).notNull(),
  make: varchar("make", { length: 60 }).notNull(),
  model: varchar("model", { length: 60 }).notNull(),
  year: integer("year").notNull(),
  city: varchar("city", { length: 80 }).notNull(),
  driverName: varchar("driver_name", { length: 120 }),
  status: varchar("status", { length: 20 }).notNull().default("active"),
  notes: text("notes"),
  createdAt: ts("created_at").defaultNow().notNull(),
  updatedAt: ts("updated_at").defaultNow().notNull(),
});

export const driverProfiles = pgTable("driver_profiles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  licenseNumber: varchar("license_number", { length: 40 }),
  idNumber: varchar("id_number", { length: 40 }),
  insuranceNumber: varchar("insurance_number", { length: 40 }),
  vehicleId: integer("vehicle_id").references(() => vehicles.id, { onDelete: "set null" }),
  verificationStatus: varchar("verification_status", { length: 20 }).notNull().default("pending"), // pending | approved | rejected
  isOnline: boolean("is_online").notNull().default(false),
  lat: doublePrecision("lat"),
  lng: doublePrecision("lng"),
  locationUpdatedAt: ts("location_updated_at"),
  createdAt: ts("created_at").defaultNow().notNull(),
});

export const pricingSettings = pgTable("pricing_settings", {
  id: integer("id").primaryKey(), // singleton row, id = 1
  baseFare: integer("base_fare").notNull(),
  perKm: integer("per_km").notNull(),
  perMinute: integer("per_minute").notNull(),
  minimumFare: integer("minimum_fare").notNull(),
  commissionPercent: integer("commission_percent").notNull(),
  updatedAt: ts("updated_at").defaultNow().notNull(),
});

export const rides = pgTable(
  "rides",
  {
    id: serial("id").primaryKey(),
    clientId: integer("client_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    driverId: integer("driver_id").references(() => users.id, { onDelete: "set null" }),
    pickupName: varchar("pickup_name", { length: 120 }).notNull(),
    pickupLat: doublePrecision("pickup_lat").notNull(),
    pickupLng: doublePrecision("pickup_lng").notNull(),
    dropoffName: varchar("dropoff_name", { length: 120 }).notNull(),
    dropoffLat: doublePrecision("dropoff_lat").notNull(),
    dropoffLng: doublePrecision("dropoff_lng").notNull(),
    distanceKm: doublePrecision("distance_km").notNull(),
    durationMin: integer("duration_min").notNull(),
    fareFcfa: integer("fare_fcfa").notNull(),
    paymentMethod: varchar("payment_method", { length: 20 }).notNull().default("cash"),
    status: varchar("status", { length: 20 }).notNull().default("searching"),
    // searching | accepted | in_progress | completed | cancelled | no_driver
    cancelledBy: varchar("cancelled_by", { length: 10 }),
    createdAt: ts("created_at").defaultNow().notNull(),
    updatedAt: ts("updated_at").defaultNow().notNull(),
    acceptedAt: ts("accepted_at"),
    startedAt: ts("started_at"),
    completedAt: ts("completed_at"),
    cancelledAt: ts("cancelled_at"),
  },
  (t) => [index("rides_status_idx").on(t.status), index("rides_client_idx").on(t.clientId)],
);

export const rideOffers = pgTable(
  "ride_offers",
  {
    id: serial("id").primaryKey(),
    rideId: integer("ride_id")
      .notNull()
      .references(() => rides.id, { onDelete: "cascade" }),
    driverId: integer("driver_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    distanceKm: doublePrecision("distance_km").notNull(),
    status: varchar("status", { length: 20 }).notNull().default("offered"), // offered | accepted | declined | expired
    createdAt: ts("created_at").defaultNow().notNull(),
  },
  (t) => [index("ride_offers_ride_idx").on(t.rideId), index("ride_offers_driver_idx").on(t.driverId)],
);

export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  rideId: integer("ride_id")
    .notNull()
    .unique()
    .references(() => rides.id, { onDelete: "cascade" }),
  clientId: integer("client_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  driverId: integer("driver_id").references(() => users.id, { onDelete: "set null" }),
  amountFcfa: integer("amount_fcfa").notNull(),
  commissionFcfa: integer("commission_fcfa").notNull(),
  driverEarningFcfa: integer("driver_earning_fcfa").notNull(),
  method: varchar("method", { length: 20 }).notNull(),
  status: varchar("status", { length: 20 }).notNull().default("paid"),
  createdAt: ts("created_at").defaultNow().notNull(),
});

export const ratings = pgTable(
  "ratings",
  {
    id: serial("id").primaryKey(),
    rideId: integer("ride_id")
      .notNull()
      .references(() => rides.id, { onDelete: "cascade" }),
    fromUserId: integer("from_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    toUserId: integer("to_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    stars: integer("stars").notNull(),
    comment: text("comment"),
    createdAt: ts("created_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("ratings_ride_from_uq").on(t.rideId, t.fromUserId)],
);

export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  actorId: integer("actor_id").references(() => users.id, { onDelete: "set null" }),
  action: varchar("action", { length: 60 }).notNull(),
  details: text("details"),
  createdAt: ts("created_at").defaultNow().notNull(),
});
