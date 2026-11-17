export type Report = {
  id: string;
  title: string | null;
  description: string | null;
  category: string | null;
  location: string | null;
  status: string | null;
  created_at: string | null;
  image_url?: string | null;
  hidden?: boolean | null;
  status_changed_at?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  support_count?: number | null;
  reporter_name?: string | null;
  /** Date already formatted on the server, so browsers without Macedonian date data still show it correctly. */
  dateLabel?: string | null;
};

export type StatusKey = "open" | "in_progress" | "resolved" | "unknown";

export type CategoryKey = "roads" | "lighting" | "waste" | "parks" | "water" | "other";

/** Canonical category values written by the report form. Stored in English so data stays consistent across languages. */
export const categoryValues: Record<CategoryKey, string> = {
  roads: "Roads & sidewalks",
  lighting: "Street lighting",
  waste: "Waste & recycling",
  parks: "Parks & green spaces",
  water: "Water & drainage",
  other: "Other",
};

export const categoryOrder: CategoryKey[] = ["roads", "lighting", "waste", "parks", "water", "other"];

export function categoryGroup(category: string | null | undefined): CategoryKey {
  const value = category?.trim().toLowerCase() ?? "";

  if (/street\s?light|lighting|light|lamp/.test(value)) return "lighting";
  if (/waste|garbage|trash|rubbish|recycl|bin|litter/.test(value)) return "waste";
  if (/road|pothole|sidewalk|pavement|paving|crosswalk|traffic|sign/.test(value)) return "roads";
  if (/park|tree|green|playground|bench|garden/.test(value)) return "parks";
  if (/water|drain|flood|leak|sewer|hydrant|pipe/.test(value)) return "water";
  return "other";
}

export function normalizeStatus(status: string | null | undefined): StatusKey {
  switch (status?.trim().toLowerCase().replace(/[\s-]+/g, "_")) {
    case "open":
    case "new":
    case "received":
      return "open";
    case "in_progress":
    case "in_review":
    case "under_review":
      return "in_progress";
    case "resolved":
    case "fixed":
    case "closed":
      return "resolved";
    default:
      return "unknown";
  }
}

export function formatDateTime(value: string | null | undefined, locale: string, withTime = true) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(locale, withTime ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" }).format(date);
}

export function formatRelative(value: string | null | undefined, locale: string, now = Date.now()) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const seconds = Math.round((date.getTime() - now) / 1000);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 60 * 60 * 24 * 365],
    ["month", 60 * 60 * 24 * 30],
    ["week", 60 * 60 * 24 * 7],
    ["day", 60 * 60 * 24],
    ["hour", 60 * 60],
    ["minute", 60],
  ];
  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });

  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return formatter.format(Math.round(seconds / size), unit);
  }
  return formatter.format(0, "minute");
}

/** Display label for a stored category: known categories are translated, custom ones are shown as written. */
export function categoryLabel(category: string | null | undefined, labels: Record<CategoryKey, string>, fallback: string) {
  const value = category?.trim();
  if (!value) return fallback;
  const group = categoryGroup(value);
  if (group !== "other" || value.toLowerCase() === categoryValues.other.toLowerCase()) return labels[group];
  return value;
}
