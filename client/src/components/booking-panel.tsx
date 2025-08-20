import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Car, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { calculateDistance } from "@/lib/fare-calculator";
import { formatCurrency } from "@/lib/format-currency";
import { useToast } from "@/hooks/use-toast";
import type { Location } from "@shared/schema";

interface BookingPanelProps {
  currentLocation: {
    address: string;
    lat: number;
    lng: number;
  };
  selectedDestination?: Location | null;
  onDestinationClick: () => void;
  onBookRide: () => void;
}

interface FareEstimate {
  distance: number;
  baseFare: number;
  additionalFare: number;
  totalFare: number;
  additionalKm: number;
}

export default function BookingPanel({ 
  currentLocation, 
  selectedDestination, 
  onDestinationClick, 
  onBookRide 
}: BookingPanelProps) {
  const [selectedRideType, setSelectedRideType] = useState<"standard" | "premium">("standard");
  const [fareEstimate, setFareEstimate] = useState<FareEstimate | null>(null);
  const { toast } = useToast();

  const fareQuery = useQuery<FareEstimate>({
    queryKey: ["/api/fare/estimate", selectedDestination?.id],
    enabled: !!selectedDestination,
    queryFn: async () => {
      if (!selectedDestination) throw new Error("No destination selected");
      
      const distance = calculateDistance(
        currentLocation.lat,
        currentLocation.lng,
        selectedDestination.lat,
        selectedDestination.lng
      );

      const response = await fetch("/api/fare/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ distance }),
      });

      if (!response.ok) throw new Error("Failed to calculate fare");
      return response.json();
    },
  });

  const bookRideMutation = useMutation({
    mutationFn: async () => {
      if (!selectedDestination || !fareEstimate) {
        throw new Error("Missing destination or fare estimate");
      }

      const response = await fetch("/api/rides", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: "current", // In real app, get from auth
          pickupAddress: currentLocation.address,
          pickupLat: currentLocation.lat,
          pickupLng: currentLocation.lng,
          destinationAddress: selectedDestination.address,
          destinationLat: selectedDestination.lat,
          destinationLng: selectedDestination.lng,
          distance: fareEstimate.distance,
          baseFare: fareEstimate.baseFare,
          additionalFare: fareEstimate.additionalFare,
          totalFare: fareEstimate.totalFare * (selectedRideType === "premium" ? 1.3 : 1),
          status: "requested",
          driverName: "Budi Santoso",
          driverVehicle: selectedRideType === "premium" ? "Toyota Camry" : "Toyota Avanza",
          driverLicensePlate: "B 1234 XYZ",
          driverRating: 4.9,
        }),
      });

      if (!response.ok) throw new Error("Failed to book ride");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Ride Booked!",
        description: "Your driver is on the way",
      });
      onBookRide();
    },
    onError: () => {
      toast({
        title: "Booking Failed",
        description: "Please try again",
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    if (fareQuery.data) {
      setFareEstimate(fareQuery.data);
    }
  }, [fareQuery.data]);

  const getRidePrice = (basePrice: number) => {
    return selectedRideType === "premium" ? Math.round(basePrice * 1.3) : basePrice;
  };

  const handleBookRide = () => {
    if (selectedDestination && fareEstimate) {
      bookRideMutation.mutate();
    }
  };

  return (
    <div className="bg-white rounded-t-3xl shadow-2xl relative z-10 -mt-8" data-testid="booking-panel">
      {/* Drag Handle */}
      <div className="flex justify-center pt-3 pb-2">
        <div className="w-12 h-1 bg-gray-300 rounded-full"></div>
      </div>

      <div className="p-6 pb-8">
        {/* Ride Type Selection */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-uber-text mb-4" data-testid="text-choose-ride">
            Choose your ride
          </h3>
          <div className="space-y-3">
            {/* Standard Ride */}
            <div 
              className={`flex items-center p-4 rounded-xl cursor-pointer border-2 transition-colors ${
                selectedRideType === "standard" 
                  ? "border-uber-blue bg-uber-bg" 
                  : "border-gray-200 bg-white"
              }`}
              onClick={() => setSelectedRideType("standard")}
              data-testid="ride-type-standard"
            >
              <div className="w-12 h-12 bg-uber-black rounded-lg flex items-center justify-center mr-4">
                <Car className="text-white h-6 w-6" />
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-medium text-uber-text">TaxiGo</p>
                    <p className="text-sm text-gray-500">Standard taxi ride</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-uber-text" data-testid="text-standard-price">
                      {fareEstimate ? formatCurrency(getRidePrice(fareEstimate.totalFare)) : "Rp 65,000"}
                    </p>
                    <p className="text-xs text-gray-500">2-3 mins away</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Premium Ride */}
            <div 
              className={`flex items-center p-4 rounded-xl cursor-pointer border-2 transition-colors ${
                selectedRideType === "premium" 
                  ? "border-uber-blue bg-uber-bg" 
                  : "border-gray-200 bg-white"
              }`}
              onClick={() => setSelectedRideType("premium")}
              data-testid="ride-type-premium"
            >
              <div className="w-12 h-12 bg-uber-accent rounded-lg flex items-center justify-center mr-4">
                <Car className="text-white h-6 w-6" />
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-medium text-uber-text">TaxiGo Premium</p>
                    <p className="text-sm text-gray-500">Comfort & AC</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-uber-text" data-testid="text-premium-price">
                      {fareEstimate ? formatCurrency(getRidePrice(fareEstimate.totalFare)) : "Rp 85,000"}
                    </p>
                    <p className="text-xs text-gray-500">4-5 mins away</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Location Inputs */}
        <div className="space-y-3 mb-6">
          <div className="flex items-center">
            <div className="w-3 h-3 bg-uber-success rounded-full mr-4 flex-shrink-0"></div>
            <div className="flex-1 p-4 bg-uber-bg rounded-xl">
              <p className="text-sm text-gray-500">From</p>
              <p className="font-medium text-uber-text" data-testid="text-pickup-address">
                {currentLocation.address}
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
                  {selectedDestination ? selectedDestination.address : "Where to?"}
                </p>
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
                {fareEstimate.distance.toFixed(1)} km
              </span>
            </div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-gray-600">First kilometer</span>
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
            <hr className="my-2" />
            <div className="flex justify-between items-center">
              <span className="font-medium text-uber-text">Total Fare</span>
              <span className="font-semibold text-uber-text text-lg" data-testid="text-total-fare">
                {formatCurrency(getRidePrice(fareEstimate.totalFare))}
              </span>
            </div>
          </div>
        )}

        {/* Book Ride Button */}
        <Button 
          className="w-full bg-uber-black text-white py-4 rounded-xl font-semibold disabled:bg-gray-300 disabled:text-gray-500 h-auto"
          disabled={!selectedDestination || bookRideMutation.isPending}
          onClick={handleBookRide}
          data-testid="button-book-ride"
        >
          {bookRideMutation.isPending 
            ? "Booking..." 
            : selectedDestination 
              ? `Book TaxiGo • ${fareEstimate ? formatCurrency(getRidePrice(fareEstimate.totalFare)) : "..."}`
              : "Choose destination to book"
          }
        </Button>
      </div>
    </div>
  );
}
