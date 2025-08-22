/**
 * Calculate distance between two coordinates using Haversine formula
 * Returns distance in kilometers
 */
export function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371; // Radius of the Earth in kilometers
  const dLat = deg2rad(lat2 - lat1);
  const dLng = deg2rad(lng2 - lng1);
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * 
    Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  const distance = R * c; // Distance in kilometers
  
  return Math.round(distance * 10) / 10; // Round to 1 decimal place
}

function deg2rad(deg: number): number {
  return deg * (Math.PI/180);
}

/**
 * Calculate taxi fare based on Indonesian pricing structure
 * Rp 60,000 for first kilometer + Rp 5,000 for each additional kilometer
 */
export function calculateFare(distanceKm: number): {
  distance: number;
  baseFare: number;
  airportFare: number;
  additionalFare: number;
  totalFare: number;
  additionalKm: number;
} {
  const baseFare = 60000; // First kilometer
  const additionalKmRate = 5000; // Per additional kilometer
  const airportFare = 5000; // If it's from or going to airport
  const additionalKm = Math.max(0, distanceKm - 1);
  const additionalFare = additionalKm * additionalKmRate;
  const totalFare = baseFare + additionalFare;
  
  return {
    distance: distanceKm,
    baseFare,
    additionalFare,
    airportFare,
    totalFare,
    additionalKm: Math.round(additionalKm * 10) / 10
  };
}
