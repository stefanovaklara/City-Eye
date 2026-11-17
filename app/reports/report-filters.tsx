"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { fill, plural, type Dictionary, type Locale } from "@/lib/dictionaries";
import { categoryGroup, categoryLabel, categoryOrder, formatDateTime, normalizeStatus, type CategoryKey, type Report, type StatusKey } from "@/lib/reports";
import { cityOf, knownCity } from "@/lib/stats";
import styles from "./reports.module.css";

export type { Report } from "@/lib/reports";

export type CategoryFilter = "all" | CategoryKey;
export type StatusFilter = "all" | Exclude<StatusKey, "unknown">;
export type SortOrder = "newest" | "oldest" | "open" | "supported";

const PAGE_SIZE = 12;
const statusRank: Record<StatusKey, number> = { open: 0, in_progress: 1, unknown: 2, resolved: 3 };

type Labels = Pick<Dictionary, "reports" | "status" | "categories"> & { detail: Pick<Dictionary["detail"], "supportCount"> };

const statusOptions: Exclude<StatusFilter, "all">[] = ["open", "in_progress", "resolved"];

const statusClass: Record<StatusKey, string> = {
  open: styles.statusOpen,
  in_progress: styles.statusInProgress,
  resolved: styles.statusResolved,
  unknown: styles.statusUnknown,
};

