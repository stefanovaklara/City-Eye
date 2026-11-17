import { cache } from "react";
import type { Report } from "./reports";
import { supabase } from "./supabase";

/** All reports, newest first. Cached per request so several sections can share one query. */
export const getAllReports = cache(async (): Promise<{ reports: Report[]; ok: boolean }> => {
  try {
    const { data, error } = await supabase.from("reports").select("*").order("created_at", { ascending: false }).limit(5000);
    if (error) return { reports: [], ok: false };
    return { reports: (data ?? []) as Report[], ok: true };
  } catch {
    return { reports: [], ok: false };
  }
});
