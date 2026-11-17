"use server";

import { isLocale } from "@/lib/dictionaries";
import { formatDateTime, type Report } from "@/lib/reports";
import { supabase } from "@/lib/supabase";

export async function getReportsByIds(ids: unknown, locale: unknown): Promise<{ ok: boolean; reports: Report[] }> {
  const language = isLocale(locale) ? locale : "en";
  if (!Array.isArray(ids)) return { ok: false, reports: [] };
  const clean = [...new Set(ids.filter((id): id is string => typeof id === "string" && id.length > 0 && id.length <= 64))].slice(0, 50);
  if (clean.length === 0) return { ok: true, reports: [] };

  try {
    const { data, error } = await supabase.from("reports").select("*").in("id", clean);
    if (error) return { ok: false, reports: [] };
    const reports = ((data ?? []) as Report[]).map((report) => ({ ...report, dateLabel: formatDateTime(report.created_at, language, false) }));
    return { ok: true, reports };
  } catch {
    return { ok: false, reports: [] };
  }
}
