"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import styles from "./reports.module.css";

export type Report = {
  id: string;
  title: string | null;
  description: string | null;
  category: string | null;
  location: string | null;
  status: string | null;
  created_at: string | null;
};

type CategoryFilter = "all" | "roads" | "lighting" | "waste" | "other";
type StatusFilter = "all" | "open" | "in_progress" | "resolved";

const categoryFilters: { value: Exclude<CategoryFilter, "all">; label: string }[] = [
  { value: "roads", label: "Roads" },
  { value: "lighting", label: "Lighting" },
  { value: "waste", label: "Waste" },
  { value: "other", label: "Other" },
];

function categoryGroup(category: string | null): Exclude<CategoryFilter, "all"> {
  const value = category?.trim().toLowerCase() ?? "";

  if (/street\s?light|lighting|light|lamp/.test(value)) return "lighting";
  if (/waste|garbage|trash|rubbish|recycl|bin|litter/.test(value)) return "waste";
  if (/road|pothole|sidewalk|pavement|paving|crosswalk|traffic|sign/.test(value)) return "roads";
  return "other";
}

function normalizeStatus(status: string | null): string {
  return status?.trim().toLowerCase().replace(/[\s-]+/g, "_") ?? "";
}

function statusPresentation(status: string | null) {
  switch (normalizeStatus(status)) {
    case "open":
      return { label: "Open", className: styles.statusOpen };
    case "in_progress":
      return { label: "In progress", className: styles.statusInProgress };
    case "resolved":
      return { label: "Resolved", className: styles.statusResolved };
    default: {
      const label = normalizeStatus(status).replaceAll("_", " ");
      return { label: label || "Unknown", className: styles.statusUnknown };
    }
  }
}

function formatDate(value: string | null) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export default function ReportFilters({ reports }: { reports: Report[] }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [status, setStatus] = useState<StatusFilter>("all");

  const categoryCounts = useMemo(() => {
    const counts: Record<Exclude<CategoryFilter, "all">, number> = {
      roads: 0,
      lighting: 0,
      waste: 0,
      other: 0,
    };

    for (const report of reports) counts[categoryGroup(report.category)] += 1;
    return counts;
  }, [reports]);

  const filteredReports = useMemo(() => {
    const query = search.trim().toLowerCase();

    return reports.filter((report) => {
      const matchesSearch =
        !query ||
        (report.title ?? "").toLowerCase().includes(query) ||
        (report.location ?? "").toLowerCase().includes(query);
      const matchesCategory = category === "all" || categoryGroup(report.category) === category;
      const matchesStatus = status === "all" || normalizeStatus(report.status) === status;

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [reports, search, category, status]);

  const filtersAreActive = search !== "" || category !== "all" || status !== "all";

  function clearFilters() {
    setSearch("");
    setCategory("all");
    setStatus("all");
  }

  return (
    <>
      <div className={styles.filters} aria-label="Filter reports">
        <label className={`${styles.filterField} ${styles.searchField}`}>
          <span>Search reports</span>
          <span className={styles.searchInputWrap}>
            <span className={styles.searchIcon} aria-hidden="true">⌕</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search title or location"
              aria-label="Search report titles and locations"
            />
          </span>
        </label>
        <label className={styles.filterField}>
          <span>Category</span>
          <select value={category} onChange={(event) => setCategory(event.target.value as CategoryFilter)}>
            <option value="all">All categories</option>
            {categoryFilters.map((option) => (
              <option value={option.value} key={option.value}>
                {option.label} ({categoryCounts[option.value]})
              </option>
            ))}
          </select>
        </label>
        <label className={styles.filterField}>
          <span>Status</span>
          <select value={status} onChange={(event) => setStatus(event.target.value as StatusFilter)}>
            <option value="all">All statuses</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
          </select>
        </label>
      </div>

      <div className={styles.resultsHeading} aria-live="polite">
        <span className={styles.reportCount}>
          {filteredReports.length} {filteredReports.length === 1 ? "report" : "reports"}
        </span>
        {filtersAreActive && (
          <button className={styles.clearInline} type="button" onClick={clearFilters}>
            Clear filters
          </button>
        )}
      </div>

      {filteredReports.length === 0 ? (
        <div className={`${styles.stateCard} ${styles.filteredEmpty}`} role="status">
          <span className={styles.stateIcon} aria-hidden="true">⌕</span>
          <h2>No reports match your filters.</h2>
          <p>Try a different search or clear your filters to see every report.</p>
          <button className={styles.clearButton} type="button" onClick={clearFilters}>Clear filters</button>
        </div>
      ) : (
        <div className={styles.reportGrid}>
          {filteredReports.map((report) => {
            const reportStatus = statusPresentation(report.status);
            return (
              <Link
                className={styles.reportLink}
                href={`/reports/${encodeURIComponent(report.id)}`}
                aria-label={`View report: ${report.title || "Untitled report"}`}
                key={report.id}
              >
                <article className={styles.reportCard}>
                  <div className={styles.cardTop}>
                    <span className={styles.category}>{report.category || "Community report"}</span>
                    <span className={`${styles.status} ${reportStatus.className}`}>
                      <i aria-hidden="true" />{reportStatus.label}
                    </span>
                  </div>
                  <h2>{report.title || "Untitled report"}</h2>
                  <p className={styles.description}>{report.description || "No description provided."}</p>
                  <div className={styles.cardMeta}>
                    <span className={styles.location}><span aria-hidden="true">⌖</span>{report.location || "Location not specified"}</span>
                    <time dateTime={report.created_at ?? undefined}>{formatDate(report.created_at)}</time>
                  </div>
                </article>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}