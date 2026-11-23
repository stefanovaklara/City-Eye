/**
 * Address <-> coordinates via OpenStreetMap Nominatim. Server-side only, one request per
 * report, identified as required by the Nominatim usage policy. Failures are non-fatal:
 * the report is simply saved without a map position.
 */
const ENDPOINT = "https://nominatim.openstreetmap.org";

function headers(language: string) {
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  return { "User-Agent": site ? `CityEye/1.0 (+${site})` : "CityEye/1.0", "Accept-Language": language };
}

export type Coordinates = { latitude: number; longitude: number };

export function parseCoordinates(latitude: unknown, longitude: unknown): Coordinates | null {
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (latitude === null || latitude === "" || longitude === null || longitude === "") return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { latitude: Math.round(lat * 1e6) / 1e6, longitude: Math.round(lng * 1e6) / 1e6 };
}

/** Most reports are from North Macedonia, so look there first and only then worldwide. */
export async function geocodeAddress(address: string, language = "mk,en"): Promise<Coordinates | null> {
  return (await searchAddress(address, language, "mk")) ?? (await searchAddress(address, language));
}

async function searchAddress(address: string, language: string, country?: string): Promise<Coordinates | null> {
  try {
    const url = `${ENDPOINT}/search?format=jsonv2&limit=1&q=${encodeURIComponent(address)}${country ? `&countrycodes=${country}` : ""}`;
    const response = await fetch(url, { headers: headers(language), signal: AbortSignal.timeout(4000), cache: "no-store" });
    if (!response.ok) return null;
    const results = (await response.json()) as { lat?: string; lon?: string }[];
    return results[0] ? parseCoordinates(results[0].lat, results[0].lon) : null;
  } catch {
    return null;
  }
}

export async function reverseGeocode({ latitude, longitude }: Coordinates, language = "mk,en"): Promise<string | null> {
  try {
    const url = `${ENDPOINT}/reverse?format=jsonv2&zoom=18&lat=${latitude}&lon=${longitude}`;
    const response = await fetch(url, { headers: headers(language), signal: AbortSignal.timeout(4000), cache: "no-store" });
    if (!response.ok) return null;
    const result = (await response.json()) as { address?: Record<string, string> };
    const a = result.address ?? {};
    const street = [a.road ?? a.pedestrian ?? a.footway, a.house_number].filter(Boolean).join(" ");
    const area = a.suburb ?? a.neighbourhood ?? a.quarter;
    const city = a.city ?? a.town ?? a.village ?? a.municipality;
    const label = [street || a.amenity, area, city].filter(Boolean).join(", ");
    return label ? label.slice(0, 160) : null;
  } catch {
    return null;
  }
}
