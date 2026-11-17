"use server";

import { supabase } from "@/lib/supabase";

export type SupportResult = "counted" | "already" | "failed";

export async function supportReport(reportId: unknown, supporter: unknown): Promise<SupportResult> {
  if (typeof reportId !== "string" || !reportId || reportId.length > 64) return "failed";
  if (typeof supporter !== "string" || supporter.length < 16 || supporter.length > 64) return "failed";

  const { error } = await supabase.from("report_supports").insert({ report_id: reportId, supporter });
  if (!error) return "counted";
  if (error.code === "23505") return "already";
  console.error("[support] insert failed:", error.code, error.message);
  return "failed";
}
