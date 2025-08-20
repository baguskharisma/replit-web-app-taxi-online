import { type User, type InsertUser, type Ride, type InsertRide, type Location, type InsertLocation } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  getRide(id: string): Promise<Ride | undefined>;
  getRidesByUserId(userId: string): Promise<Ride[]>;
  createRide(ride: InsertRide): Promise<Ride>;
  updateRide(id: string, updates: Partial<Ride>): Promise<Ride | undefined>;
  
  getLocations(): Promise<Location[]>;
  getLocationsByCategory(category: string): Promise<Location[]>;
  createLocation(location: InsertLocation): Promise<Location>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private rides: Map<string, Ride>;
  private locations: Map<string, Location>;

  constructor() {
    this.users = new Map();
    this.rides = new Map();
    this.locations = new Map();
    
    // Initialize with popular destinations
    this.initializeLocations();
  }

  private initializeLocations() {
    const popularLocations: InsertLocation[] = [
      {
        name: "Monumen Nasional (Monas)",
        address: "Gambir, Jakarta Pusat",
        lat: -6.1754,
        lng: 106.8272,
        category: "popular",
        icon: "monument"
      },
      {
        name: "Grand Indonesia Mall",
        address: "Thamrin, Jakarta Pusat",
        lat: -6.1944,
        lng: 106.8229,
        category: "popular",
        icon: "shopping-bag"
      },
      {
        name: "Soekarno-Hatta Airport",
        address: "Terminal 2, Tangerang",
        lat: -6.1256,
        lng: 106.6559,
        category: "popular",
        icon: "plane"
      },
      {
        name: "Menara BCA",
        address: "Jl. MH Thamrin, Jakarta Pusat",
        lat: -6.1944,
        lng: 106.8229,
        category: "recent",
        icon: "building"
      }
    ];

    popularLocations.forEach(location => {
      const id = randomUUID();
      this.locations.set(id, { ...location, id });
    });
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getRide(id: string): Promise<Ride | undefined> {
    return this.rides.get(id);
  }

  async getRidesByUserId(userId: string): Promise<Ride[]> {
    return Array.from(this.rides.values()).filter(ride => ride.userId === userId);
  }

  async createRide(insertRide: InsertRide): Promise<Ride> {
    const id = randomUUID();
    const now = new Date();
    const ride: Ride = { 
      ...insertRide, 
      id, 
      userId: insertRide.userId || null,
      vehicleType: insertRide.vehicleType || "M",
      vehicleMultiplier: insertRide.vehicleMultiplier || 1.0,
      status: insertRide.status || "requested",
      createdAt: now,
      updatedAt: now
    };
    this.rides.set(id, ride);
    return ride;
  }

  async updateRide(id: string, updates: Partial<Ride>): Promise<Ride | undefined> {
    const ride = this.rides.get(id);
    if (!ride) return undefined;
    
    const updatedRide = { 
      ...ride, 
      ...updates, 
      updatedAt: new Date() 
    };
    this.rides.set(id, updatedRide);
    return updatedRide;
  }

  async getLocations(): Promise<Location[]> {
    return Array.from(this.locations.values());
  }

  async getLocationsByCategory(category: string): Promise<Location[]> {
    return Array.from(this.locations.values()).filter(location => location.category === category);
  }

  async createLocation(insertLocation: InsertLocation): Promise<Location> {
    const id = randomUUID();
    const location: Location = { ...insertLocation, id };
    this.locations.set(id, location);
    return location;
  }
}

export const storage = new MemStorage();
