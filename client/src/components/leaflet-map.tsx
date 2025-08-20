import { useEffect, useRef, useState } from "react";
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
  showRoute?: boolean;
  className?: string;
}

export default function LeafletMap({
  currentLocation,
  destination,
  driverLocation,
  routeData,
  onLocationUpdate,
  showRoute = true,
  className = "h-96",
}: LeafletMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<{ [key: string]: L.Marker }>({});
  const routeLayerRef = useRef<L.Polyline | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize map
  useEffect(() => {
    if (!mapRef.current || isInitialized) return;

    const defaultCenter: [number, number] = currentLocation 
      ? [currentLocation.lat, currentLocation.lng]
      : [-6.2088, 106.8456]; // Default to Jakarta

    const map = L.map(mapRef.current).setView(defaultCenter, 13);

    // Add OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    mapInstanceRef.current = map;
    setIsInitialized(true);

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        setIsInitialized(false);
      }
    };
  }, [isInitialized]);

  // Update current location marker
  useEffect(() => {
    if (!mapInstanceRef.current || !currentLocation) return;

    const map = mapInstanceRef.current;

    // Remove existing current location marker
    if (markersRef.current.current) {
      map.removeLayer(markersRef.current.current);
    }

    // Create current location marker (blue)
    const currentIcon = L.divIcon({
      className: 'current-location-marker',
      html: `
        <div style="
          width: 20px; 
          height: 20px; 
          background: #1FBAD3; 
          border: 3px solid white; 
          border-radius: 50%; 
          box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        "></div>
      `,
      iconSize: [20, 20],
      iconAnchor: [10, 10],
    });

    const marker = L.marker([currentLocation.lat, currentLocation.lng], {
      icon: currentIcon,
    }).addTo(map);

    markersRef.current.current = marker;

    // Center map on current location
    map.setView([currentLocation.lat, currentLocation.lng], map.getZoom());
  }, [currentLocation]);

  // Update destination marker
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    const map = mapInstanceRef.current;

    // Remove existing destination marker
    if (markersRef.current.destination) {
      map.removeLayer(markersRef.current.destination);
      delete markersRef.current.destination;
    }

    if (destination) {
      // Create destination marker (red)
      const destIcon = L.divIcon({
        className: 'destination-marker',
        html: `
          <div style="
            width: 20px; 
            height: 20px; 
            background: #EF4444; 
            border: 3px solid white; 
            border-radius: 50%; 
            box-shadow: 0 2px 8px rgba(0,0,0,0.3);
          "></div>
        `,
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      });

      const marker = L.marker([destination.lat, destination.lng], {
        icon: destIcon,
      }).addTo(map);

      markersRef.current.destination = marker;

      // Fit map to show both current location and destination
      if (currentLocation) {
        const group = new L.FeatureGroup([markersRef.current.current, marker]);
        map.fitBounds(group.getBounds().pad(0.1));
      }
    }
  }, [destination, currentLocation]);

  // Update driver location marker
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    const map = mapInstanceRef.current;

    // Remove existing driver marker
    if (markersRef.current.driver) {
      map.removeLayer(markersRef.current.driver);
      delete markersRef.current.driver;
    }

    if (driverLocation) {
      // Create driver marker (green)
      const driverIcon = L.divIcon({
        className: 'driver-marker',
        html: `
          <div style="
            width: 24px; 
            height: 24px; 
            background: #05A081; 
            border: 3px solid white; 
            border-radius: 50%; 
            box-shadow: 0 2px 8px rgba(0,0,0,0.3);
            display: flex;
            align-items: center;
            justify-content: center;
          ">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="white">
              <path d="M19,17H21V19H19V17M19,7H21V9H19V7M3,15H15V17H3V15M3,7H15V9H3V7M21,3H3C1.9,3 1,3.9 1,5V19C1,20.1 1.9,21 3,21H21C22.1,21 23,20.1 23,19V5C23,3.9 22.1,3 21,3Z" />
            </svg>
          </div>
        `,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      const marker = L.marker([driverLocation.lat, driverLocation.lng], {
        icon: driverIcon,
      }).addTo(map);

      markersRef.current.driver = marker;
    }
  }, [driverLocation]);

  // Update route
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    const map = mapInstanceRef.current;

    // Remove existing route
    if (routeLayerRef.current) {
      map.removeLayer(routeLayerRef.current);
      routeLayerRef.current = null;
    }

    if (routeData && showRoute && routeData.coordinates.length > 0) {
      const latLngs: L.LatLngExpression[] = routeData.coordinates.map(coord => [coord.lat, coord.lng]);
      
      const polyline = L.polyline(latLngs, {
        color: '#1FBAD3',
        weight: 4,
        opacity: 0.8,
        dashArray: '10, 5',
      }).addTo(map);

      routeLayerRef.current = polyline;

      // Fit map to route bounds
      map.fitBounds(polyline.getBounds().pad(0.1));
    }
  }, [routeData, showRoute]);

  const handleCenterLocation = async () => {
    try {
      const position = await gpsService.getCurrentPosition();
      if (onLocationUpdate) {
        onLocationUpdate(position);
      }
      if (mapInstanceRef.current) {
        mapInstanceRef.current.setView([position.lat, position.lng], 16);
      }
    } catch (error) {
      console.error("Failed to get current location:", error);
    }
  };

  const handleZoomIn = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.zoomIn();
    }
  };

  const handleZoomOut = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.zoomOut();
    }
  };

  return (
    <div className={`relative ${className}`} data-testid="leaflet-map">
      <div ref={mapRef} className="w-full h-full rounded-lg" />
      
      {/* Map Controls */}
      <div className="absolute top-4 right-4 space-y-2 z-[1000]" data-testid="map-controls">
        <Button 
          size="icon" 
          variant="outline" 
          className="w-10 h-10 bg-white rounded-full shadow-lg border-0"
          onClick={handleCenterLocation}
          data-testid="button-center-location"
        >
          <Navigation className="h-4 w-4 text-uber-text" />
        </Button>
        <Button 
          size="icon" 
          variant="outline" 
          className="w-10 h-10 bg-white rounded-full shadow-lg border-0"
          onClick={handleZoomIn}
          data-testid="button-zoom-in"
        >
          <Plus className="h-4 w-4 text-uber-text" />
        </Button>
        <Button 
          size="icon" 
          variant="outline" 
          className="w-10 h-10 bg-white rounded-full shadow-lg border-0"
          onClick={handleZoomOut}
          data-testid="button-zoom-out"
        >
          <Minus className="h-4 w-4 text-uber-text" />
        </Button>
      </div>
    </div>
  );
}