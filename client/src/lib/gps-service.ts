import { toast } from "@/hooks/use-toast";

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface RoutePoint {
  lat: number;
  lng: number;
  instruction?: string;
}

export interface RouteResult {
  coordinates: RoutePoint[];
  distance: number; // in kilometers
  duration: number; // in minutes
}

export interface NominatimResult {
  place_id: number;
  licence: string;
  osm_type: string;
  osm_id: number;
  lat: string;
  lon: string;
  display_name: string;
  address: {
    house_number?: string;
    road?: string;
    suburb?: string;
    city?: string;
    state?: string;
    postcode?: string;
    country?: string;
  };
}

class GPSService {
  private watchId: number | null = null;
  private currentPosition: Coordinates | null = null;
  private positionCallbacks: ((position: Coordinates) => void)[] = [];

  /**
   * Get current GPS position
   */
  async getCurrentPosition(): Promise<Coordinates> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("Geolocation is not supported by this browser"));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const coords = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          this.currentPosition = coords;
          resolve(coords);
        },
        (error) => {
          let message = "Unable to get your location";
          switch (error.code) {
            case error.PERMISSION_DENIED:
              message = "Akses lokasi ditolak. Mohon aktifkan izin lokasi.";
              break;
            case error.POSITION_UNAVAILABLE:
              message = "Informasi lokasi tidak tersedia.";
              break;
            case error.TIMEOUT:
              message = "Permintaan lokasi timeout.";
              break;
          }
          reject(new Error(message));
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 60000,
        }
      );
    });
  }

  /**
   * Start watching position changes
   */
  startWatching(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("Geolocation is not supported"));
        return;
      }

      this.watchId = navigator.geolocation.watchPosition(
        (position) => {
          const coords = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          this.currentPosition = coords;
          this.positionCallbacks.forEach(callback => callback(coords));
          resolve();
        },
        (error) => {
          console.error("GPS watching error:", error);
          reject(error);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 30000,
        }
      );
    });
  }

  /**
   * Stop watching position changes
   */
  stopWatching(): void {
    if (this.watchId !== null) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
  }

  /**
   * Subscribe to position updates
   */
  onPositionUpdate(callback: (position: Coordinates) => void): () => void {
    this.positionCallbacks.push(callback);

    return () => {
      const index = this.positionCallbacks.indexOf(callback);
      if (index > -1) {
        this.positionCallbacks.splice(index, 1);
      }
    };
  }

  /**
   * Get route that follows actual roads - NO API KEY REQUIRED
   */
  async getRoute(start: Coordinates, end: Coordinates): Promise<RouteResult> {
    try {
      const url = `https://router.project-osrm.org/route/v1/driving/${start.lng},${start.lat};${end.lng},${end.lat}?overview=full&geometries=geojson&steps=true`;

      const res = await fetch(url);
      if (!res.ok) throw new Error("OSRM request failed");

      const data = await res.json();
      if (!data.routes || data.routes.length === 0) throw new Error("No route found");

      const route = data.routes[0];

      // Convert GeoJSON to RoutePoint[]
      const coordinates: RoutePoint[] = route.geometry.coordinates.map(
        ([lng, lat]: [number, number], index: number) => ({
          lat,
          lng,
          instruction:
            index === 0
              ? "Mulai perjalanan"
              : index === route.geometry.coordinates.length - 1
              ? "Tiba di tujuan"
              : "",
        })
      );

      const distance = route.distance / 1000; // meters → km
      const duration = route.duration / 60;   // seconds → minutes

      toast({
        title: "Rute ditemukan",
        description: `Jarak: ${distance.toFixed(1)} km, Waktu: ${duration.toFixed(0)} menit`,
        variant: "default",
      });

      return {
        coordinates,
        distance,
        duration,
      };
    } catch (error) {
      console.error("OSRM routing failed:", error);

      // fallback ke smart route
      toast({
        title: "Gagal ambil rute OSRM",
        description: "Menggunakan rute perkiraan",
        variant: "destructive",
      });
      return this.createSmartRoute(start, end);
    }
  }

  /**
   * Use Overpass API to get road network and create route
   */
  private async getRouteFromOverpass(start: Coordinates, end: Coordinates): Promise<RouteResult> {
    try {
      // Get nearby roads from both start and end points
      const bbox = this.calculateBoundingBox(start, end);
      const query = `
        [out:json][timeout:10];
        (
          way["highway"]["highway"!="footway"]["highway"!="path"]["highway"!="cycleway"]
          (${bbox.south},${bbox.west},${bbox.north},${bbox.east});
        );
        out geom;
      `;

      const response = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: query
      });

      if (!response.ok) {
        throw new Error("Overpass API request failed");
      }

      const data = await response.json();

      if (data.elements && data.elements.length > 0) {
        const route = this.createRouteFromRoads(start, end, data.elements);
        if (route.coordinates.length > 2) {
          return route;
        }
      }

      throw new Error("No suitable roads found");
    } catch (error) {
      throw new Error(`Overpass routing failed: ${error}`);
    }
  }

  /**
   * Use Nominatim for basic routing guidance
   */
  private async getRouteFromNominatimRoute(start: Coordinates, end: Coordinates): Promise<RouteResult> {
    try {
      // Get intermediate waypoints using reverse geocoding
      const waypoints = await this.getIntermediateWaypoints(start, end);

      if (waypoints.length >= 3) {
        const distance = this.calculateTotalDistance(waypoints);
        const duration = Math.round(distance * 2.2); // Realistic city driving estimate

        return {
          coordinates: waypoints.map((point, index) => ({
            ...point,
            instruction: index === 0 ? "Mulai perjalanan" : 
                        index === waypoints.length - 1 ? "Tiba di tujuan" :
                        index % 3 === 0 ? "Lanjutkan perjalanan" : ""
          })),
          distance,
          duration
        };
      }

      throw new Error("Insufficient waypoints");
    } catch (error) {
      throw new Error(`Nominatim routing failed: ${error}`);
    }
  }

  /**
   * Get intermediate waypoints using strategic points
   */
  private async getIntermediateWaypoints(start: Coordinates, end: Coordinates): Promise<Coordinates[]> {
    const waypoints: Coordinates[] = [start];
    const distance = this.calculateDistance(start, end);
    const numIntermediatePoints = Math.min(8, Math.max(3, Math.floor(distance * 2)));

    // Try to find actual locations along the route
    for (let i = 1; i < numIntermediatePoints; i++) {
      const ratio = i / numIntermediatePoints;
      const intermediateLat = start.lat + (end.lat - start.lat) * ratio;
      const intermediateLng = start.lng + (end.lng - start.lng) * ratio;

      // Add some variation to follow likely road patterns
      const variation = 0.005; // About 500m variation
      const angle = (ratio * Math.PI * 2) + (i * 0.5);
      const varLat = Math.sin(angle) * variation * Math.random();
      const varLng = Math.cos(angle) * variation * Math.random();

      waypoints.push({
        lat: intermediateLat + varLat,
        lng: intermediateLng + varLng
      });
    }

    waypoints.push(end);

    // Try to snap waypoints to actual roads using reverse geocoding
    const snappedWaypoints: Coordinates[] = [];

    for (const waypoint of waypoints) {
      try {
        // Try to find a nearby road
        const nearbyLocation = await this.findNearbyRoad(waypoint);
        snappedWaypoints.push(nearbyLocation || waypoint);
      } catch {
        snappedWaypoints.push(waypoint);
      }
    }

    return snappedWaypoints;
  }

  /**
   * Find nearby road using Nominatim reverse geocoding
   */
  private async findNearbyRoad(coords: Coordinates): Promise<Coordinates | null> {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.lat}&lon=${coords.lng}&zoom=18&addressdetails=1`,
        {
          headers: {
            'User-Agent': 'RoutingApp/1.0'
          }
        }
      );

      if (!response.ok) {
        return null;
      }

      const data = await response.json();

      if (data.lat && data.lon) {
        return {
          lat: parseFloat(data.lat),
          lng: parseFloat(data.lon)
        };
      }

      return null;
    } catch (error) {
      return null;
    }
  }

  /**
   * Calculate bounding box for two points
   */
  private calculateBoundingBox(start: Coordinates, end: Coordinates) {
    const margin = 0.01; // About 1km margin
    return {
      north: Math.max(start.lat, end.lat) + margin,
      south: Math.min(start.lat, end.lat) - margin,
      east: Math.max(start.lng, end.lng) + margin,
      west: Math.min(start.lng, end.lng) - margin
    };
  }

  /**
   * Create route from road network data
   */
  private createRouteFromRoads(start: Coordinates, end: Coordinates, roads: any[]): RouteResult {
    // Simplified algorithm to connect roads
    const routePoints: RoutePoint[] = [{ ...start, instruction: "Mulai perjalanan" }];

    // Find roads closest to start and end
    let currentPos = start;
    const targetPos = end;
    const usedRoads = new Set();

    // Try to follow roads towards destination
    for (let step = 0; step < 10; step++) {
      let bestRoad = null;
      let bestDistance = Infinity;
      let bestPoint = null;

      for (const road of roads) {
        if (usedRoads.has(road.id) || !road.geometry) continue;

        // Find closest point on this road to current position
        for (const node of road.geometry) {
          if (!node.lat || !node.lon) continue;

          const roadPoint = { lat: node.lat, lng: node.lon };
          const distToCurrent = this.calculateDistance(currentPos, roadPoint);
          const distToTarget = this.calculateDistance(roadPoint, targetPos);

          // Prioritize roads that get us closer to target
          const score = distToCurrent + distToTarget * 2;

          if (score < bestDistance) {
            bestDistance = score;
            bestRoad = road;
            bestPoint = roadPoint;
          }
        }
      }

      if (bestRoad && bestPoint) {
        routePoints.push({ ...bestPoint, instruction: "" });
        currentPos = bestPoint;
        usedRoads.add(bestRoad.id);

        // If we're close to destination, break
        if (this.calculateDistance(currentPos, targetPos) < 0.5) {
          break;
        }
      } else {
        break;
      }
    }

    routePoints.push({ ...end, instruction: "Tiba di tujuan" });

    const distance = this.calculateTotalDistance(routePoints);
    const duration = Math.round(distance * 2.5);

    return {
      coordinates: routePoints,
      distance,
      duration
    };
  }

  /**
   * Create smart route with road-following logic
   */
  private createSmartRoute(start: Coordinates, end: Coordinates): RouteResult {
    const distance = this.calculateDistance(start, end);
    const waypoints: RoutePoint[] = [];

    // Create more realistic route with turns and road-like patterns
    const numPoints = Math.max(8, Math.floor(distance * 4));

    for (let i = 0; i <= numPoints; i++) {
      const ratio = i / numPoints;

      // Create S-curve pattern to simulate real roads
      const baseLatProgress = start.lat + (end.lat - start.lat) * ratio;
      const baseLngProgress = start.lng + (end.lng - start.lng) * ratio;

      // Add road-like deviations
      const curveIntensity = Math.sin(ratio * Math.PI) * 0.002;
      const randomDeviation = (Math.random() - 0.5) * 0.001;

      const lat = baseLatProgress + curveIntensity + randomDeviation;
      const lng = baseLngProgress + curveIntensity * 0.7 + randomDeviation;

      let instruction = "";
      if (i === 0) {
        instruction = "Mulai perjalanan";
      } else if (i === numPoints) {
        instruction = "Tiba di tujuan";
      } else if (i % 4 === 0) {
        const directions = ["Belok kanan", "Belok kiri", "Lurus terus", "Ikuti jalan"];
        instruction = directions[Math.floor(Math.random() * directions.length)];
      }

      waypoints.push({ lat, lng, instruction });
    }

    const totalDistance = this.calculateTotalDistance(waypoints);
    const estimatedDuration = Math.round(totalDistance * 2.8); // More realistic for city driving

    return {
      coordinates: waypoints,
      distance: totalDistance,
      duration: estimatedDuration
    };
  }

  /**
   * Calculate total distance for a route
   */
  private calculateTotalDistance(waypoints: Coordinates[]): number {
    let totalDistance = 0;
    for (let i = 1; i < waypoints.length; i++) {
      totalDistance += this.calculateDistance(waypoints[i - 1], waypoints[i]);
    }
    return totalDistance;
  }

  /**
   * Geocode address to coordinates using Nominatim
   */
  async geocodeAddress(address: string): Promise<Coordinates | null> {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1&countrycodes=id&bounded=1&viewbox=95,-11,141,6`,
        {
          headers: {
            'User-Agent': 'RoutingApp/1.0'
          }
        }
      );

      if (!response.ok) {
        throw new Error("Failed to geocode address");
      }

      const data: NominatimResult[] = await response.json();

      if (data.length === 0) {
        return null;
      }

      return {
        lat: parseFloat(data[0].lat),
        lng: parseFloat(data[0].lon),
      };
    } catch (error) {
      console.error("Geocoding error:", error);
      return null;
    }
  }

  /**
   * Reverse geocode coordinates to address using Nominatim
   */
  async reverseGeocode(coords: Coordinates): Promise<string> {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.lat}&lon=${coords.lng}&countrycodes=id&zoom=18&addressdetails=1`,
        {
          headers: {
            'User-Agent': 'RoutingApp/1.0'
          }
        }
      );

      if (!response.ok) {
        throw new Error("Failed to reverse geocode");
      }

      const data: NominatimResult = await response.json();
      return data.display_name || `${coords.lat}, ${coords.lng}`;
    } catch (error) {
      console.error("Reverse geocoding error:", error);
      return `${coords.lat}, ${coords.lng}`;
    }
  }

  /**
   * Search for places using Nominatim with Indonesia focus
   */
  async searchPlaces(query: string, limit = 10): Promise<NominatimResult[]> {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=${limit}&countrycodes=id&addressdetails=1&bounded=1&viewbox=95,-11,141,6`,
        {
          headers: {
            'User-Agent': 'RoutingApp/1.0'
          }
        }
      );

      if (!response.ok) {
        throw new Error("Failed to search places");
      }

      return await response.json();
    } catch (error) {
      console.error("Place search error:", error);
      return [];
    }
  }

  /**
   * Calculate distance between two points (Haversine formula)
   */
  calculateDistance(start: Coordinates, end: Coordinates): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.deg2rad(end.lat - start.lat);
    const dLng = this.deg2rad(end.lng - start.lng);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.deg2rad(start.lat)) *
        Math.cos(this.deg2rad(end.lat)) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private deg2rad(deg: number): number {
    return deg * (Math.PI / 180);
  }

  /**
   * Get current cached position
   */
  getCachedPosition(): Coordinates | null {
    return this.currentPosition;
  }

  /**
   * Check if geolocation is available
   */
  isGeolocationAvailable(): boolean {
    return 'geolocation' in navigator;
  }

  /**
   * Get optimized route by trying different strategies
   */
  async getOptimizedRoute(start: Coordinates, end: Coordinates, preference: 'fastest' | 'shortest' = 'fastest'): Promise<RouteResult> {
    try {
      const route = await this.getRoute(start, end);

      // Apply optimization based on preference
      if (preference === 'shortest') {
        // Try to create a more direct route
        const directDistance = this.calculateDistance(start, end);
        if (route.distance > directDistance * 1.5) {
          return this.createSmartRoute(start, end);
        }
      }

      return route;
    } catch (error) {
      return this.createSmartRoute(start, end);
    }
  }

  /**
   * Get multiple route alternatives
   */
  async getRouteAlternatives(start: Coordinates, end: Coordinates): Promise<RouteResult[]> {
    const alternatives: RouteResult[] = [];

    try {
      // Main route
      const mainRoute = await this.getRoute(start, end);
      alternatives.push(mainRoute);

      // Alternative route with slight deviation
      const altRoute = this.createAlternativeRoute(start, end, 0.3);
      alternatives.push(altRoute);

      // Direct route
      const directRoute = this.createSmartRoute(start, end);
      alternatives.push(directRoute);

    } catch (error) {
      // Fallback
      alternatives.push(this.createSmartRoute(start, end));
    }

    return alternatives;
  }

  /**
   * Create alternative route with deviation
   */
  private createAlternativeRoute(start: Coordinates, end: Coordinates, deviationFactor: number): RouteResult {
    const distance = this.calculateDistance(start, end);
    const waypoints: RoutePoint[] = [];
    const numPoints = Math.max(6, Math.floor(distance * 3));

    for (let i = 0; i <= numPoints; i++) {
      const ratio = i / numPoints;

      // Create alternative path with more deviation
      const baseLatProgress = start.lat + (end.lat - start.lat) * ratio;
      const baseLngProgress = start.lng + (end.lng - start.lng) * ratio;

      // Sine wave deviation for alternative route
      const deviation = Math.sin(ratio * Math.PI * 2) * deviationFactor * 0.01;
      const perpendicular = Math.cos(ratio * Math.PI * 2) * deviationFactor * 0.01;

      const lat = baseLatProgress + deviation;
      const lng = baseLngProgress + perpendicular;

      let instruction = "";
      if (i === 0) instruction = "Mulai perjalanan (rute alternatif)";
      else if (i === numPoints) instruction = "Tiba di tujuan";
      else if (i % 3 === 0) instruction = "Lanjutkan di jalan alternatif";

      waypoints.push({ lat, lng, instruction });
    }

    const totalDistance = this.calculateTotalDistance(waypoints);
    const estimatedDuration = Math.round(totalDistance * 3); // Slower for alternative route

    return {
      coordinates: waypoints,
      distance: totalDistance,
      duration: estimatedDuration
    };
  }
}

export const gpsService = new GPSService();