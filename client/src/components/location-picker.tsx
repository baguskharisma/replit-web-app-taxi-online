import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Search, MapPin, Building, Plane, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Location } from "@shared/schema";

interface LocationPickerProps {
  onClose: () => void;
  onSelectDestination: (location: Location) => void;
}

const iconMap = {
  monument: MapPin,
  "shopping-bag": ShoppingBag,
  plane: Plane,
  building: Building,
};

export default function LocationPicker({ onClose, onSelectDestination }: LocationPickerProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const { data: locations = [], isLoading } = useQuery<Location[]>({
    queryKey: ["/api/locations"],
  });

  const popularLocations = locations.filter(loc => loc.category === "popular");
  const recentLocations = locations.filter(loc => loc.category === "recent");

  const filteredLocations = searchQuery 
    ? locations.filter(loc => 
        loc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        loc.address.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

  const handleLocationSelect = (location: Location) => {
    onSelectDestination(location);
  };

  return (
    <div className="fixed inset-0 bg-white z-50 transform transition-transform duration-300" data-testid="location-picker">
      <div className="p-4">
        <div className="flex items-center mb-6">
          <Button 
            variant="outline" 
            size="icon" 
            className="rounded-full bg-uber-bg border-0 mr-4"
            onClick={onClose}
            data-testid="button-close-picker"
          >
            <ArrowLeft className="h-4 w-4 text-uber-text" />
          </Button>
          <h2 className="text-lg font-semibold text-uber-text" data-testid="text-picker-title">
            Choose destination
          </h2>
        </div>

        {/* Search Input */}
        <div className="relative mb-6">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input 
            type="text" 
            placeholder="Search for a place..." 
            className="w-full pl-12 pr-4 py-4 bg-uber-bg rounded-xl text-uber-text border-0"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            data-testid="input-search-location"
          />
        </div>

        {isLoading ? (
          <div className="space-y-2" data-testid="loading-locations">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-uber-bg rounded-xl p-4 h-16 animate-pulse"></div>
            ))}
          </div>
        ) : searchQuery ? (
          /* Search Results */
          <div className="space-y-2" data-testid="search-results">
            {filteredLocations.length === 0 ? (
              <p className="text-gray-500 text-center py-8" data-testid="text-no-results">
                No locations found
              </p>
            ) : (
              filteredLocations.map((location) => {
                const IconComponent = iconMap[location.icon as keyof typeof iconMap] || MapPin;
                return (
                  <Button
                    key={location.id}
                    variant="ghost"
                    className="flex items-center w-full p-4 bg-uber-bg rounded-xl text-left h-auto justify-start"
                    onClick={() => handleLocationSelect(location)}
                    data-testid={`location-${location.id}`}
                  >
                    <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center mr-4">
                      <IconComponent className="h-5 w-5 text-uber-text" />
                    </div>
                    <div>
                      <p className="font-medium text-uber-text">{location.name}</p>
                      <p className="text-sm text-gray-500">{location.address}</p>
                    </div>
                  </Button>
                );
              })
            )}
          </div>
        ) : (
          <>
            {/* Popular Destinations */}
            {popularLocations.length > 0 && (
              <div className="mb-6">
                <h3 className="text-sm font-medium text-gray-600 mb-3" data-testid="text-popular-destinations">
                  Popular destinations
                </h3>
                <div className="space-y-2" data-testid="popular-locations">
                  {popularLocations.map((location) => {
                    const IconComponent = iconMap[location.icon as keyof typeof iconMap] || MapPin;
                    return (
                      <Button
                        key={location.id}
                        variant="ghost"
                        className="flex items-center w-full p-4 bg-uber-bg rounded-xl text-left h-auto justify-start"
                        onClick={() => handleLocationSelect(location)}
                        data-testid={`popular-location-${location.id}`}
                      >
                        <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center mr-4">
                          <IconComponent className="h-5 w-5 text-uber-text" />
                        </div>
                        <div>
                          <p className="font-medium text-uber-text">{location.name}</p>
                          <p className="text-sm text-gray-500">{location.address}</p>
                        </div>
                      </Button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Recent Places */}
            {recentLocations.length > 0 && (
              <div>
                <h3 className="text-sm font-medium text-gray-600 mb-3" data-testid="text-recent-places">
                  Recent places
                </h3>
                <div className="space-y-2" data-testid="recent-locations">
                  {recentLocations.map((location) => {
                    const IconComponent = iconMap[location.icon as keyof typeof iconMap] || Building;
                    return (
                      <Button
                        key={location.id}
                        variant="ghost"
                        className="flex items-center w-full p-4 bg-uber-bg rounded-xl text-left h-auto justify-start"
                        onClick={() => handleLocationSelect(location)}
                        data-testid={`recent-location-${location.id}`}
                      >
                        <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center mr-4">
                          <IconComponent className="h-5 w-5 text-uber-text" />
                        </div>
                        <div>
                          <p className="font-medium text-uber-text">{location.name}</p>
                          <p className="text-sm text-gray-500">{location.address}</p>
                        </div>
                      </Button>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
