import { useState, useEffect } from "react";
import LeafletMap from "@/components/leaflet-map";
import EnhancedBookingPanel from "@/components/enhanced-booking-panel";
import GPSLocationPicker from "@/components/gps-location-picker";
import LiveRideTracking from "@/components/live-ride-tracking";
import BottomNavigation from "@/components/bottom-navigation";
import { Button } from "@/components/ui/button";
import { Menu, User, MapPin } from "lucide-react";
import { gpsService, type Coordinates, type RouteResult } from "@/lib/gps-service";
import { useToast } from "@/hooks/use-toast";
import type { Location } from "@shared/schema";

export default function Home() {
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [showPickupPicker, setShowPickupPicker] = useState(false);
  const [showRideTracking, setShowRideTracking] = useState(false);
  const [selectedDestination, setSelectedDestination] = useState<Location | null>(null);
  const [selectedPickup, setSelectedPickup] = useState<Location | null>(null);
  const [currentLocation, setCurrentLocation] = useState<Coordinates | null>(null);
  const [routeData, setRouteData] = useState<RouteResult | null>(null);
  const [rideData, setRideData] = useState<any>(null);
  const [isLoadingLocation, setIsLoadingLocation] = useState(true);
  const [mapClickMode, setMapClickMode] = useState<'pickup' | 'destination' | null>(null);
  const { toast } = useToast();

  // Get user's current GPS location on component mount
  useEffect(() => {
    const getCurrentLocation = async () => {
      try {
        const position = await gpsService.getCurrentPosition();
        setCurrentLocation(position);
        toast({
          title: "Location Found",
          description: "Your current location has been detected",
        });
      } catch (error) {
        console.error("GPS error:", error);
        // Fallback to Jakarta coordinates if GPS fails
        setCurrentLocation({
          lat: -6.2088,
          lng: 106.8456
        });
        toast({
          title: "Location Notice",
          description: "Using default location. Please enable GPS for better accuracy.",
          variant: "destructive",
        });
      } finally {
        setIsLoadingLocation(false);
      }
    };

    getCurrentLocation();
  }, [toast]);

  const handleDestinationSelect = (location: Location) => {
    setSelectedDestination(location);
    setShowLocationPicker(false);
  };

  const handlePickupSelect = (location: Location) => {
    setSelectedPickup(location);
    setShowPickupPicker(false);
  };

  const handleMapClick = async (coords: Coordinates, type: 'pickup' | 'destination') => {
    try {
      // Reverse geocode to get address
      const address = await gpsService.reverseGeocode(coords);
      
      const location: Location = {
        id: `${type}-${Date.now()}`,
        name: address,
        address: address,
        lat: coords.lat,
        lng: coords.lng,
        category: 'custom',
        icon: 'map-pin'
      };

      if (type === 'pickup') {
        setSelectedPickup(location);
        toast({
          title: "Pickup Set",
          description: `Pickup location: ${address}`,
        });
      } else {
        setSelectedDestination(location);
        toast({
          title: "Destination Set", 
          description: `Destination: ${address}`,
        });
      }
      
      setMapClickMode(null);
    } catch (error) {
      console.error("Reverse geocoding failed:", error);
      toast({
        title: "Location Set",
        description: `${type === 'pickup' ? 'Pickup' : 'Destination'} set at ${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`,
      });
      
      const location: Location = {
        id: `${type}-${Date.now()}`,
        name: `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`,
        address: `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`,
        lat: coords.lat,
        lng: coords.lng,
        category: 'custom',
        icon: 'map-pin'
      };

      if (type === 'pickup') {
        setSelectedPickup(location);
      } else {
        setSelectedDestination(location);
      }
      
      setMapClickMode(null);
    }
  };

  const handleBookRide = (rideDataFromBooking: any) => {
    setRideData(rideDataFromBooking);
    setShowRideTracking(true);
  };

  const handleRouteCalculated = (route: RouteResult) => {
    setRouteData(route);
  };

  return (
    <>
      {/* Header */}
      <header className="bg-white p-4 shadow-sm relative z-20" data-testid="header-main">
        <div className="flex items-center justify-between">
          <Button 
            variant="outline" 
            size="icon" 
            className="rounded-full bg-uber-bg border-0"
            data-testid="button-menu"
          >
            <Menu className="h-4 w-4 text-uber-text" />
          </Button>
          <div className="flex-1 mx-4">
            <p className="text-xs text-gray-500">Current Location</p>
            <div className="flex items-center">
              {isLoadingLocation ? (
                <div className="animate-spin w-4 h-4 border-2 border-uber-blue border-t-transparent rounded-full mr-2"></div>
              ) : (
                <MapPin className="h-4 w-4 text-uber-blue mr-2" />
              )}
              <p className="text-sm font-medium text-uber-text" data-testid="text-current-location">
                {isLoadingLocation ? "Getting location..." : "Current Location"}
              </p>
            </div>
          </div>
          <Button 
            variant="outline" 
            size="icon" 
            className="rounded-full bg-uber-bg border-0"
            data-testid="button-profile"
          >
            <User className="h-4 w-4 text-uber-text" />
          </Button>
        </div>
      </header>

      {/* Map Click Mode Controls */}
      {!showRideTracking && (
        <div className="flex gap-2 mb-4 px-6">
          <Button
            variant={mapClickMode === 'pickup' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setMapClickMode(mapClickMode === 'pickup' ? null : 'pickup')}
            data-testid="button-map-pickup-mode"
          >
            <MapPin className="w-4 h-4 mr-2" />
            {mapClickMode === 'pickup' ? 'Cancel Pickup' : 'Set Pickup on Map'}
          </Button>
          <Button
            variant={mapClickMode === 'destination' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setMapClickMode(mapClickMode === 'destination' ? null : 'destination')}
            data-testid="button-map-destination-mode"
          >
            <MapPin className="w-4 h-4 mr-2" />
            {mapClickMode === 'destination' ? 'Cancel Destination' : 'Set Destination on Map'}
          </Button>
        </div>
      )}

      {/* Map instruction text */}
      {mapClickMode && (
        <div className="px-6 mb-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-sm text-blue-700" data-testid="text-map-instruction">
              Click on the map to set your {mapClickMode} location
            </p>
          </div>
        </div>
      )}

      {/* Leaflet Map View */}
      <LeafletMap
        currentLocation={currentLocation}
        destination={selectedDestination}
        selectedPickup={selectedPickup}
        routeData={routeData}
        onMapClick={handleMapClick}
        mapClickMode={mapClickMode}
        showRoute={!!selectedDestination}
        className="h-96"
        data-testid="leaflet-map"
      />

      {/* Enhanced Booking Panel */}
      <EnhancedBookingPanel
        currentLocation={currentLocation}
        selectedDestination={selectedDestination}
        selectedPickup={selectedPickup}
        onDestinationClick={() => setShowLocationPicker(true)}
        onPickupClick={() => setShowPickupPicker(true)}
        onBookRide={handleBookRide}
        onRouteCalculated={handleRouteCalculated}
        data-testid="enhanced-booking-panel"
      />

      {/* GPS Location Picker Modal for Destination */}
      {showLocationPicker && (
        <GPSLocationPicker
          onClose={() => setShowLocationPicker(false)}
          onSelectDestination={handleDestinationSelect}
          currentLocation={currentLocation}
          data-testid="gps-location-picker-destination"
        />
      )}

      {/* GPS Location Picker Modal for Pickup */}
      {showPickupPicker && (
        <GPSLocationPicker
          onClose={() => setShowPickupPicker(false)}
          onSelectDestination={handlePickupSelect}
          currentLocation={currentLocation}
          data-testid="gps-location-picker-pickup"
        />
      )}

      {/* Live Ride Tracking Modal */}
      {showRideTracking && (
        <LiveRideTracking
          onBack={() => setShowRideTracking(false)}
          currentLocation={currentLocation}
          destination={selectedDestination}
          rideData={rideData}
          data-testid="live-ride-tracking"
        />
      )}

      {/* Bottom Navigation */}
      <BottomNavigation currentTab="home" data-testid="bottom-navigation" />
    </>
  );
}
