import { useState, useEffect, useRef } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Car, MapPin, Clock, Route } from "lucide-react";
import { Button } from "@/components/ui/button";
import { gpsService, type Coordinates, type RouteResult } from "@/lib/gps-service";
import { VEHICLE_TYPES, calculateVehicleFare } from "@/lib/vehicle-types";
import { formatCurrency } from "@/lib/format-currency";
import { useToast } from "@/hooks/use-toast";
import type { Location } from "@shared/schema";

interface EnhancedBookingPanelProps {
  currentLocation: Coordinates | null;
  selectedDestination?: Location | null;
  onDestinationClick: () => void;
  onPickupClick: () => void;
  onBookRide: (rideData: any) => void;
  onRouteCalculated?: (route: RouteResult) => void;
  selectedPickup?: Location | null;
}

interface FareEstimate {
  distance: number;
  baseFare: number;
  additionalFare: number;
  totalFare: number;
  additionalKm: number;
  airportFare?: number; // Added airportFare
}

export default function EnhancedBookingPanel({ 
  currentLocation, 
  selectedDestination, 
  onDestinationClick, 
  onPickupClick,
  onBookRide,
  onRouteCalculated,
  selectedPickup
}: EnhancedBookingPanelProps) {
  const [selectedVehicleType, setSelectedVehicleType] = useState<string>("M");
  const [fareEstimate, setFareEstimate] = useState<FareEstimate | null>(null);
  const [routeData, setRouteData] = useState<RouteResult | null>(null);
  const [isCalculatingRoute, setIsCalculatingRoute] = useState(false);
  const lastRouteCalculationRef = useRef<string>("");
  const { toast } = useToast();

  // Calculate route and fare when pickup or destination changes (with proper debounce)
  useEffect(() => {
    const pickupLocation = selectedPickup ? { lat: selectedPickup.lat, lng: selectedPickup.lng } : currentLocation;

    if (!pickupLocation || !selectedDestination) {
      setRouteData(null);
      setFareEstimate(null);
      return;
    }

    // Only calculate if we have valid coordinates
    if (typeof pickupLocation.lat !== 'number' || typeof pickupLocation.lng !== 'number' ||
        typeof selectedDestination.lat !== 'number' || typeof selectedDestination.lng !== 'number') {
      return;
    }

    // Create a stable key for the current route to prevent duplicate calculations
    const routeKey = `${pickupLocation.lat.toFixed(4)},${pickupLocation.lng.toFixed(4)}-${selectedDestination.lat.toFixed(4)},${selectedDestination.lng.toFixed(4)}`;

    // Skip if we've already calculated this exact route
    if (lastRouteCalculationRef.current === routeKey) {
      return;
    }

    const calculateRoute = async () => {
      setIsCalculatingRoute(true);
      try {
        // Get route from GPS service
        const route = await gpsService.getRoute(
          pickupLocation,
          { lat: selectedDestination.lat, lng: selectedDestination.lng }
        );

        setRouteData(route);
        if (onRouteCalculated) {
          onRouteCalculated(route);
        }

        // Calculate fare based on route distance with airport detection
        const pickupAddress = selectedPickup?.address || "Current Location";
        const destinationAddress = selectedDestination.address;
        
        const response = await fetch("/api/fare/estimate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            distance: route.distance, 
            pickupAddress,
            destinationAddress
          }),
        });

        if (response.ok) {
          const fare = await response.json();
          setFareEstimate(fare);
          lastRouteCalculationRef.current = routeKey; // Mark this route as calculated
        }
      } catch (error) {
        console.error("Route calculation error:", error);
        toast({
          title: "Route Error",
          description: "Unable to calculate route. Using straight-line distance.",
          variant: "destructive",
        });

        // Fallback to straight-line distance
        const distance = gpsService.calculateDistance(
          pickupLocation,
          { lat: selectedDestination.lat, lng: selectedDestination.lng }
        );

        const pickupAddress = selectedPickup?.address || "Current Location";
        const destinationAddress = selectedDestination.address;
        
        const response = await fetch("/api/fare/estimate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            distance, 
            pickupAddress,
            destinationAddress
          }),
        });

        if (response.ok) {
          const fare = await response.json();
          setFareEstimate(fare);
          lastRouteCalculationRef.current = routeKey; // Mark this route as calculated
        }
      } finally {
        setIsCalculatingRoute(false);
      }
    };

    // Debounce to prevent excessive API calls - only calculate once per route change
    const timeoutId = setTimeout(calculateRoute, 2000);
    return () => clearTimeout(timeoutId);
  }, [
    selectedPickup?.id, 
    selectedDestination?.id, 
    currentLocation ? `${currentLocation.lat.toFixed(4)},${currentLocation.lng.toFixed(4)}` : null
  ]);

  const bookRideMutation = useMutation({
    mutationFn: async () => {
      const pickupLocation = selectedPickup ? { lat: selectedPickup.lat, lng: selectedPickup.lng } : currentLocation;

      if (!selectedDestination || !fareEstimate || !pickupLocation) {
        throw new Error("Missing required data for booking");
      }

      const selectedVehicle = VEHICLE_TYPES.find(v => v.id === selectedVehicleType);
      const finalFare = calculateVehicleFare(fareEstimate.totalFare, selectedVehicleType);

      let pickupAddress;

      if (selectedPickup) {
        pickupAddress = selectedPickup.address;
      } else {
        try {
          pickupAddress = await gpsService.reverseGeocode(currentLocation!);
        } catch (error) {
          console.error("Reverse geocoding failed:", error);
          pickupAddress = `${currentLocation!.lat}, ${currentLocation!.lng}`;
        }
      }

      const rideData = {
        userId: "current", // In real app, get from auth
        pickupAddress: selectedPickup?.address || "Current Location",
        pickupLat: pickupLocation.lat,
        pickupLng: pickupLocation.lng,
        destinationAddress: selectedDestination.address,
        destinationLat: selectedDestination.lat,
        destinationLng: selectedDestination.lng,
        distance: fareEstimate.distance,
        baseFare: fareEstimate.baseFare,
        additionalFare: fareEstimate.additionalFare,
        airportFare: fareEstimate.airportFare || 0, // Added airportFare
        totalFare: getVehicleFare(fareEstimate.totalFare, selectedVehicleType),
        vehicleType: selectedVehicleType,
        vehicleMultiplier: VEHICLE_TYPES.find(v => v.id === selectedVehicleType)?.multiplier || 1.0,
        routeCoordinates: routeData ? JSON.stringify(routeData.coordinates) : null,
        estimatedDuration: routeData?.duration || Math.round(fareEstimate.distance * 2.5),
        status: "requested",
        driverName: "Budi Santoso",
        driverVehicle: VEHICLE_TYPES.find(v => v.id === selectedVehicleType)?.name || "Standard Vehicle",
        driverLicensePlate: "B 1234 XYZ",
        driverRating: 4.9,
      };

      const response = await fetch("/api/rides", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(rideData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error("Booking failed:", errorData);
        throw new Error(errorData.message || "Failed to book ride");
      }
      return { rideData, response: await response.json() };
    },
    onSuccess: (data) => {
      toast({
        title: "Ride Booked!",
        description: "Your driver is on the way",
      });
      onBookRide(data.rideData);
    },
    onError: () => {
      toast({
        title: "Booking Failed",
        description: "Please try again",
        variant: "destructive",
      });
    },
  });

  const getVehiclePrice = (basePrice: number, vehicleId: string) => {
    return calculateVehicleFare(basePrice, vehicleId);
  };

  const handleBookRide = () => {
    if (selectedDestination && fareEstimate && currentLocation) {
      bookRideMutation.mutate();
    }
  };

  return (
    <div className="bg-white rounded-t-3xl shadow-2xl relative z-10 -mt-8" data-testid="enhanced-booking-panel">
      {/* Drag Handle */}
      <div className="flex justify-center pt-3 pb-2">
        <div className="w-12 h-1 bg-gray-300 rounded-full"></div>
      </div>

      <div className="p-6 pb-8">
        {/* Route Info */}
        {routeData && (
          <div className="bg-uber-bg rounded-xl p-4 mb-4" data-testid="route-info">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <Route className="h-5 w-5 text-uber-blue mr-2" />
                <div>
                  <p className="font-medium text-uber-text">Route calculated</p>
                  <p className="text-sm text-gray-500">
                    {routeData.distance.toFixed(1)} km • {Math.round(routeData.duration)} min
                  </p>
                </div>
              </div>
              {isCalculatingRoute && (
                <div className="animate-spin w-5 h-5 border-2 border-uber-blue border-t-transparent rounded-full"></div>
              )}
            </div>
          </div>
        )}

        {/* Vehicle Type Selection */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-uber-text mb-4" data-testid="text-choose-ride">
            Choose your ride
          </h3>
          <div className="space-y-3">
            {VEHICLE_TYPES.map((vehicle) => (
              <div 
                key={vehicle.id}
                className={`flex items-center p-4 rounded-xl cursor-pointer border-2 transition-colors ${
                  selectedVehicleType === vehicle.id 
                    ? "border-uber-blue bg-uber-bg" 
                    : "border-gray-200 bg-white"
                }`}
                onClick={() => setSelectedVehicleType(vehicle.id)}
                data-testid={`ride-type-${vehicle.id}`}
              >
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center mr-4 ${
                  vehicle.id === "M" ? "bg-uber-black" : 
                  vehicle.id === "L" ? "bg-uber-blue" : "bg-uber-accent"
                }`}>
                  <Car className="text-white h-6 w-6" />
                </div>
                <div className="flex-1">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-medium text-uber-text">{vehicle.name}</p>
                      <p className="text-sm text-gray-500">{vehicle.description}</p>
                      <p className="text-xs text-gray-400">
                        {vehicle.features.slice(0, 2).join(" • ")}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-uber-text" data-testid={`text-${vehicle.id}-price`}>
                        {fareEstimate ? formatCurrency(getVehiclePrice(fareEstimate.totalFare, vehicle.id)) : "..."}
                      </p>
                      <p className="text-xs text-gray-500">{vehicle.estimatedArrival}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Location Inputs */}
        <div className="space-y-3 mb-6">
          <div className="flex items-center">
            <div className="w-3 h-3 bg-uber-success rounded-full mr-4 flex-shrink-0"></div>
            <div 
              className="flex-1 p-4 bg-uber-bg rounded-xl cursor-pointer hover:bg-gray-100 transition-colors"
              onClick={onPickupClick}
              data-testid="button-select-pickup"
            >
              <p className="text-sm text-gray-500">From</p>
              <p className="font-medium text-uber-text" data-testid="text-pickup-address">
                {selectedPickup ? selectedPickup.address : 
                 currentLocation ? "Current Location" : "Select pickup location"}
              </p>
            </div>
          </div>

          <div className="flex items-center">
            <div className="w-3 h-3 bg-red-500 rounded-full mr-4 flex-shrink-0"></div>
            <Button
              variant="ghost"
              className="flex-1 p-4 bg-uber-bg rounded-xl text-left h-auto justify-start"
              onClick={onDestinationClick}
              data-testid="button-select-destination"
            >
              <div>
                <p className="text-sm text-gray-500">To</p>
                <p className={`font-medium ${selectedDestination ? 'text-uber-text' : 'text-gray-400'}`}>
                  {selectedDestination ? selectedDestination.name : "Where to?"}
                </p>
                {selectedDestination && (
                  <p className="text-xs text-gray-500 truncate">{selectedDestination.address}</p>
                )}
              </div>
            </Button>
          </div>
        </div>

        {/* Fare Breakdown */}
        {fareEstimate && (
          <div className="bg-uber-bg rounded-xl p-4 mb-6" data-testid="fare-breakdown">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-gray-600">Distance</span>
              <span className="text-sm font-medium" data-testid="text-distance">
                {routeData ? routeData.distance.toFixed(1) : fareEstimate.distance.toFixed(1)} km
              </span>
            </div>
            {routeData && (
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm text-gray-600">Estimated time</span>
                <span className="text-sm" data-testid="text-duration">
                  {Math.round(routeData.duration)} minutes
                </span>
              </div>
            )}
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-gray-600">Base fare</span>
              <span className="text-sm" data-testid="text-base-fare">
                {formatCurrency(fareEstimate.baseFare)}
              </span>
            </div>
            {fareEstimate.additionalKm > 0 && (
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm text-gray-600">
                  Additional {fareEstimate.additionalKm.toFixed(1)} km
                </span>
                <span className="text-sm" data-testid="text-additional-fare">
                  {formatCurrency(fareEstimate.additionalFare)}
                </span>
              </div>
            )}
            {fareEstimate.airportFare !== undefined && fareEstimate.airportFare > 0 && (
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm text-gray-600">Airport fare</span>
                <span className="text-sm" data-testid="text-airport-fare">
                  {formatCurrency(fareEstimate.airportFare)}
                </span>
              </div>
            )}
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-gray-600">
                Vehicle multiplier ({VEHICLE_TYPES.find(v => v.id === selectedVehicleType)?.multiplier}x)
              </span>
              <span className="text-sm" data-testid="text-vehicle-multiplier">
                +{formatCurrency(getVehiclePrice(fareEstimate.totalFare, selectedVehicleType) - fareEstimate.totalFare)}
              </span>
            </div>
            <hr className="my-2" />
            <div className="flex justify-between items-center">
              <span className="font-medium text-uber-text">Total Fare</span>
              <span className="font-semibold text-uber-text text-lg" data-testid="text-total-fare">
                {formatCurrency(getVehiclePrice(fareEstimate.totalFare, selectedVehicleType))}
              </span>
            </div>
          </div>
        )}

        {/* Book Ride Button */}
        <Button 
          className="w-full bg-uber-black text-white py-4 rounded-xl font-semibold disabled:bg-gray-300 disabled:text-gray-500 h-auto"
          disabled={!selectedDestination || !currentLocation || bookRideMutation.isPending || isCalculatingRoute}
          onClick={handleBookRide}
          data-testid="button-book-ride"
        >
          {bookRideMutation.isPending 
            ? "Booking..." 
            : isCalculatingRoute
              ? "Calculating route..."
              : selectedDestination && currentLocation && fareEstimate
                ? `Book ${VEHICLE_TYPES.find(v => v.id === selectedVehicleType)?.name} • ${formatCurrency(getVehiclePrice(fareEstimate.totalFare, selectedVehicleType))}`
                : !currentLocation
                  ? "Getting your location..."
                  : "Choose destination to book"
          }
        </Button>
      </div>
    </div>
  );
}