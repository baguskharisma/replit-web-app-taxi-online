import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertRideSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Get popular locations
  app.get("/api/locations", async (req, res) => {
    try {
      const locations = await storage.getLocations();
      res.json(locations);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch locations" });
    }
  });

  // Get locations by category
  app.get("/api/locations/:category", async (req, res) => {
    try {
      const { category } = req.params;
      const locations = await storage.getLocationsByCategory(category);
      res.json(locations);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch locations" });
    }
  });

  // Create a new ride
  app.post("/api/rides", async (req, res) => {
    try {
      const rideData = insertRideSchema.parse(req.body);
      const ride = await storage.createRide(rideData);
      res.json(ride);
    } catch (error) {
      if (error instanceof z.ZodError) {
        console.error("Ride validation errors:", error.errors);
        res.status(400).json({ message: "Invalid ride data", errors: error.errors });
      } else {
        console.error("Ride creation error:", error);
        res.status(500).json({ message: "Failed to create ride" });
      }
    }
  });

  // Get ride by ID
  app.get("/api/rides/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const ride = await storage.getRide(id);
      if (!ride) {
        res.status(404).json({ message: "Ride not found" });
        return;
      }
      res.json(ride);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch ride" });
    }
  });

  // Update ride status
  app.patch("/api/rides/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const ride = await storage.updateRide(id, updates);
      if (!ride) {
        res.status(404).json({ message: "Ride not found" });
        return;
      }
      res.json(ride);
    } catch (error) {
      res.status(500).json({ message: "Failed to update ride" });
    }
  });

  // Get user's ride history
  app.get("/api/users/:userId/rides", async (req, res) => {
    try {
      const { userId } = req.params;
      const rides = await storage.getRidesByUserId(userId);
      res.json(rides);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch ride history" });
    }
  });

  // Calculate fare estimate with vehicle type support
  app.post("/api/fare/estimate", async (req, res) => {
    try {
      const { distance, vehicleType = "M", pickupAddress = "", destinationAddress = "" } = req.body;
      if (!distance || distance <= 0) {
        res.status(400).json({ message: "Invalid distance" });
        return;
      }
      
      const baseFare = 60000; // First kilometer: Rp 60,000
      const additionalKmRate = 5000; // Per additional kilometer: Rp 5,000
      const airportFare = 5000; // Airport surcharge: Rp 5,000
      const additionalKm = Math.max(0, distance - 1);
      const additionalFare = additionalKm * additionalKmRate;
      
      // Check if pickup or destination involves airport
      const isAirportTrip = pickupAddress.toLowerCase().includes('airport') || 
                           pickupAddress.toLowerCase().includes('soekarno') ||
                           pickupAddress.toLowerCase().includes('hatta') ||
                           destinationAddress.toLowerCase().includes('airport') ||
                           destinationAddress.toLowerCase().includes('soekarno') ||
                           destinationAddress.toLowerCase().includes('hatta');
      
      const appliedAirportFare = isAirportTrip ? airportFare : 0;
      const totalFare = baseFare + additionalFare + appliedAirportFare;
      
      // Vehicle type multipliers
      const vehicleMultipliers = {
        "M": 1.0,   // Medium
        "L": 1.3,   // Large  
        "XL": 1.6   // Extra Large
      };
      
      const multiplier = vehicleMultipliers[vehicleType as keyof typeof vehicleMultipliers] || 1.0;
      const finalFare = Math.round(totalFare * multiplier);
      
      res.json({
        distance,
        baseFare,
        additionalFare,
        airportFare: appliedAirportFare,
        totalFare,
        additionalKm,
        vehicleType,
        vehicleMultiplier: multiplier,
        finalFare,
        isAirportTrip
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to calculate fare" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
