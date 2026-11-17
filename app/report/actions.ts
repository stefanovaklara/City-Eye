"use server";

import { redirect } from "next/navigation";
import { geocodeAddress, parseCoordinates } from "@/lib/geocode";
import { categoryOrder, categoryValues, type CategoryKey } from "@/lib/reports";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { limits, photoTypes, PHOTO_BUCKET, type FieldName, type FormErrorCode, type ReportFormState } from "./form-config";

function text(formData: FormData, key: string, multiline = false) {
  const value = formData.get(key);
  if (typeof value !== "string") return "";
  return multiline ? value.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim() : value.replace(/\s+/g, " ").trim();
}

function between(value: string, [min, max]: readonly [number, number]) {
  return value.length >= min && value.length <= max;
}

export async function createReport(_previous: ReportFormState, formData: FormData): Promise<ReportFormState> {
  const values = {
    title: text(formData, "title"),
    category: text(formData, "category"),
    location: text(formData, "location"),
    description: text(formData, "description", true),
  };

  // Bots tend to fill every field, including this one that people never see.
  if (text(formData, "website")) redirect("/reports");

  const startedAt = Number(formData.get("startedAt"));
  if (Number.isFinite(startedAt) && Date.now() - startedAt < limits.minFillMs) {
    return { status: "error", formError: "tooFast", values };
  }

  const fieldErrors: Partial<Record<FieldName, FormErrorCode>> = {};
  if (!between(values.title, limits.title)) fieldErrors.title = "title";
  if (!(categoryOrder as string[]).includes(values.category)) fieldErrors.category = "category";
  if (!between(values.location, limits.location)) fieldErrors.location = "location";
  if (!between(values.description, limits.description)) fieldErrors.description = "description";

  const photoEntry = formData.get("photo");
  const photo = photoEntry instanceof File && photoEntry.size > 0 ? photoEntry : null;
  if (photo && !(photo.type in photoTypes)) fieldErrors.photo = "photoType";
  else if (photo && photo.size > limits.photoBytes) fieldErrors.photo = "photoSize";

  if (Object.keys(fieldErrors).length > 0) return { status: "error", fieldErrors, values };

  // Uses the visitor's session when signed in, so the report is linked to their profile; anonymous otherwise.
  const supabase = await createSupabaseServerClient();

  let imageUrl: string | null = null;
  let photoSkipped = false;

  if (photo) {
    const extension = photoTypes[photo.type as keyof typeof photoTypes];
    const path = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.${extension}`;
    try {
      const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, photo, { contentType: photo.type, upsert: false });
      if (error) {
        console.error("[report] photo upload failed:", error.message);
        photoSkipped = true;
      } else {
        imageUrl = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
      }
    } catch (error) {
      console.error("[report] photo upload failed:", error);
      photoSkipped = true;
    }
  }

  // Exact position from the phone's GPS when shared; otherwise look the typed address up.
  const coordinates = parseCoordinates(formData.get("latitude"), formData.get("longitude")) ?? (await geocodeAddress(values.location));

  const row: Record<string, string | number> = {
    title: values.title,
    category: categoryValues[values.category as CategoryKey],
    location: values.location,
    description: values.description,
    status: "open",
    ...(coordinates ? { latitude: coordinates.latitude, longitude: coordinates.longitude } : {}),
  };

  let reportId: string | null = null;
  let errorCode: FormErrorCode | null = null;

  try {
    const payload: Record<string, string | number> = imageUrl ? { ...row, image_url: imageUrl } : row;
    let result = await supabase
      .from("reports")
      .insert(payload)
      .select("id")
      .single();

    // The photo column may not exist yet; keep the report and drop the photo rather than failing.
    if (result.error && imageUrl && /image_url/i.test(result.error.message)) {
      console.error("[report] image_url column missing, saving without photo");
      photoSkipped = true;
      result = await supabase.from("reports").insert(row).select("id").single();
    }

    if (result.error) {
      console.error("[report] insert failed:", result.error.code, result.error.message);
      errorCode = result.error.code === "42501" || /row-level security|permission denied/i.test(result.error.message) ? "disabled" : "generic";
    } else {
      reportId = String(result.data.id);
    }
  } catch (error) {
    console.error("[report] insert failed:", error);
    errorCode = "generic";
  }

  if (errorCode || !reportId) return { status: "error", formError: errorCode ?? "generic", values };

  redirect(`/reports/${encodeURIComponent(reportId)}?submitted=1${photoSkipped ? "&photo=0" : ""}`);
}
