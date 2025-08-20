import { useEffect, useRef } from "react";
import { MapPin, Plus, Minus, Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Location } from "@shared/schema";

interface MapViewProps {
  currentLocation: {
    address: string;
    lat: number;
    lng: number;
  };
  destination?: Location | null;
}

export default function MapView({ currentLocation, destination }: MapViewProps) {
  const mapRef = useRef<HTMLDivElement>(null);

  // useEffect(() => {
  //   // In a real app, initialize Leaflet map here
  //   // For now, we'll use a mock implementation
  // }, []);
  useEffect(() => { 
    if (start && end) {
      const calculateRoute = async () => {
        try {
          const route = await gpsService.getRoute(start, end);
          const coordinates = route.coordinates.map(c => [c.lat, c.lng]);

          if (routeLine) {
            map.removeLayer(routeLine);
          }

          const newRouteLine = L.polyline(coordinates, {
            color: '#2563eb',
            weight: 4,
            lineJoin: 'round'
          }).addTo(map);

          setRouteLine(newRouteLine);
          map.fitBounds(newRouteLine.getBounds());

        } catch (error) {
          // Error handling
        }
      };

      calculateRoute();
    }
  }, [start, end]);

  return (
    <div className="relative h-96 bg-gray-300" data-testid="map-container">
      {/* Mock Map Background */}
      <div 
        ref={mapRef}
        className="w-full h-full bg-cover bg-center relative"
        style={{
          backgroundImage: `linear-gradient(rgba(0,0,0,0.2), rgba(0,0,0,0.2)), url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="%23e5e7eb"/><path d="M0,150 Q100,100 200,150 T400,150" stroke="%23374151" stroke-width="2" fill="none"/><path d="M0,200 Q150,180 300,200 T400,200" stroke="%23374151" stroke-width="1" fill="none"/></svg>')`
        }}
      >
        <div className="absolute inset-0 bg-black bg-opacity-20"></div>
        
        {/* Current Location Pin */}
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
          <div className="w-8 h-8 bg-uber-black rounded-full flex items-center justify-center animate-bounce">
            <MapPin className="text-white text-sm" />
          </div>
        </div>
        
        {/* Destination Pin */}
        {destination && (
          <div className="absolute top-1/3 right-1/4 transform -translate-x-1/2 -translate-y-1/2">
            <div className="w-8 h-8 bg-uber-success rounded-full flex items-center justify-center">
              <MapPin className="text-white text-sm" />
            </div>
          </div>
        )}

        {/* Route Line */}
        {destination && (
          <svg className="absolute inset-0 w-full h-full" viewBox="0 0 400 300">
            <path 
              d="M200,150 Q250,100 300,120" 
              stroke="var(--uber-blue)" 
              strokeWidth="3" 
              fill="none" 
              strokeDasharray="5,5"
            />
          </svg>
        )}
      </div>

      {/* Map Controls */}
      <div className="absolute top-4 right-4 space-y-2" data-testid="map-controls">
        <Button 
          size="icon" 
          variant="outline" 
          className="w-10 h-10 bg-white rounded-full shadow-lg border-0"
          data-testid="button-center-location"
        >
          <Navigation className="h-4 w-4 text-uber-text" />
        </Button>
        <Button 
          size="icon" 
          variant="outline" 
          className="w-10 h-10 bg-white rounded-full shadow-lg border-0"
          data-testid="button-zoom-in"
        >
          <Plus className="h-4 w-4 text-uber-text" />
        </Button>
        <Button 
          size="icon" 
          variant="outline" 
          className="w-10 h-10 bg-white rounded-full shadow-lg border-0"
          data-testid="button-zoom-out"
        >
          <Minus className="h-4 w-4 text-uber-text" />
        </Button>
      </div>
    </div>
  );
}
