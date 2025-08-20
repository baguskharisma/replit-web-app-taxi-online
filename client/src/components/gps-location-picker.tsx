import { useState, useEffect, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Search, MapPin, Building, Plane, ShoppingBag, Navigation, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { gpsService, type Coordinates, type NominatimResult } from "@/lib/gps-service";
import { useToast } from "@/hooks/use-toast";
import type { Location } from "@shared/schema";

interface GPSLocationPickerProps {
  onClose: () => void;
  onSelectDestination: (location: Location) => void;
  currentLocation?: Coordinates | null;
}

const iconMap = {
  monument: MapPin,
  "shopping-bag": ShoppingBag,
  plane: Plane,
  building: Building,
};

// Debounce hook
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

export default function GPSLocationPicker({ 
  onClose, 
  onSelectDestination, 
  currentLocation 
}: GPSLocationPickerProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<NominatimResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [userLocation, setUserLocation] = useState<Coordinates | null>(currentLocation || null);
  const { toast } = useToast();

  const debouncedSearchQuery = useDebounce(searchQuery, 500);

  // Get popular locations from API
  const { data: locations = [], isLoading } = useQuery<Location[]>({
    queryKey: ["/api/locations"],
  });

  const popularLocations = locations.filter(loc => loc.category === "popular");
  const recentLocations = locations.filter(loc => loc.category === "recent");

  // Get current GPS location
  const getCurrentLocation = useCallback(async () => {
    try {
      const position = await gpsService.getCurrentPosition();
      setUserLocation(position);
      toast({
        title: "Location Found",
        description: "Your current location has been detected",
      });
    } catch (error) {
      toast({
        title: "Location Error",
        description: error instanceof Error ? error.message : "Unable to get your location",
        variant: "destructive",
      });
    }
  }, [toast]);

  // Search places when query changes
  useEffect(() => {
    if (debouncedSearchQuery.trim().length < 3) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const searchPlaces = async () => {
      setIsSearching(true);
      try {
        const results = await gpsService.searchPlaces(debouncedSearchQuery);
        setSearchResults(results);
      } catch (error) {
        console.error("Search error:", error);
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    };

    searchPlaces();
  }, [debouncedSearchQuery]);

  const handleLocationSelect = async (result: NominatimResult | Location) => {
    let location: Location;

    if ('place_id' in result) {
      // Nominatim result
      location = {
        id: `nominatim-${result.place_id}`,
        name: result.address?.road || result.display_name.split(',')[0] || "Selected Location",
        address: result.display_name,
        lat: parseFloat(result.lat),
        lng: parseFloat(result.lon),
        category: "search",
        icon: "building",
      };
    } else {
      // Existing location
      location = result;
    }

    onSelectDestination(location);
  };

  const handleUseCurrentLocation = async () => {
    try {
      const position = await gpsService.getCurrentPosition();
      const address = await gpsService.reverseGeocode(position);
      
      const location: Location = {
        id: `current-${Date.now()}`,
        name: "Current Location",
        address,
        lat: position.lat,
        lng: position.lng,
        category: "current",
        icon: "building",
      };

      onSelectDestination(location);
    } catch (error) {
      toast({
        title: "Location Error",
        description: error instanceof Error ? error.message : "Unable to get your location",
        variant: "destructive",
      });
    }
  };

  const clearSearch = () => {
    setSearchQuery("");
    setSearchResults([]);
  };

  return (
    <div className="fixed inset-0 bg-white z-50 transform transition-transform duration-300" data-testid="gps-location-picker">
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
        <div className="relative mb-4">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input 
            type="text" 
            placeholder="Search for places in Indonesia..." 
            className="w-full pl-12 pr-12 py-4 bg-uber-bg rounded-xl text-uber-text border-0"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            data-testid="input-search-location"
          />
          {searchQuery && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-2 top-1/2 transform -translate-y-1/2 h-8 w-8"
              onClick={clearSearch}
              data-testid="button-clear-search"
            >
              <X className="h-4 w-4 text-gray-400" />
            </Button>
          )}
        </div>

        {/* Current Location Button */}
        <Button
          variant="outline"
          className="w-full mb-6 p-4 bg-uber-bg rounded-xl border-0 text-left h-auto justify-start"
          onClick={handleUseCurrentLocation}
          data-testid="button-current-location"
        >
          <div className="w-10 h-10 bg-uber-blue rounded-lg flex items-center justify-center mr-4">
            <Navigation className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="font-medium text-uber-text">Use current location</p>
            <p className="text-sm text-gray-500">
              {userLocation ? "Location detected" : "Get your current position"}
            </p>
          </div>
        </Button>

        {isLoading ? (
          <div className="space-y-2" data-testid="loading-locations">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-uber-bg rounded-xl p-4 h-16 animate-pulse"></div>
            ))}
          </div>
        ) : searchQuery.trim().length >= 3 ? (
          /* Search Results */
          <div className="space-y-2" data-testid="search-results">
            {isSearching ? (
              <div className="text-center py-8">
                <div className="animate-spin w-8 h-8 border-2 border-uber-blue border-t-transparent rounded-full mx-auto mb-2"></div>
                <p className="text-gray-500">Searching places...</p>
              </div>
            ) : searchResults.length === 0 ? (
              <p className="text-gray-500 text-center py-8" data-testid="text-no-results">
                No places found for "{searchQuery}"
              </p>
            ) : (
              searchResults.map((result) => (
                <Button
                  key={result.place_id}
                  variant="ghost"
                  className="flex items-center w-full p-4 bg-uber-bg rounded-xl text-left h-auto justify-start"
                  onClick={() => handleLocationSelect(result)}
                  data-testid={`search-result-${result.place_id}`}
                >
                  <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center mr-4">
                    <MapPin className="h-5 w-5 text-uber-text" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-uber-text">
                      {result.address?.road || result.display_name.split(',')[0]}
                    </p>
                    <p className="text-sm text-gray-500 truncate">
                      {result.display_name}
                    </p>
                  </div>
                </Button>
              ))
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