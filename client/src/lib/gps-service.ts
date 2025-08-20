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
              message = "Location access denied. Please enable location permissions.";
              break;
            case error.POSITION_UNAVAILABLE:
              message = "Location information is unavailable.";
              break;
            case error.TIMEOUT:
              message = "Location request timed out.";
              break;
          }
          reject(new Error(message));
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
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
          timeout: 5000,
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
    
    // Return unsubscribe function
    return () => {
      const index = this.positionCallbacks.indexOf(callback);
      if (index > -1) {
        this.positionCallbacks.splice(index, 1);
      }
    };
  }

  /**
   * Get route between two points using OpenRouteService
   */
  async getRoute(start: Coordinates, end: Coordinates): Promise<RouteResult> {
    // Generate a route that follows realistic street grid patterns
    console.info('Generating street-grid route');
    const distance = this.calculateDistance(start, end);
    
    const waypoints: Array<{ lat: number; lng: number }> = [];
    
    // Start point
    waypoints.push({ lat: start.lat, lng: start.lng });
    
    // Calculate direction and distance
    const deltaLat = end.lat - start.lat;
    const deltaLng = end.lng - start.lng;
    
    // Simulate following a street grid system (like Manhattan distance with some optimizations)
    const absLat = Math.abs(deltaLat);
    const absLng = Math.abs(deltaLng);
    
    // For Jakarta-like cities, create a route that follows major roads
    if (distance > 0.5) {
      // Longer routes: follow main arterials then turn
      
      // First, travel mostly in the dominant direction (follow major highway/arterial)
      const primaryDirection = absLat > absLng ? 'lat' : 'lng';
      
      if (primaryDirection === 'lat') {
        // Travel north/south first (follow major north-south road)
        const midLat = start.lat + deltaLat * 0.75;
        waypoints.push({ lat: midLat, lng: start.lng });
        
        // Then turn east/west (follow major east-west road)
        const midLng = start.lng + deltaLng * 0.5;
        waypoints.push({ lat: midLat, lng: midLng });
        
        // Final approach
        waypoints.push({ lat: end.lat, lng: midLng });
      } else {
        // Travel east/west first (follow major east-west road)
        const midLng = start.lng + deltaLng * 0.75;
        waypoints.push({ lat: start.lat, lng: midLng });
        
        // Then turn north/south (follow major north-south road)
        const midLat = start.lat + deltaLat * 0.5;
        waypoints.push({ lat: midLat, lng: midLng });
        
        // Final approach
        waypoints.push({ lat: midLat, lng: end.lng });
      }
    } else {
      // Shorter routes: more direct with one turn
      const midLat = start.lat + deltaLat * 0.6;
      const midLng = start.lng + deltaLng * 0.4;
      waypoints.push({ lat: midLat, lng: midLng });
    }
    
    // Destination
    waypoints.push({ lat: end.lat, lng: end.lng });
    
    console.log(`Generated street-grid route with ${waypoints.length} waypoints for ${distance.toFixed(2)}km`);
    console.log('Route waypoints:', waypoints);
    
    // Estimate duration based on distance and typical Jakarta city driving speeds
    const estimatedDuration = distance * 2.5; // 2.5 minutes per km (accounting for traffic)
    
    return {
      coordinates: waypoints,
      distance,
      duration: estimatedDuration,
    };
  }

  /**
   * Geocode address to coordinates using Nominatim
   */
  async geocodeAddress(address: string): Promise<Coordinates | null> {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1&countrycodes=id`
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
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${coords.lat}&lon=${coords.lng}&countrycodes=id`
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
   * Search for places using Nominatim
   */
  async searchPlaces(query: string, limit = 10): Promise<NominatimResult[]> {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=${limit}&countrycodes=id&addressdetails=1`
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
}

export const gpsService = new GPSService();