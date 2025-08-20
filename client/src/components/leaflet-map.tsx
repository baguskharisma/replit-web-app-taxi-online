import { useEffect, useRef, useCallback } from "react";
import L from "leaflet";
import { gpsService, type Coordinates, type RouteResult } from "@/lib/gps-service";
import { Button } from "@/components/ui/button";
import { Navigation, Plus, Minus } from "lucide-react";
import type { Location } from "@shared/schema";

// Fix for default markers in Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

interface LeafletMapProps {
  currentLocation: Coordinates | null;
  destination?: Location | null;
  driverLocation?: Coordinates | null;
  routeData?: RouteResult | null;
  onLocationUpdate?: (coords: Coordinates) => void;
  onMapClick?: (coords: Coordinates, type: 'pickup' | 'destination') => void;
  mapClickMode?: 'pickup' | 'destination' | null;
  selectedPickup?: Location | null;
  showRoute?: boolean;
  className?: string;
}

export default function LeafletMap({
  currentLocation,
  destination,
  driverLocation,
  routeData,
  onLocationUpdate,
  onMapClick,
  mapClickMode,
  selectedPickup,
  showRoute = true,
  className = "h-96",
}: LeafletMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<{ [key: string]: L.Marker }>({});
  const routeLayerRef = useRef<L.Polyline | null>(null);

  // Initialize map once
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    const defaultCenter: [number, number] = [-6.2088, 106.8456]; // Jakarta
    const map = L.map(mapRef.current).setView(defaultCenter, 13);

    // Add OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    // Add map click handler
    if (onMapClick) {
      map.on('click', (e) => {
        if (mapClickMode) {
          const coords = { lat: e.latlng.lat, lng: e.latlng.lng };
          onMapClick(coords, mapClickMode);
        }
      });
    }

    mapInstanceRef.current = map;

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [onMapClick, mapClickMode]);

  // Update markers when locations change
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    const map = mapInstanceRef.current;
    
    // Clear existing markers
    Object.values(markersRef.current).forEach(marker => marker.remove());
    markersRef.current = {};

    // Add pickup location marker (either selected pickup or current location)
    const pickupLocation = selectedPickup ? { lat: selectedPickup.lat, lng: selectedPickup.lng } : currentLocation;
    
    if (pickupLocation && typeof pickupLocation.lat === 'number' && typeof pickupLocation.lng === 'number') {
      const pickupMarker = L.marker([pickupLocation.lat, pickupLocation.lng])
        .bindPopup(selectedPickup ? `Pickup: ${selectedPickup.address}` : 'Your Location')
        .addTo(map);
      markersRef.current.pickup = pickupMarker;
      
      // Center map on pickup location
      map.setView([pickupLocation.lat, pickupLocation.lng], 13);
    }

    // Add destination marker
    if (destination && typeof destination.lat === 'number' && typeof destination.lng === 'number') {
      const destMarker = L.marker([destination.lat, destination.lng])
        .bindPopup(destination.address || 'Destination')
        .addTo(map);
      markersRef.current.destination = destMarker;
    }

    // Add driver marker
    if (driverLocation && typeof driverLocation.lat === 'number' && typeof driverLocation.lng === 'number') {
      const driverIcon = L.icon({
        iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        className: 'driver-marker'
      });
      
      const driverMarker = L.marker([driverLocation.lat, driverLocation.lng], { icon: driverIcon })
        .bindPopup('Driver')
        .addTo(map);
      markersRef.current.driver = driverMarker;
    }

    // Fit bounds if we have multiple locations
    const markers = Object.values(markersRef.current);
    if (markers.length > 1) {
      const group = new L.FeatureGroup(markers);
      map.fitBounds(group.getBounds().pad(0.1));
    }
  }, [currentLocation, destination, driverLocation, selectedPickup]);

  // Update route when route data changes
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    const map = mapInstanceRef.current;

    // Remove existing route
    if (routeLayerRef.current) {
      map.removeLayer(routeLayerRef.current);
      routeLayerRef.current = null;
    }

    // Add new route
    if (routeData && showRoute && routeData.coordinates && Array.isArray(routeData.coordinates) && routeData.coordinates.length > 0) {
      try {
        const coordinates: [number, number][] = routeData.coordinates
          .filter(coord => coord && typeof coord.lat === 'number' && typeof coord.lng === 'number')
          .map(coord => [coord.lat, coord.lng]);
        
        if (coordinates.length > 1) {
          routeLayerRef.current = L.polyline(coordinates, {
            color: '#2563eb',
            weight: 5,
            opacity: 0.8
          }).addTo(map);

          // Fit bounds to show the entire route
          map.fitBounds(routeLayerRef.current.getBounds().pad(0.1));
        }
      } catch (error) {
        console.error('Error rendering route:', error);
      }
    }
  }, [routeData, showRoute]);

  const getCurrentLocation = useCallback(async () => {
    try {
      const location = await gpsService.getCurrentPosition();
      if (onLocationUpdate) {
        onLocationUpdate(location);
      }
    } catch (error) {
      console.error('Error getting location:', error);
    }
  }, [onLocationUpdate]);

  const zoomIn = useCallback(() => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.zoomIn();
    }
  }, []);

  const zoomOut = useCallback(() => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.zoomOut();
    }
  }, []);

  return (
    <div className={`relative ${className}`} data-testid="leaflet-map-container">
      <div ref={mapRef} className="w-full h-full rounded-lg" data-testid="leaflet-map" />
      
      {/* Map controls */}
      <div className="absolute top-4 right-4 flex flex-col gap-2 z-[1000]">
        <Button
          size="icon"
          variant="outline"
          className="bg-white shadow-lg"
          onClick={zoomIn}
          data-testid="button-zoom-in"
        >
          <Plus className="h-4 w-4" />
        </Button>
        <Button
          size="icon"
          variant="outline"
          className="bg-white shadow-lg"
          onClick={zoomOut}
          data-testid="button-zoom-out"
        >
          <Minus className="h-4 w-4" />
        </Button>
        <Button
          size="icon"
          variant="outline"
          className="bg-white shadow-lg"
          onClick={getCurrentLocation}
          data-testid="button-current-location"
        >
          <Navigation className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}