export default function ReportFilters({
  reports,
  locale,
  t,
  initialSearch = "",
  initialCategory = "all",
  initialStatus = "all",
  initialSort = "newest",
}: {
  reports: Report[];
  locale: Locale;
  t: Labels;
  initialSearch?: string;
  initialCategory?: CategoryFilter;
  initialStatus?: StatusFilter;
  initialSort?: SortOrder;
}) {
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState<CategoryFilter>(initialCategory);
  const [status, setStatus] = useState<StatusFilter>(initialStatus);
  const [sort, setSort] = useState<SortOrder>(initialSort);

  // Keep the address bar in sync so a filtered view can be shared or bookmarked.
  useEffect(() => {
    const params = new URLSearchParams();
    if (search.trim()) params.set("q", search.trim());
    if (category !== "all") params.set("category", category);
    if (status !== "all") params.set("status", status);
    if (sort !== "newest") params.set("sort", sort);
    const query = params.toString();
    const next = `${window.location.pathname}${query ? `?${query}` : ""}`;
    if (next !== `${window.location.pathname}${window.location.search}`) window.history.replaceState(null, "", next);
  }, [search, category, status, sort]);

  const categoryCounts = useMemo(() => {
    const counts = Object.fromEntries(categoryOrder.map((key) => [key, 0])) as Record<CategoryKey, number>;
    for (const report of reports) counts[categoryGroup(report.category)] += 1;
    return counts;
  }, [reports]);

  const filteredReports = useMemo(() => {
    const query = search.trim().toLocaleLowerCase(locale);
    // "Скопје" also finds "Skopje" (and the other way around).
    const queryCity = knownCity(query);

    const matches = reports.filter((report) => {
      const matchesSearch =
        !query ||
        (report.title ?? "").toLocaleLowerCase(locale).includes(query) ||
        (report.location ?? "").toLocaleLowerCase(locale).includes(query) ||
        (report.description ?? "").toLocaleLowerCase(locale).includes(query) ||
        (queryCity !== null && cityOf(report.location)?.key === queryCity.key);
      const matchesCategory = category === "all" || categoryGroup(report.category) === category;
      const matchesStatus = status === "all" || normalizeStatus(report.status) === status;

      return matchesSearch && matchesCategory && matchesStatus;
    });

    const time = (report: Report) => (report.created_at ? new Date(report.created_at).getTime() || 0 : 0);
    return matches.sort((a, b) => {
      if (sort === "oldest") return time(a) - time(b);
      if (sort === "supported") return (b.support_count ?? 0) - (a.support_count ?? 0) || time(b) - time(a);
      if (sort === "open") return statusRank[normalizeStatus(a.status)] - statusRank[normalizeStatus(b.status)] || time(b) - time(a);
      return time(b) - time(a);
    });
  }, [reports, search, category, status, sort, locale]);

  // Show the first page again whenever the filters change.
  const filterKey = `${search}|${category}|${status}|${sort}`;
  const [paging, setPaging] = useState({ key: filterKey, count: PAGE_SIZE });
  const visibleCount = paging.key === filterKey ? paging.count : PAGE_SIZE;
  const visibleReports = filteredReports.slice(0, visibleCount);

  const filtersAreActive = search !== "" || category !== "all" || status !== "all" || sort !== "newest";

  function clearFilters() {
    setSearch("");
    setCategory("all");
    setStatus("all");
    setSort("newest");
  }

  return (
    <>
      <div className={styles.filters} role="search" aria-label={t.reports.filtersAria}>
        <label className={`${styles.filterField} ${styles.searchField}`}>
          <span>{t.reports.searchLabel}</span>
          <span className={styles.searchInputWrap}>
            <span className={styles.searchIcon} aria-hidden="true">⌕</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t.reports.searchPlaceholder}
              aria-label={t.reports.searchAria}
            />
          </span>
        </label>
        <label className={styles.filterField}>
          <span>{t.reports.categoryLabel}</span>
          <select value={category} onChange={(event) => setCategory(event.target.value as CategoryFilter)}>
            <option value="all">{t.reports.allCategories}</option>
            {categoryOrder.map((key) => (
              <option value={key} key={key}>
                {t.categories[key]} ({categoryCounts[key]})
              </option>
            ))}
          </select>
        </label>
        <label className={styles.filterField}>
          <span>{t.reports.sortLabel}</span>
          <select value={sort} onChange={(event) => setSort(event.target.value as SortOrder)}>
            <option value="newest">{t.reports.sortNewest}</option>
            <option value="oldest">{t.reports.sortOldest}</option>
            <option value="open">{t.reports.sortOpen}</option>
            <option value="supported">{t.reports.sortSupported}</option>
          </select>
        </label>
        <label className={styles.filterField}>
          <span>{t.reports.statusLabel}</span>
          <select value={status} onChange={(event) => setStatus(event.target.value as StatusFilter)}>
            <option value="all">{t.reports.allStatuses}</option>
            {statusOptions.map((key) => (
              <option value={key} key={key}>{t.status[key]}</option>
            ))}
          </select>
        </label>
      </div>

      <div className={styles.resultsHeading} aria-live="polite">
        <span className={styles.reportCount}>{plural(locale, filteredReports.length, t.reports.count)}</span>
        {filtersAreActive && (
          <button className={styles.clearInline} type="button" onClick={clearFilters}>
            {t.reports.clearFilters}
          </button>
        )}
      </div>

      {filteredReports.length === 0 ? (
        <div className={`${styles.stateCard} ${styles.filteredEmpty}`} role="status">
          <span className={styles.stateIcon} aria-hidden="true">⌕</span>
          <h2>{t.reports.noMatchTitle}</h2>
          <p>{t.reports.noMatchText}</p>
          <button className={styles.clearButton} type="button" onClick={clearFilters}>{t.reports.clearFilters}</button>
        </div>
      ) : (
        <div className={styles.reportGrid}>
          {visibleReports.map((report) => {
            const statusKey = normalizeStatus(report.status);
            const title = report.title || t.reports.untitled;
            return (
              <Link
                className={styles.reportLink}
                href={`/reports/${encodeURIComponent(report.id)}`}
                aria-label={fill(t.reports.viewAria, { title })}
                key={report.id}
              >
                <article className={styles.reportCard}>
                  {report.image_url && (
                    <div className={styles.cardPhoto}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- user photos come from Supabase Storage */}
                      <img src={report.image_url} alt="" loading="lazy" />
                    </div>
                  )}
                  <div className={styles.cardTop}>
                    <span className={styles.category}>
                      {categoryLabel(report.category, t.categories, t.reports.communityReport)}
                    </span>
                    <span className={`${styles.status} ${statusClass[statusKey]}`}>
                      <i aria-hidden="true" />{statusKey === "unknown" ? report.status || t.status.unknown : t.status[statusKey]}
                    </span>
                  </div>
                  <h2>{title}</h2>
                  {(report.support_count ?? 0) > 0 && (
                    <span className={styles.supportPill} title={plural(locale, report.support_count ?? 0, t.detail.supportCount)}>
                      <span aria-hidden="true">✋</span> {report.support_count}
                      <span className="sr-only">{plural(locale, report.support_count ?? 0, t.detail.supportCount)}</span>
                    </span>
                  )}
                  <p className={styles.description}>{report.description || t.reports.noDescription}</p>
                  <div className={styles.cardMeta}>
                    <span className={styles.location}><span aria-hidden="true">⌖</span>{report.location || t.reports.noLocation}</span>
                    <time dateTime={report.created_at ?? undefined} suppressHydrationWarning>{report.dateLabel ?? formatDateTime(report.created_at, locale) ?? t.reports.dateUnavailable}</time>
                  </div>
                </article>
              </Link>
            );
          })}
        </div>
      )}

      {filteredReports.length > visibleCount && (
        <div className={styles.loadMore}>
          <span>{fill(t.reports.showing, { shown: visibleCount, total: filteredReports.length })}</span>
          <button type="button" className={styles.clearButton} onClick={() => setPaging({ key: filterKey, count: visibleCount + PAGE_SIZE })}>
            {t.reports.loadMore}
          </button>
        </div>
      )}
    </>
  );
}
