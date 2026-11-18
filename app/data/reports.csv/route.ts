import { getAllReports } from "@/lib/report-queries";
import { categoryGroup, normalizeStatus } from "@/lib/reports";

// Open data: every public report as CSV (UTF-8 with BOM so Excel shows Cyrillic correctly).
// Names of reporters are left out on purpose.
export const dynamic = "force-dynamic";

const columns = ["id", "created_at", "title", "category", "category_group", "status", "status_changed_at", "location", "latitude", "longitude", "me_too", "has_photo", "url"] as const;

function cell(value: unknown) {
  if (value === null || value === undefined) return "";
  let text = String(value).replace(/\r?\n/g, " ");
  // Keep spreadsheet apps from treating text as a formula.
  if (/^[=+\-@\t]/.test(text)) text = `'${text}`;
  return /[",;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export async function GET(request: Request) {
  const { reports, ok } = await getAllReports();
  if (!ok) return new Response("Reports are unavailable right now.", { status: 503 });
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? new URL(request.url).origin;
  const rows = reports.map((report) =>
    [
      report.id,
      report.created_at,
      report.title,
      report.category,
      categoryGroup(report.category),
      normalizeStatus(report.status),
      report.status_changed_at,
      report.location,
      report.latitude,
      report.longitude,
      report.support_count ?? 0,
      report.image_url ? "yes" : "no",
      `${origin}/reports/${encodeURIComponent(String(report.id))}`,
    ]
      .map(cell)
      .join(","),
  );
  const body = `﻿${columns.join(",")}\n${rows.join("\n")}\n`;
  const date = new Date().toISOString().slice(0, 10);
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="cityeye-reports-${date}.csv"`,
      "Cache-Control": "public, max-age=300",
    },
  });
}
