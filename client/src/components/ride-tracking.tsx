import { ArrowLeft, Phone, MessageCircle, Share, AlertTriangle, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Location } from "@shared/schema";

interface RideTrackingProps {
  onBack: () => void;
  currentLocation: {
    address: string;
    lat: number;
    lng: number;
  };
  destination?: Location | null;
}

export default function RideTracking({ onBack, currentLocation, destination }: RideTrackingProps) {
  return (
    <div className="fixed inset-0 bg-white z-40 transform transition-transform duration-300" data-testid="ride-tracking">
      {/* Status Header */}
      <div className="bg-uber-success p-4 text-center" data-testid="status-header">
        <p className="text-white font-medium" data-testid="text-ride-status">
          Driver arriving
        </p>
        <p className="text-white text-sm opacity-90" data-testid="text-status-time">
          Estimated arrival: 2 mins
        </p>
      </div>

      {/* Map View (Tracking) */}
      <div className="h-64 bg-gray-300 relative" data-testid="tracking-map">
        <div 
          className="w-full h-full bg-cover bg-center relative"
          style={{
            backgroundImage: `linear-gradient(rgba(0,0,0,0.1), rgba(0,0,0,0.1)), url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="%23e5e7eb"/><path d="M0,150 Q100,100 200,150 T400,150" stroke="%23374151" stroke-width="2" fill="none"/><circle cx="133" cy="133" r="4" fill="%2305A081"/><circle cx="266" cy="200" r="3" fill="%23000000"/></svg>')`
          }}
        >
          <div className="absolute inset-0 bg-black bg-opacity-10"></div>
          
          {/* Moving Driver Pin */}
          <div className="absolute top-1/3 left-1/3 transform -translate-x-1/2 -translate-y-1/2">
            <div className="w-8 h-8 bg-uber-success rounded-full flex items-center justify-center animate-pulse">
              <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="currentColor">
                <path d="M19,17H21V19H19V17M19,7H21V9H19V7M3,15H15V17H3V15M3,7H15V9H3V7M21,3H3C1.9,3 1,3.9 1,5V19C1,20.1 1.9,21 3,21H21C22.1,21 23,20.1 23,19V5C23,3.9 22.1,3 21,3Z" />
              </svg>
            </div>
          </div>
          
          {/* Pickup Pin */}
          <div className="absolute top-2/3 right-1/3 transform -translate-x-1/2 -translate-y-1/2">
            <div className="w-6 h-6 bg-uber-black rounded-full flex items-center justify-center">
              <div className="w-2 h-2 bg-white rounded-full"></div>
            </div>
          </div>
        </div>
      </div>

      {/* Driver Info Panel */}
      <div className="p-4">
        <div className="bg-white rounded-xl shadow-sm border p-4 mb-4" data-testid="driver-info">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-gray-300 rounded-full mr-3 flex items-center justify-center">
                <span className="text-sm font-medium text-gray-600">BS</span>
              </div>
              <div>
                <p className="font-semibold text-uber-text" data-testid="text-driver-name">
                  Budi Santoso
                </p>
                <p className="text-sm text-gray-500" data-testid="text-driver-vehicle">
                  Toyota Avanza • B 1234 XYZ
                </p>
              </div>
            </div>
            <div className="flex space-x-2">
              <Button 
                size="icon" 
                variant="outline" 
                className="w-10 h-10 bg-uber-bg rounded-full border-0"
                data-testid="button-call-driver"
              >
                <Phone className="h-4 w-4 text-uber-text" />
              </Button>
              <Button 
                size="icon" 
                variant="outline" 
                className="w-10 h-10 bg-uber-bg rounded-full border-0"
                data-testid="button-message-driver"
              >
                <MessageCircle className="h-4 w-4 text-uber-text" />
              </Button>
            </div>
          </div>
        </div>

        {/* Trip Progress */}
        <div className="space-y-4 mb-6" data-testid="trip-progress">
          <div className="flex items-center">
            <div className="w-4 h-4 bg-uber-success rounded-full mr-4 flex-shrink-0 flex items-center justify-center">
              <Check className="h-2 w-2 text-white" />
            </div>
            <div className="flex-1">
              <p className="font-medium text-uber-text">Pickup location</p>
              <p className="text-sm text-gray-500" data-testid="text-pickup-location">
                {currentLocation.address}
              </p>
            </div>
          </div>
          
          <div className="flex items-center">
            <div className="w-4 h-4 bg-gray-300 rounded-full mr-4 flex-shrink-0"></div>
            <div className="flex-1">
              <p className="font-medium text-gray-400">Destination</p>
              <p className="text-sm text-gray-400" data-testid="text-destination-location">
                {destination?.address || "No destination selected"}
              </p>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="space-y-3" data-testid="quick-actions">
          <Button 
            variant="outline" 
            className="w-full bg-uber-bg text-uber-text py-3 rounded-xl font-medium border-0 h-auto"
            data-testid="button-share-trip"
          >
            <Share className="h-4 w-4 mr-2" />
            Share trip details
          </Button>
          <Button 
            variant="outline" 
            className="w-full bg-red-50 text-red-600 py-3 rounded-xl font-medium border-0 h-auto"
            data-testid="button-report-issue"
          >
            <AlertTriangle className="h-4 w-4 mr-2" />
            Report an issue
          </Button>
        </div>
      </div>

      {/* Back Button */}
      <Button 
        size="icon"
        variant="outline"
        className="absolute top-4 left-4 w-10 h-10 bg-white rounded-full shadow-lg border-0"
        onClick={onBack}
        data-testid="button-back-to-main"
      >
        <ArrowLeft className="h-4 w-4 text-uber-text" />
      </Button>
    </div>
  );
}
