"use server";

import { geocodeAddress, parseCoordinates, reverseGeocode } from "@/lib/geocode";

/** Turns the phone's GPS position into a street address to pre-fill the location field. */
export async function lookupAddress(latitude: number, longitude: number, language: string): Promise<string | null> {
  const coordinates = parseCoordinates(latitude, longitude);
  if (!coordinates) return null;
  return reverseGeocode(coordinates, language === "en" ? "en" : "mk,en");
}

/** Finds the typed address on the map, to warn about similar reports close by. */
export async function lookupCoordinates(address: string): Promise<{ latitude: number; longitude: number } | null> {
  const query = address.trim().slice(0, 200);
  if (query.length < 5) return null;
  return geocodeAddress(query).catch(() => null);
}
