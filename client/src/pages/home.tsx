import { useState } from "react";
import MapView from "@/components/map-view";
import BookingPanel from "@/components/booking-panel";
import LocationPicker from "@/components/location-picker";
import RideTracking from "@/components/ride-tracking";
import BottomNavigation from "@/components/bottom-navigation";
import { Button } from "@/components/ui/button";
import { Menu, User } from "lucide-react";
import type { Location } from "@shared/schema";

export default function Home() {
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [showRideTracking, setShowRideTracking] = useState(false);
  const [selectedDestination, setSelectedDestination] = useState<Location | null>(null);
  const [currentLocation] = useState({
    address: "Jl. Sudirman, Jakarta",
    lat: -6.2088,
    lng: 106.8456
  });

  const handleDestinationSelect = (location: Location) => {
    setSelectedDestination(location);
    setShowLocationPicker(false);
  };

  const handleBookRide = () => {
    setShowRideTracking(true);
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
            <p className="text-sm font-medium text-uber-text" data-testid="text-current-location">
              {currentLocation.address}
            </p>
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

      {/* Map View */}
      <MapView 
        currentLocation={currentLocation}
        destination={selectedDestination}
        data-testid="map-view"
      />

      {/* Booking Panel */}
      <BookingPanel
        currentLocation={currentLocation}
        selectedDestination={selectedDestination}
        onDestinationClick={() => setShowLocationPicker(true)}
        onBookRide={handleBookRide}
        data-testid="booking-panel"
      />

      {/* Location Picker Modal */}
      {showLocationPicker && (
        <LocationPicker
          onClose={() => setShowLocationPicker(false)}
          onSelectDestination={handleDestinationSelect}
          data-testid="location-picker"
        />
      )}

      {/* Ride Tracking Modal */}
      {showRideTracking && (
        <RideTracking
          onBack={() => setShowRideTracking(false)}
          currentLocation={currentLocation}
          destination={selectedDestination}
          data-testid="ride-tracking"
        />
      )}

      {/* Bottom Navigation */}
      <BottomNavigation currentTab="home" data-testid="bottom-navigation" />
    </>
  );
}
