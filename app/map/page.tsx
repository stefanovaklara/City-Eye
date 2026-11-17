import type { Metadata } from "next";
import Link from "next/link";
import ReportMap, { type MapPoint } from "@/app/components/report-map";
import { SiteFooter, SiteHeader } from "@/app/components/site-chrome";
import { plural } from "@/lib/dictionaries";
import { getI18n } from "@/lib/i18n";
import { getAllReports } from "@/lib/report-queries";
import { categoryLabel, formatRelative, normalizeStatus } from "@/lib/reports";
import styles from "./map.module.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.map.metaTitle, description: t.map.metaDescription };
}

const legend = ["open", "in_progress", "resolved"] as const;

export default async function MapPage() {
  const [{ locale, t }, { reports, ok }] = await Promise.all([getI18n(), getAllReports()]);

  const points: MapPoint[] = reports
    .filter((report) => typeof report.latitude === "number" && typeof report.longitude === "number")
    .map((report) => {
      const status = normalizeStatus(report.status);
      return {
        id: String(report.id),
        title: report.title || t.reports.untitled,
        latitude: report.latitude as number,
        longitude: report.longitude as number,
        status,
        statusLabel: status === "unknown" ? report.status || t.status.unknown : t.status[status],
        meta: [categoryLabel(report.category, t.categories, t.reports.communityReport), formatRelative(report.created_at, locale)].filter(Boolean).join(" · "),
      };
    });
  const withoutLocation = reports.length - points.length;

  return (
    <main className={styles.page}>
      <SiteHeader t={t} locale={locale} current="map" />
      <section className={styles.content} aria-labelledby="map-title">
        <div className={styles.intro}>
          <div>
            <span className={styles.eyebrow}>{t.map.eyebrow}</span>
            <h1 id="map-title">{t.map.title}</h1>
            <p>{t.map.intro}</p>
          </div>
          <ul className={styles.legend}>
            {legend.map((key) => (
              <li key={key}><span className={styles.dot} data-status={key} aria-hidden="true" />{t.status[key]}</li>
            ))}
          </ul>
        </div>

        {!ok ? (
          <p className={styles.note} role="alert">{t.reports.errorTitle}</p>
        ) : (
          <>
            <ReportMap points={points} label={t.map.mapLabel} loadingLabel={t.map.loading} viewLabel={t.home.viewReport} className={styles.map} />
            {points.length === 0 && <p className={styles.note}>{t.map.empty}</p>}
            {withoutLocation > 0 && (
              <p className={styles.note}>
                {plural(locale, withoutLocation, t.map.notShown)} <Link href="/reports">{t.home.recentLink} →</Link>
              </p>
            )}
          </>
        )}
      </section>
      <SiteFooter t={t} />
    </main>
  );
}
