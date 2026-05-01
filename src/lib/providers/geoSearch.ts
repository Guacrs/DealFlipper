import type { ListingBoundingBoxInput, RawListing } from "./types";

/**
 * Rough haversine distance in miles between two coordinates.
 */
export function distanceMiles(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const r = 3958.7613;
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return r * c;
}

function deg2rad(d: number) {
  return (d * Math.PI) / 180;
}

/**
 * Provider-side filter: listing must intersect bbox when coords exist, otherwise pass through (no bbox / no coords).
 */
export function listingInBoundingBox(
  listing: Pick<RawListing, "latitude" | "longitude">,
  bbox: ListingBoundingBoxInput | undefined,
): boolean {
  if (!bbox) return true;
  const lat = listing.latitude;
  const lon = listing.longitude;
  if (lat == null || lon == null) return true;

  let south = bbox.south;
  let north = bbox.north;
  if (south > north) {
    south = bbox.north;
    north = bbox.south;
  }
  let west = bbox.west;
  let east = bbox.east;
  if (west > east) {
    east = bbox.west;
    west = bbox.east;
  }

  const latOk = lat >= south && lat <= north;
  const lonCrossesDateLine = west > east;
  const lonOk = lonCrossesDateLine ? lon >= west || lon <= east : lon >= west && lon <= east;
  return latOk && lonOk;
}

/**
 * Radius filter around center when both center and radius are set.
 */
export function listingWithinRadius(
  listing: Pick<RawListing, "latitude" | "longitude">,
  centerLat: number | undefined,
  centerLng: number | undefined,
  radiusMiles: number | undefined,
): boolean {
  if (centerLat == null || centerLng == null || radiusMiles == null || radiusMiles <= 0) return true;
  const lat = listing.latitude;
  const lon = listing.longitude;
  if (lat == null || lon == null) return true;
  return distanceMiles(centerLat, centerLng, lat, lon) <= radiusMiles;
}
