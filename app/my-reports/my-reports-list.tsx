"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { fill, plural, type Dictionary, type Locale } from "@/lib/dictionaries";
import { myReportsSnapshot, parseMyReports, removeMyReport, subscribeMyReports } from "@/lib/my-reports";
import { categoryLabel, formatDateTime, normalizeStatus, type Report, type StatusKey } from "@/lib/reports";
import { getReportsByIds } from "./actions";
import styles from "./my-reports.module.css";

type Labels = Pick<Dictionary, "myReports" | "reports" | "status" | "categories" | "detail" | "common">;

const steps: Exclude<StatusKey, "unknown">[] = ["open", "in_progress", "resolved"];

export default function MyReportsList({ t, locale }: { t: Labels; locale: Locale }) {
  // "" on the server and during hydration, the real list right after.
  const snapshot = useSyncExternalStore(subscribeMyReports, myReportsSnapshot, () => "");
  const saved = snapshot ? parseMyReports(snapshot) : [];
  const idsKey = saved.map((item) => item.id).join(",");
  const [result, setResult] = useState<{ key: string; ok: boolean; reports: Report[] } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!idsKey) return;
    let cancelled = false;
    getReportsByIds(idsKey.split(","), locale).then(
      (response) => !cancelled && setResult({ key: `${idsKey}#${attempt}`, ...response }),
      () => !cancelled && setResult({ key: `${idsKey}#${attempt}`, ok: false, reports: [] }),
    );
    return () => {
      cancelled = true;
    };
  }, [idsKey, attempt, locale]);

  if (!snapshot) return <p className={styles.loading} aria-busy="true">{t.myReports.loading}</p>;

  if (saved.length === 0) {
    return (
      <div className={styles.empty} role="status">
        <span aria-hidden="true">+</span>
        <h2>{t.myReports.emptyTitle}</h2>
        <p>{t.myReports.emptyText}</p>
        <Link className={styles.cta} href="/report">{t.common.reportCta} <span aria-hidden="true">↗</span></Link>
      </div>
    );
  }

  // Keep showing the last result while a refresh (after removing an item or retrying) is in flight.
  const current = result;
  if (!current) return <p className={styles.loading} aria-busy="true">{t.myReports.loading}</p>;

  if (!current.ok) {
    return (
      <div className={styles.empty} role="alert">
        <span aria-hidden="true">!</span>
        <p>{t.myReports.error}</p>
        <button className={styles.secondary} type="button" onClick={() => setAttempt((value) => value + 1)}>{t.myReports.retry}</button>
      </div>
    );
  }

  const byId = new Map(current.reports.map((report) => [String(report.id), report]));

  return (
    <>
      <p className={styles.count} aria-live="polite">{plural(locale, saved.length, t.myReports.countLabel)}</p>
      <ul className={styles.list}>
        {saved.map((item) => {
          const report = byId.get(item.id);
          if (!report) {
            return (
              <li key={item.id} className={`${styles.card} ${styles.missing}`}>
                <p>{t.myReports.missing}</p>
                <button className={styles.remove} type="button" onClick={() => removeMyReport(item.id)}>{t.myReports.remove}</button>
              </li>
            );
          }
          const status = normalizeStatus(report.status);
          const stepIndex = steps.indexOf(status as Exclude<StatusKey, "unknown">);
          const title = report.title || t.reports.untitled;
          return (
            <li key={item.id} className={styles.card}>
              <div className={styles.cardTop}>
                <span className={styles.category}>{categoryLabel(report.category, t.categories, t.reports.communityReport)}</span>
                <span className={styles.status} data-status={status}><i aria-hidden="true" />{status === "unknown" ? report.status || t.status.unknown : t.status[status]}</span>
              </div>
              <h2><Link href={`/reports/${encodeURIComponent(report.id)}`}>{title}</Link></h2>
              <p className={styles.meta}>
                <span><span aria-hidden="true">⌖</span>{report.location || t.reports.noLocation}</span>
                <span>{report.dateLabel ?? formatDateTime(report.created_at, locale, false) ?? t.reports.dateUnavailable}</span>
              </p>
              <ol className={styles.steps} aria-label={t.detail.progress}>
                {steps.map((step, index) => (
                  <li key={step} data-state={stepIndex === -1 ? "upcoming" : index < stepIndex ? "done" : index === stepIndex ? "current" : "upcoming"}>
                    <span aria-hidden="true" />{t.status[step]}
                  </li>
                ))}
              </ol>
              <div className={styles.actions}>
                <Link className={styles.view} href={`/reports/${encodeURIComponent(report.id)}`} aria-label={fill(t.reports.viewAria, { title })}>
                  {t.detail.metaTitle} <span aria-hidden="true">→</span>
                </Link>
                <button className={styles.remove} type="button" onClick={() => removeMyReport(item.id)}>{t.myReports.remove}</button>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
