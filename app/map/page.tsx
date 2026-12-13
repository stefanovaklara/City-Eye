import type { Metadata } from "next";
import { SiteHeader } from "@/app/components/site-chrome";
import { getI18n } from "@/lib/i18n";
import { cityCenters } from "@/lib/city-centers";
import { getAllReports } from "@/lib/report-queries";
import { categoryLabel, formatRelative, normalizeStatus } from "@/lib/reports";
import { cityOf } from "@/lib/stats";
import FullMap, { type FullMapPoint, type JumpCity } from "./full-map";
import styles from "./map.module.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.map.metaTitle, description: t.map.metaDescription };
}

const defaultCities = ["Skopje", "Bitola", "Ohrid", "Kumanovo", "Tetovo", "Štip"];

export default async function MapPage() {
  const [{ locale, t }, { reports, ok }] = await Promise.all([getI18n(), getAllReports()]);

  const points: FullMapPoint[] = [];
  let unplaced = 0;
  const cityCounts = new Map<string, { label: string; count: number }>();
  for (const report of reports) {
    const status = normalizeStatus(report.status);
    const city = cityOf(report.location);
    if (city) cityCounts.set(city.key, { label: city[locale], count: (cityCounts.get(city.key)?.count ?? 0) + 1 });

    const exact = typeof report.latitude === "number" && typeof report.longitude === "number";
    // Reports without exact coordinates are still shown, at the centre of their city.
    const center = !exact && city ? cityCenters[city.key] : undefined;
    if (!exact && !center) {
      unplaced += 1;
      continue;
    }
    points.push({
      id: String(report.id),
      title: report.title || t.reports.untitled,
      latitude: exact ? (report.latitude as number) : center![0],
      longitude: exact ? (report.longitude as number) : center![1],
      status,
      statusLabel: status === "unknown" ? report.status || t.status.unknown : t.status[status],
      meta: [categoryLabel(report.category, t.categories, t.reports.communityReport), report.location, formatRelative(report.created_at, locale)].filter(Boolean).join(" · "),
      approximate: !exact,
    });
  }

  // Cities with reports first, then the big Macedonian cities.
  const keys = [...[...cityCounts.entries()].sort((a, b) => b[1].count - a[1].count).map(([key]) => key), ...defaultCities];
  const cities: JumpCity[] = [...new Set(keys)]
    .filter((key) => cityCenters[key])
    .slice(0, 8)
    .map((key) => ({ key, label: cityCounts.get(key)?.label ?? (locale === "mk" ? mkName[key] ?? key : key), center: cityCenters[key] }));

  return (
    <main className={styles.page}>
      <SiteHeader t={t} locale={locale} current="map" />
      {!ok ? (
        <p className={styles.error} role="alert">{t.reports.errorTitle}</p>
      ) : (
        <FullMap points={points} unplaced={unplaced} cities={cities} t={{ map: t.map, status: t.status, reports: t.reports, home: t.home }} locale={locale} />
      )}
    </main>
  );
}

const mkName: Record<string, string> = {
  Skopje: "Скопје",
  Bitola: "Битола",
  Ohrid: "Охрид",
  Kumanovo: "Куманово",
  Tetovo: "Тетово",
  Štip: "Штип",
};
