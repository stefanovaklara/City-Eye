import type { Locale } from "./dictionaries";
import { categoryGroup, categoryOrder, normalizeStatus, type CategoryKey, type Report, type StatusKey } from "./reports";

/** Known cities, so "Скопје" and "Skopje" count as the same place. Keys are lower-case spellings. */
const cityAliases: Record<string, { en: string; mk: string }> = {};
const knownCities: { en: string; mk: string; spellings: string[] }[] = [
  { en: "Skopje", mk: "Скопје", spellings: ["skopje", "скопје"] },
  { en: "Bitola", mk: "Битола", spellings: ["bitola", "битола"] },
  { en: "Ohrid", mk: "Охрид", spellings: ["ohrid", "охрид"] },
  { en: "Kumanovo", mk: "Куманово", spellings: ["kumanovo", "куманово"] },
  { en: "Prilep", mk: "Прилеп", spellings: ["prilep", "прилеп"] },
  { en: "Tetovo", mk: "Тетово", spellings: ["tetovo", "тетово"] },
  { en: "Veles", mk: "Велес", spellings: ["veles", "велес"] },
  { en: "Štip", mk: "Штип", spellings: ["stip", "štip", "shtip", "штип"] },
  { en: "Strumica", mk: "Струмица", spellings: ["strumica", "струмица"] },
  { en: "Gostivar", mk: "Гостивар", spellings: ["gostivar", "гостивар"] },
  { en: "Kavadarci", mk: "Кавадарци", spellings: ["kavadarci", "кавадарци"] },
  { en: "Kočani", mk: "Кочани", spellings: ["kocani", "kočani", "kochani", "кочани"] },
  { en: "Struga", mk: "Струга", spellings: ["struga", "струга"] },
  { en: "Gevgelija", mk: "Гевгелија", spellings: ["gevgelija", "гевгелија"] },
  { en: "London", mk: "Лондон", spellings: ["london", "лондон"] },
  { en: "Berlin", mk: "Берлин", spellings: ["berlin", "берлин"] },
  { en: "New York", mk: "Њујорк", spellings: ["new york", "њујорк"] },
];
for (const city of knownCities) for (const spelling of city.spellings) cityAliases[spelling] = { en: city.en, mk: city.mk };

/** Best guess at the city of a free-text location such as "Partizanska 12, Skopje". */
export function cityOf(location: string | null | undefined): { key: string; en: string; mk: string } | null {
  if (!location) return null;
  const parts = location.split(",").map((part) => part.trim()).filter(Boolean);
  const lower = location.toLowerCase();

  for (const part of [...parts].reverse()) {
    const alias = cityAliases[part.toLowerCase()];
    if (alias) return { key: alias.en, ...alias };
  }
  for (const spelling of Object.keys(cityAliases)) {
    if (new RegExp(`(^|[\\s,.-])${spelling}($|[\\s,.-])`, "u").test(lower)) {
      const alias = cityAliases[spelling];
      return { key: alias.en, ...alias };
    }
  }
  if (parts.length < 2) return null;
  const last = parts[parts.length - 1];
  if (/\d/.test(last) || last.length > 40) return null;
  const name = last.charAt(0).toLocaleUpperCase() + last.slice(1);
  return { key: name, en: name, mk: name };
}

export type WeekBucket = { start: string; count: number };

export type ReportStats = {
  total: number;
  byStatus: Record<StatusKey, number>;
  byCategory: Record<CategoryKey, number>;
  cities: { key: string; en: string; mk: string; count: number; resolved: number }[];
  weeks: WeekBucket[];
  thisMonth: number;
  resolvedShare: number;
};

function startOfWeek(date: Date) {
  const day = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const weekday = (day.getUTCDay() + 6) % 7; // Monday = 0
  day.setUTCDate(day.getUTCDate() - weekday);
  return day;
}

export function computeStats(reports: Pick<Report, "status" | "category" | "location" | "created_at">[], weeks = 12, now = new Date()): ReportStats {
  const byStatus: Record<StatusKey, number> = { open: 0, in_progress: 0, resolved: 0, unknown: 0 };
  const byCategory = Object.fromEntries(categoryOrder.map((key) => [key, 0])) as Record<CategoryKey, number>;
  const cityMap = new Map<string, { key: string; en: string; mk: string; count: number; resolved: number }>();

  const firstWeek = startOfWeek(now);
  firstWeek.setUTCDate(firstWeek.getUTCDate() - 7 * (weeks - 1));
  const weekCounts = new Array<number>(weeks).fill(0);
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  let thisMonth = 0;

  for (const report of reports) {
    const status = normalizeStatus(report.status);
    byStatus[status] += 1;
    byCategory[categoryGroup(report.category)] += 1;

    const city = cityOf(report.location);
    if (city) {
      const entry = cityMap.get(city.key) ?? { ...city, count: 0, resolved: 0 };
      entry.count += 1;
      if (status === "resolved") entry.resolved += 1;
      cityMap.set(city.key, entry);
    }

    const created = report.created_at ? new Date(report.created_at) : null;
    if (created && !Number.isNaN(created.getTime())) {
      if (created >= monthStart) thisMonth += 1;
      const index = Math.floor((startOfWeek(created).getTime() - firstWeek.getTime()) / (7 * 24 * 3600 * 1000));
      if (index >= 0 && index < weeks) weekCounts[index] += 1;
    }
  }

  const total = reports.length;
  return {
    total,
    byStatus,
    byCategory,
    cities: [...cityMap.values()].sort((a, b) => b.count - a.count || a.en.localeCompare(b.en)),
    weeks: weekCounts.map((count, index) => {
      const start = new Date(firstWeek);
      start.setUTCDate(start.getUTCDate() + index * 7);
      return { start: start.toISOString(), count };
    }),
    thisMonth,
    resolvedShare: total ? byStatus.resolved / total : 0,
  };
}

export function cityName(city: { en: string; mk: string }, locale: Locale) {
  return city[locale];
}

/** The canonical city for a search such as "скопје" or "Skopje", if it's a city we know. */
export function knownCity(text: string) {
  const alias = cityAliases[text.trim().toLowerCase()];
  return alias ? { key: alias.en, ...alias } : null;
}
