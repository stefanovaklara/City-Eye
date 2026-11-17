"use server";

import { reverseGeocode, parseCoordinates } from "@/lib/geocode";

/** Turns the phone's GPS position into a street address to pre-fill the location field. */
export async function lookupAddress(latitude: number, longitude: number, language: string): Promise<string | null> {
  const coordinates = parseCoordinates(latitude, longitude);
  if (!coordinates) return null;
  return reverseGeocode(coordinates, language === "en" ? "en" : "mk,en");
}
