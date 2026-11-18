import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/app/components/site-chrome";
import { getI18n } from "@/lib/i18n";
import { categoryOrder, formatDateTime, type Report } from "@/lib/reports";
import { supabase } from "@/lib/supabase";
import ReportFilters, { type CategoryFilter, type SortOrder, type StatusFilter } from "./report-filters";
import styles from "./reports.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.reports.metaTitle, description: t.reports.metaDescription };
}

export const dynamic = "force-dynamic";

function firstValue(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

export default async function ReportsPage({ searchParams }: PageProps<"/reports">) {
  const [{ locale, t }, params] = await Promise.all([getI18n(), searchParams]);

  const q = firstValue(params.q).slice(0, 100);
  const categoryParam = firstValue(params.category);
  const statusParam = firstValue(params.status);
  const initialCategory: CategoryFilter = (categoryOrder as string[]).includes(categoryParam) ? (categoryParam as CategoryFilter) : "all";
  const sortParam = firstValue(params.sort);
  const initialSort: SortOrder = sortParam === "oldest" || sortParam === "open" || sortParam === "supported" ? sortParam : "newest";
  const initialStatus: StatusFilter = ["open", "in_progress", "resolved"].includes(statusParam) ? (statusParam as StatusFilter) : "all";

  let reports: Report[] = [];
  let hasError = false;

  try {
    const { data, error } = await supabase
      .from("reports")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      hasError = true;
    } else {
      reports = ((data ?? []) as Report[]).map((report) => ({ ...report, dateLabel: formatDateTime(report.created_at, locale) }));
    }
  } catch {
    hasError = true;
  }

  return (
    <main className={styles.page}>
      <SiteHeader t={t} locale={locale} current="reports" />

      <section className={styles.content} aria-labelledby="reports-title">
        <div className={styles.introRow}>
          <div className={styles.pageIntro}>
            <span className={styles.eyebrow}>{t.reports.eyebrow}</span>
            <h1 id="reports-title">{t.reports.title}</h1>
            <p>{t.reports.intro}</p>
          </div>
          <Link className={styles.introCta} href="/report">{t.common.reportCta} <span aria-hidden="true">↗</span></Link>
        </div>

        {hasError ? (
          <div className={styles.stateCard} role="alert">
            <span className={styles.stateIcon} aria-hidden="true">!</span>
            <h2>{t.reports.errorTitle}</h2>
            <p>{t.reports.errorText}</p>
          </div>
        ) : reports.length === 0 ? (
          <div className={styles.stateCard} role="status">
            <span className={styles.stateIcon} aria-hidden="true">⌕</span>
            <h2>{t.reports.emptyTitle}</h2>
            <p>{t.reports.emptyText}</p>
          </div>
        ) : (
          <ReportFilters
            reports={reports}
            locale={locale}
            t={{ reports: t.reports, status: t.status, categories: t.categories, detail: { supportCount: t.detail.supportCount } }}
            initialSearch={q}
            initialCategory={initialCategory}
            initialStatus={initialStatus}
            initialSort={initialSort}
          />
        )}
      </section>
      <SiteFooter t={t} />
    </main>
  );
}
