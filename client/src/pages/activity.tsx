import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { formatCurrency } from "@/lib/format-currency";
import type { Ride } from "@shared/schema";

export default function Activity() {
  const [, setLocation] = useLocation();

  const { data: rides = [], isLoading } = useQuery<Ride[]>({
    queryKey: ["/api/users/current/rides"],
  });

  const handleRebook = (ride: Ride) => {
    // Navigate back to home with pre-selected destination
    setLocation("/");
  };

  if (isLoading) {
    return (
      <div className="p-4" data-testid="loading-activity">
        <div className="animate-pulse space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-uber-bg rounded-xl p-4 h-24"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white" data-testid="activity-page">
      <div className="p-4">
        <div className="flex items-center mb-6">
          <Button 
            variant="outline" 
            size="icon" 
            className="rounded-full bg-uber-bg border-0 mr-4"
            onClick={() => setLocation("/")}
            data-testid="button-back"
          >
            <ArrowLeft className="h-4 w-4 text-uber-text" />
          </Button>
          <h2 className="text-lg font-semibold text-uber-text" data-testid="text-page-title">
            Your trips
          </h2>
        </div>

        {rides.length === 0 ? (
          <div className="text-center py-12" data-testid="empty-state-rides">
            <p className="text-gray-500 text-lg mb-2">No rides yet</p>
            <p className="text-gray-400 text-sm">Start by booking your first ride!</p>
          </div>
        ) : (
          <div className="space-y-4" data-testid="rides-list">
            {rides.map((ride) => (
              <div 
                key={ride.id} 
                className="bg-uber-bg rounded-xl p-4"
                data-testid={`ride-item-${ride.id}`}
              >
                <div className="flex justify-between items-start mb-3">
                  <div className="flex-1">
                    <div className="flex items-center mb-2">
                      <div className="w-2 h-2 bg-uber-success rounded-full mr-2"></div>
                      <p className="font-medium text-uber-text text-sm" data-testid="text-pickup">
                        {ride.pickupAddress}
                      </p>
                    </div>
                    <div className="flex items-center">
                      <div className="w-2 h-2 bg-red-500 rounded-full mr-2"></div>
                      <p className="text-uber-text text-sm" data-testid="text-destination">
                        {ride.destinationAddress}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-uber-text" data-testid="text-fare">
                      {formatCurrency(ride.totalFare)}
                    </p>
                    <p className="text-xs text-gray-500" data-testid="text-date">
                      {new Date(ride.createdAt!).toLocaleDateString('id-ID', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <div className="flex items-center">
                    <div className="w-6 h-6 bg-gray-300 rounded-full mr-2"></div>
                    <p className="text-sm text-gray-600" data-testid="text-driver">
                      {ride.driverName || "Driver"}
                    </p>
                  </div>
                  <Button 
                    variant="link" 
                    size="sm" 
                    className="text-uber-blue p-0 h-auto"
                    onClick={() => handleRebook(ride)}
                    data-testid={`button-rebook-${ride.id}`}
                  >
                    Book again
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
