import type { CategoryKey, StatusKey } from "./reports";

export type NearbyCandidate = {
  id: string;
  title: string;
  group: CategoryKey;
  latitude: number;
  longitude: number;
  location: string;
  supportCount: number;
  status: StatusKey;
};

/** Distance in meters between two points (haversine). */
export function distanceMeters(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const rad = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * rad;
  const dLon = (b.longitude - a.longitude) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

export const NEARBY_RADIUS_METERS = 200;

export function findNearby(point: { latitude: number; longitude: number } | null, category: string, candidates: NearbyCandidate[], limit = 3) {
  if (!point || !category) return [];
  return candidates
    .filter((candidate) => candidate.group === category)
    .map((candidate) => ({ ...candidate, meters: distanceMeters(point, candidate) }))
    .filter((candidate) => candidate.meters <= NEARBY_RADIUS_METERS)
    .sort((a, b) => a.meters - b.meters)
    .slice(0, limit);
}
