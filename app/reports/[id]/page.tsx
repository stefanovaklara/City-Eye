import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import ReportMap from "@/app/components/report-map";
import { SiteFooter, SiteHeader } from "@/app/components/site-chrome";
import { fill, type Dictionary } from "@/lib/dictionaries";
import { getI18n } from "@/lib/i18n";
import { getAllReports } from "@/lib/report-queries";
import { categoryGroup, categoryLabel, formatDateTime, formatRelative, normalizeStatus, type Report, type StatusKey } from "@/lib/reports";
import { supabase } from "@/lib/supabase";
import reportStyles from "../reports.module.css";
import CopyLinkButton from "./copy-link-button";
import RememberReport from "./remember-report";
import ShareButtons from "./share-buttons";
import SupportButton from "./support-button";
import ReportComments from "./comments";
import styles from "./details.module.css";

export const dynamic = "force-dynamic";

const getReport = cache(async (id: string): Promise<{ report: Report | null; hasError: boolean }> => {
  try {
    const { data, error } = await supabase.from("reports").select("*").eq("id", id).maybeSingle();
    if (error) return { report: null, hasError: true };
    return { report: data as Report | null, hasError: false };
  } catch {
    return { report: null, hasError: true };
  }
});

export async function generateMetadata({ params }: PageProps<"/reports/[id]">): Promise<Metadata> {
  const [{ id }, { t }] = await Promise.all([params, getI18n()]);
  const { report } = await getReport(id);
  if (!report) return { title: t.detail.notFoundTitle, robots: { index: false } };

  const title = report.title || t.reports.untitled;
  const description = [report.location, report.description].filter(Boolean).join(" — ").slice(0, 160) || t.meta.siteDescription;
  return {
    title,
    description,
    openGraph: { title, description, ...(report.image_url ? { images: [{ url: report.image_url }] } : {}) },
  };
}

const statusClass: Record<StatusKey, string> = {
  open: reportStyles.statusOpen,
  in_progress: reportStyles.statusInProgress,
  resolved: reportStyles.statusResolved,
  unknown: reportStyles.statusUnknown,
};

function ProgressTracker({ statusKey, reportedOn, changedOn, t }: { statusKey: StatusKey; reportedOn: string | null; changedOn: string | null; t: Dictionary }) {
  const steps = [
    { key: "open", title: t.detail.stepReported, note: reportedOn ?? t.detail.stepReportedNote },
    { key: "in_progress", title: t.detail.stepProgress, note: statusKey === "in_progress" && changedOn ? changedOn : t.detail.stepProgressNote },
    { key: "resolved", title: t.detail.stepResolved, note: statusKey === "resolved" && changedOn ? changedOn : t.detail.stepResolvedNote },
  ] as const;
  const currentIndex = steps.findIndex((step) => step.key === statusKey);

  return (
    <section className={styles.progress} aria-labelledby="progress-title">
      <h2 id="progress-title">{t.detail.progress}</h2>
      <ol className={styles.progressList}>
        {steps.map((step, index) => {
          const state = currentIndex === -1 ? "upcoming" : index < currentIndex ? "done" : index === currentIndex ? "current" : "upcoming";
          const isComplete = state === "done" || (state === "current" && step.key === "resolved");
          return (
            <li className={styles.progressStep} data-state={state} key={step.key} aria-current={state === "current" ? "step" : undefined}>
              <span className={styles.progressDot} aria-hidden="true">{isComplete ? "✓" : index + 1}</span>
              <span className={styles.progressCopy}>
                <strong>{step.title}</strong>
                <small>{step.note}</small>
              </span>
            </li>
          );
        })}
      </ol>
      {currentIndex === -1 && <p className={styles.progressNote}>{t.detail.progressUnknown}</p>}
    </section>
  );
}

