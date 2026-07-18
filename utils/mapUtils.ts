// ─────────────────────────────────────────────
// Haversine formula — calculates great-circle distance in km
// between two lat/lng coordinate pairs
// ─────────────────────────────────────────────
export function haversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg: number): number {
  return deg * (Math.PI / 180);
}

// ─────────────────────────────────────────────
// Filters a list of farmers to those within `radiusKm`
// of a given coordinate. Farmers without lat/lng are excluded.
// ─────────────────────────────────────────────
export function filterByRadius<T extends { latitude?: number | null; longitude?: number | null }>(
  farmers: T[],
  userLat: number,
  userLng: number,
  radiusKm: number = 50
): T[] {
  return farmers.filter((f) => {
    if (f.latitude == null || f.longitude == null) return false;
    return haversineDistance(userLat, userLng, f.latitude, f.longitude) <= radiusKm;
  });
}
