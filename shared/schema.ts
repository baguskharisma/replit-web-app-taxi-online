import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const rides = pgTable("rides", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id"),
  pickupAddress: text("pickup_address").notNull(),
  pickupLat: real("pickup_lat").notNull(),
  pickupLng: real("pickup_lng").notNull(),
  destinationAddress: text("destination_address").notNull(),
  destinationLat: real("destination_lat").notNull(),
  destinationLng: real("destination_lng").notNull(),
  distance: real("distance").notNull(),
  baseFare: integer("base_fare").notNull(), // Rp 60,000
  additionalFare: integer("additional_fare").notNull(), // Rp 5,000/km
  airportFare: integer("airport_fare").notNull().default(0), // Rp 5,000
  totalFare: integer("total_fare").notNull(),
  vehicleType: text("vehicle_type").notNull().default("M"), // M, L, XL
  vehicleMultiplier: real("vehicle_multiplier").notNull().default(1.0),
  routeCoordinates: text("route_coordinates"), // JSON string of route coordinates
  estimatedDuration: integer("estimated_duration"), // in minutes
  status: text("status").notNull().default("requested"), // requested, confirmed, in_progress, completed, cancelled
  driverName: text("driver_name"),
  driverVehicle: text("driver_vehicle"),
  driverLicensePlate: text("driver_license_plate"),
  driverRating: real("driver_rating"),
  driverLat: real("driver_lat"), // Current driver position
  driverLng: real("driver_lng"), // Current driver position
  createdAt: timestamp("created_at").default(sql`CURRENT_TIMESTAMP`),
  updatedAt: timestamp("updated_at").default(sql`CURRENT_TIMESTAMP`),
});

export const locations = pgTable("locations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  address: text("address").notNull(),
  lat: real("lat").notNull(),
  lng: real("lng").notNull(),
  category: text("category").notNull(), // popular, recent
  icon: text("icon").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertRideSchema = createInsertSchema(rides, {
  pickupLat: z.number(),
  pickupLng: z.number(),
  destinationLat: z.number(),
  destinationLng: z.number(),
  distance: z.number().positive(),
  baseFare: z.number().int().positive(),
  additionalFare: z.number().int().min(0),
  airportFare: z.number().int().min(0),
  totalFare: z.number().int().positive(),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertRide = z.infer<typeof insertRideSchema>;
export type Ride = typeof rides.$inferSelect;
export type InsertLocation = z.infer<typeof insertLocationSchema>;
export type Location = typeof locations.$inferSelect;