export default async function ReportDetailsPage({ params, searchParams }: PageProps<"/reports/[id]">) {
  const [{ id }, query, { locale, t }] = await Promise.all([params, searchParams, getI18n()]);
  const { report, hasError } = await getReport(id);
  if (!hasError && !report) notFound();

  const justSubmitted = query.submitted === "1";
  const photoSkipped = query.photo === "0";
  const statusKey = report ? normalizeStatus(report.status) : "unknown";
  const title = report?.title || t.reports.untitled;
  const reportedAt = report ? formatDateTime(report.created_at, locale) : null;
  const reportedOn = report ? formatDateTime(report.created_at, locale, false) : null;
  const hasCoordinates = typeof report?.latitude === "number" && typeof report?.longitude === "number";

  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000";
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? `${requestHeaders.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")}://${host}`;
  const shareUrl = `${origin}/reports/${encodeURIComponent(id)}`;

  let related: Report[] = [];
  if (report) {
    const { reports: all } = await getAllReports();
    const others = all.filter((item) => String(item.id) !== String(report.id));
    const group = categoryGroup(report.category);
    related = [...others.filter((item) => categoryGroup(item.category) === group), ...others.filter((item) => categoryGroup(item.category) !== group)].slice(0, 3);
  }

  return (
    <main className={reportStyles.page}>
      <SiteHeader t={t} locale={locale} current="reports" />

      <section className={`${reportStyles.content} ${styles.detailContent}`}>
        <nav className={styles.breadcrumb} aria-label={t.detail.breadcrumbAria}>
          <Link href="/reports">{t.detail.breadcrumb}</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{report ? title : t.detail.metaTitle}</span>
        </nav>

        {report && justSubmitted && (
          <div className={styles.successBanner} role="status">
            <RememberReport id={String(report.id)} />
            <span className={styles.successIcon} aria-hidden="true">✓</span>
            <div>
              <strong>{t.detail.submittedTitle}</strong>
              <p>{photoSkipped ? t.detail.photoSkipped : t.detail.submittedText}</p>
              <p className={styles.savedHint}>{t.detail.savedHint} <Link href="/my-reports">{t.detail.myReportsLink} →</Link></p>
            </div>
          </div>
        )}

        {hasError ? (
          <div className={styles.stateCard} role="alert">
            <span className={styles.stateIcon} aria-hidden="true">!</span>
            <h1>{t.detail.errorTitle}</h1>
            <p>{t.detail.errorText}</p>
            <Link className={styles.stateLink} href="/reports">{t.detail.returnAll}</Link>
          </div>
        ) : !report ? null : (
          <article className={styles.detailCard}>
            <div className={styles.cardTop}>
              <span className={styles.category}>
                {categoryLabel(report.category, t.categories, t.reports.communityReport)}
              </span>
              <span className={`${reportStyles.status} ${statusClass[statusKey]}`}>
                <i aria-hidden="true" />{statusKey === "unknown" ? report.status || t.status.unknown : t.status[statusKey]}
              </span>
            </div>
            <h1>{title}</h1>
            {report.reporter_name && <p className={styles.reportedBy}>{fill(t.detail.reportedBy, { name: report.reporter_name })}</p>}

            <div className={styles.facts}>
              <div className={styles.fact}>
                <span className={styles.factIcon} aria-hidden="true">⌖</span>
                <div>
                  <p className={styles.factLabel}>{t.detail.location}</p>
                  <p className={styles.factValue}>{report.location || t.reports.noLocation}</p>
                  {report.location && (
                    <a className={styles.mapLink} href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(hasCoordinates ? `${report.latitude},${report.longitude}` : report.location)}`} target="_blank" rel="noopener noreferrer">
                      {t.detail.openMap} <span aria-hidden="true">↗</span>
                    </a>
                  )}
                </div>
              </div>
              <div className={styles.fact}>
                <span className={styles.factIcon} aria-hidden="true">◷</span>
                <div>
                  <p className={styles.factLabel}>{t.detail.reported}</p>
                  <p className={styles.factValue}>{reportedAt ? <time dateTime={report.created_at ?? undefined}>{reportedAt}</time> : t.reports.dateUnavailable}</p>
                </div>
              </div>
            </div>

            {report.image_url && (
              <figure className={styles.photo}>
                <a href={report.image_url} target="_blank" rel="noopener noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element -- user photos come from Supabase Storage */}
                  <img src={report.image_url} alt={fill(t.detail.photoAlt, { title })} width={1600} height={1200} decoding="async" />
                </a>
              </figure>
            )}

            {hasCoordinates && (
              <div className={styles.mapSection}>
                <ReportMap
                  points={[{ id: String(report.id), title, latitude: report.latitude as number, longitude: report.longitude as number, status: statusKey, statusLabel: t.status[statusKey === "unknown" ? "open" : statusKey], meta: report.location ?? "" }]}
                  label={t.detail.mapTitle}
                  loadingLabel={t.map.loading}
                  viewLabel={t.home.viewReport}
                  interactive={false}
                  className={styles.miniMap}
                />
              </div>
            )}

            <SupportButton
              reportId={String(report.id)}
              initialCount={report.support_count ?? 0}
              locale={locale}
              labels={{ button: t.detail.supportButton, hint: t.detail.supportHint, done: t.detail.supportDone, failed: t.detail.supportFailed, count: t.detail.supportCount }}
            />

            <ProgressTracker statusKey={statusKey} reportedOn={reportedOn} changedOn={formatDateTime(report.status_changed_at, locale, false)} t={t} />

            <div className={styles.description}>
              <h2>{t.detail.about}</h2>
              <p>{report.description || t.reports.noDescription}</p>
            </div>

            <ShareButtons url={shareUrl} text={fill(t.detail.shareText, { title })} labels={{ share: t.detail.share, shareOn: t.detail.shareOn, shareByEmail: t.detail.shareByEmail }} />

            <div className={styles.cardActions}>
              <CopyLinkButton labels={{ idle: t.detail.copyLink, copied: t.detail.copied, failed: t.detail.copyFailed }} />
              <div className={styles.actionLinks}>
                {justSubmitted && <Link className={styles.moreLink} href="/report">{t.detail.reportAnother} <span aria-hidden="true">↗</span></Link>}
                <Link className={styles.moreLink} href="/reports">{t.detail.moreReports} <span aria-hidden="true">→</span></Link>
              </div>
            </div>
          </article>
        )}

        {report && <ReportComments reportId={String(report.id)} t={t} locale={locale} flagged={query.flagged === "1"} />}

        {related.length > 0 && (
          <section className={styles.related} aria-labelledby="related-title">
            <h2 id="related-title">{t.detail.relatedTitle}</h2>
            <ul>
              {related.map((item) => {
                const itemStatus = normalizeStatus(item.status);
                const itemTitle = item.title || t.reports.untitled;
                return (
                  <li key={item.id}>
                    <Link href={`/reports/${encodeURIComponent(item.id)}`}>
                      <span className={styles.relatedTop}>
                        <span>{categoryLabel(item.category, t.categories, t.reports.communityReport)}</span>
                        <span className={`${reportStyles.status} ${statusClass[itemStatus]}`}><i aria-hidden="true" />{itemStatus === "unknown" ? item.status || t.status.unknown : t.status[itemStatus]}</span>
                      </span>
                      <strong>{itemTitle}</strong>
                      <span className={styles.relatedMeta}>
                        <span>⌖ {item.location || t.reports.noLocation}</span>
                        <span>{formatRelative(item.created_at, locale)}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </section>
      <SiteFooter t={t} />
    </main>
  );
}
