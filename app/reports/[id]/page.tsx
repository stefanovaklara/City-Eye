import type { Metadata } from "next";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import type { Report } from "../report-filters";
import reportStyles from "../reports.module.css";
import styles from "./details.module.css";

export const metadata: Metadata = {
  title: "Report details | CityEye",
};

export const dynamic = "force-dynamic";

function getStatus(status: string | null) {
  switch (status?.trim().toLowerCase().replace(/[\s-]+/g, "_")) {
    case "open":
      return { label: "Open", className: reportStyles.statusOpen };
    case "in_progress":
      return { label: "In progress", className: reportStyles.statusInProgress };
    case "resolved":
      return { label: "Resolved", className: reportStyles.statusResolved };
    default: {
      const label = status?.trim().replaceAll("_", " ") || "Unknown";
      return { label, className: reportStyles.statusUnknown };
    }
  }
}

function formatDate(value: string | null) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export default async function ReportDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let report: Report | null = null;
  let hasError = false;

  try {
    const { data, error } = await supabase
      .from("reports")
      .select("id, title, description, category, location, status, created_at")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      hasError = true;
    } else {
      report = data as Report | null;
    }
  } catch {
    hasError = true;
  }

  const status = report ? getStatus(report.status) : null;

  return (
    <main className={reportStyles.page}>
      <header className={reportStyles.header}>
        <Link className={reportStyles.brand} href="/" aria-label="CityEye home">
          <span className={reportStyles.brandMark} aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <path d="M3.5 16s4.6-8 12.5-8 12.5 8 12.5 8-4.6 8-12.5 8S3.5 16 3.5 16Z" stroke="currentColor" strokeWidth="2.4" />
              <circle cx="16" cy="16" r="4.1" fill="currentColor" />
              <path d="M16 11.9v8.2M11.9 16h8.2" stroke="white" strokeWidth="1.3" strokeLinecap="round" />
            </svg>
          </span>
          <span>city<span className={reportStyles.brandAccent}>eye</span></span>
        </Link>
        <Link className={reportStyles.homeLink} href="/reports">← All reports</Link>
      </header>

      <section className={`${reportStyles.content} ${styles.detailContent}`}>
        <Link className={styles.backLink} href="/reports">← Back to reports</Link>

        {hasError ? (
          <div className={styles.stateCard} role="alert">
            <span className={styles.stateIcon} aria-hidden="true">!</span>
            <h1>We couldn’t load this report</h1>
            <p>Please try again in a moment.</p>
            <Link className={styles.stateLink} href="/reports">Return to all reports</Link>
          </div>
        ) : !report || !status ? (
          <div className={styles.stateCard} role="status">
            <span className={styles.stateIcon} aria-hidden="true">⌕</span>
            <h1>Report not found</h1>
            <p>This report may have been removed or the link may be incorrect.</p>
            <Link className={styles.stateLink} href="/reports">Return to all reports</Link>
          </div>
        ) : (
          <article className={styles.detailCard}>
            <div className={styles.cardTop}>
              <span className={styles.category}>{report.category || "Community report"}</span>
              <span className={`${reportStyles.status} ${status.className}`}><i aria-hidden="true" />{status.label}</span>
            </div>
            <h1>{report.title || "Untitled report"}</h1>
            <div className={styles.meta}>
              <span><span className={styles.metaIcon} aria-hidden="true">⌖</span>{report.location || "Location not specified"}</span>
              <time dateTime={report.created_at ?? undefined}>Reported {formatDate(report.created_at)}</time>
            </div>
            <div className={styles.description}>
              <h2>About this report</h2>
              <p>{report.description || "No description provided."}</p>
            </div>
          </article>
        )}
      </section>
    </main>
  );
}