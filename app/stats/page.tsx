import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/app/components/site-chrome";
import { fill, type Dictionary, type Locale } from "@/lib/dictionaries";
import { getI18n } from "@/lib/i18n";
import { getAllReports } from "@/lib/report-queries";
import { categoryOrder, type StatusKey } from "@/lib/reports";
import { computeStats, type ReportStats } from "@/lib/stats";
import styles from "./stats.module.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.stats.metaTitle, description: t.stats.metaDescription };
}

const statusOrder: Exclude<StatusKey, "unknown">[] = ["open", "in_progress", "resolved"];

function percent(value: number, total: number, locale: Locale) {
  return new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(total ? value / total : 0);
}

function StatusBar({ stats, t, locale }: { stats: ReportStats; t: Dictionary; locale: Locale }) {
  const known = statusOrder.reduce((sum, key) => sum + stats.byStatus[key], 0);
  return (
    <section className={styles.panel} aria-labelledby="status-title">
      <h2 id="status-title">{t.stats.statusTitle}</h2>
      <div className={styles.segmented} role="group" aria-label={statusOrder.map((key) => `${t.status[key]}: ${stats.byStatus[key]}`).join(", ")}>
        {statusOrder.map((key) =>
          stats.byStatus[key] > 0 ? (
            <Link
              key={key}
              href={`/reports?status=${key}`}
              className={styles.segment}
              data-status={key}
              style={{ flexGrow: stats.byStatus[key] }}
              data-tip={`${t.status[key]}: ${stats.byStatus[key]} (${percent(stats.byStatus[key], known, locale)})`}
              aria-label={`${t.status[key]}: ${stats.byStatus[key]}`}
            />
          ) : null,
        )}
      </div>
      <ul className={styles.legend}>
        {statusOrder.map((key) => (
          <li key={key}>
            <span className={styles.swatch} data-status={key} aria-hidden="true" />
            <span className={styles.legendLabel}>{t.status[key]}</span>
            <strong>{new Intl.NumberFormat(locale).format(stats.byStatus[key])}</strong>
            <span className={styles.muted}>{percent(stats.byStatus[key], known, locale)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function BarList({ rows, title, id, emptyText }: { rows: { key: string; label: string; value: number; href: string; note?: string }[]; title: string; id: string; emptyText?: string }) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <section className={styles.panel} aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {rows.length === 0 ? (
        <p className={styles.muted}>{emptyText}</p>
      ) : (
        <ol className={styles.bars}>
          {rows.map((row) => (
            <li key={row.key}>
              <Link href={row.href} className={styles.barRow} data-tip={`${row.label}: ${row.value}`}>
                <span className={styles.barLabel}>
                  {row.label}
                  {row.note && <small>{row.note}</small>}
                </span>
                <span className={styles.barTrack}>
                  <span className={styles.barFill} style={{ width: `${Math.max(row.value ? 2 : 0, (row.value / max) * 100)}%` }} />
                </span>
                <span className={styles.barValue}>{row.value}</span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function niceMax(value: number) {
  if (value <= 4) return 4;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  for (const step of [1, 2, 2.5, 5, 10]) if (step * magnitude >= value) return step * magnitude;
  return value;
}

function WeeklyChart({ stats, t, locale }: { stats: ReportStats; t: Dictionary; locale: Locale }) {
  const rawMax = niceMax(Math.max(...stats.weeks.map((week) => week.count)));
  const max = rawMax % 2 === 0 ? rawMax : rawMax + 1; // whole-number gridlines
  const ticks = [0, max / 2, max];
  const short = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" });
  const long = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });

  return (
    <section className={`${styles.panel} ${styles.wide}`} aria-labelledby="weeks-title">
      <div className={styles.panelHead}>
        <h2 id="weeks-title">{t.stats.weeksTitle}</h2>
        <span className={styles.muted}>{t.stats.weeksSub}</span>
      </div>
      <div className={styles.columns} role="img" aria-label={stats.weeks.map((week) => `${long.format(new Date(week.start))}: ${week.count}`).join(", ")}>
        <div className={styles.grid} aria-hidden="true">
          {ticks.slice().reverse().map((tick) => (
            <span key={tick}><i>{Number.isInteger(tick) ? tick : tick.toFixed(1)}</i></span>
          ))}
        </div>
        <div className={styles.plot}>
          {stats.weeks.map((week, index) => (
            <div
              className={styles.column}
              key={week.start}
              tabIndex={0}
              data-tip={`${fill(t.stats.weekOf, { date: long.format(new Date(week.start)) })}: ${week.count}`}
            >
              <span className={styles.columnFill} style={{ height: `${(week.count / max) * 100}%` }} data-empty={week.count === 0 || undefined} />
              <span className={styles.columnLabel} data-hide-mobile={index % 2 === 1 || undefined}>{short.format(new Date(week.start))}</span>
            </div>
          ))}
        </div>
      </div>
      <details className={styles.table}>
        <summary>{t.stats.showTable}</summary>
        <table>
          <thead><tr><th scope="col">{t.stats.tableWeek}</th><th scope="col">{t.stats.tableReports}</th></tr></thead>
          <tbody>
            {stats.weeks.map((week) => (
              <tr key={week.start}><td>{long.format(new Date(week.start))}</td><td>{week.count}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}

export default async function StatsPage() {
  const [{ locale, t }, { reports, ok }] = await Promise.all([getI18n(), getAllReports()]);
  const stats = computeStats(reports);
  const number = new Intl.NumberFormat(locale);

  const categoryRows = categoryOrder
    .map((key) => ({ key, label: t.categories[key], value: stats.byCategory[key], href: `/reports?category=${key}` }))
    .sort((a, b) => b.value - a.value);
  const cityRows = stats.cities.slice(0, 8).map((city) => ({
    key: city.key,
    label: city[locale],
    value: city.count,
    href: `/reports?q=${encodeURIComponent(city.en)}`,
    note: city.resolved ? fill(t.stats.citiesResolved, { count: city.resolved }) : undefined,
  }));

  return (
    <main className={styles.page}>
      <SiteHeader t={t} locale={locale} current="stats" />
      <section className={styles.content} aria-labelledby="stats-title">
        <div className={styles.intro}>
          <span className={styles.eyebrow}>{t.stats.eyebrow}</span>
          <h1 id="stats-title">{t.stats.title}</h1>
          <p>{t.stats.intro}</p>
          <p className={styles.download}>
            <a href="/data/reports.csv" download>⬇ {t.stats.downloadCsv}</a>
            <small>{t.stats.downloadNote}</small>
          </p>
        </div>

        {!ok ? (
          <div className={styles.state} role="alert"><strong>{t.reports.errorTitle}</strong><p>{t.reports.errorText}</p></div>
        ) : stats.total === 0 ? (
          <div className={styles.state} role="status">
            <p>{t.stats.empty}</p>
            <Link className={styles.stateCta} href="/report">{t.common.reportCta} <span aria-hidden="true">↗</span></Link>
          </div>
        ) : (
          <>
            <div className={styles.kpis}>
              <div className={styles.kpi}><span>{t.stats.kpiTotal}</span><strong>{number.format(stats.total)}</strong></div>
              <div className={styles.kpi}>
                <span>{t.stats.kpiResolved}</span>
                <strong>{percent(stats.byStatus.resolved, stats.total, locale)}</strong>
                <small>{fill(t.stats.kpiResolvedSub, { count: number.format(stats.byStatus.resolved), total: number.format(stats.total) })}</small>
              </div>
              <div className={styles.kpi}><span>{t.stats.kpiMonth}</span><strong>{number.format(stats.thisMonth)}</strong><small>{t.stats.kpiMonthSub}</small></div>
              <div className={styles.kpi}><span>{t.stats.kpiCities}</span><strong>{number.format(stats.cities.length)}</strong><small>{t.stats.kpiCitiesSub}</small></div>
            </div>

            <div className={styles.panels}>
              <WeeklyChart stats={stats} t={t} locale={locale} />
              <StatusBar stats={stats} t={t} locale={locale} />
              <BarList rows={categoryRows} title={t.stats.categoryTitle} id="category-title" />
              <BarList rows={cityRows} title={t.stats.citiesTitle} id="cities-title" emptyText={t.stats.noCities} />
            </div>
          </>
        )}
      </section>
      <SiteFooter t={t} />
    </main>
  );
}
