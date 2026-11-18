import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/app/components/site-chrome";
import { fill } from "@/lib/dictionaries";
import { getI18n } from "@/lib/i18n";
import type { NearbyCandidate } from "@/lib/nearby";
import { getAllReports } from "@/lib/report-queries";
import { categoryGroup, normalizeStatus } from "@/lib/reports";
import { getCurrentUser } from "@/lib/supabase-server";
import ReportForm from "./report-form";
import styles from "./report.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.form.metaTitle, description: t.form.metaDescription };
}

export const dynamic = "force-dynamic";

export default async function ReportPage() {
  const [{ locale, t }, user, { reports }] = await Promise.all([getI18n(), getCurrentUser(), getAllReports()]);
  const nearbyCandidates: NearbyCandidate[] = reports
    .filter((report) => typeof report.latitude === "number" && typeof report.longitude === "number" && normalizeStatus(report.status) !== "resolved")
    .slice(0, 400)
    .map((report) => ({
      id: String(report.id),
      title: report.title || t.reports.untitled,
      group: categoryGroup(report.category),
      latitude: report.latitude as number,
      longitude: report.longitude as number,
      location: report.location ?? "",
      supportCount: report.support_count ?? 0,
      status: normalizeStatus(report.status),
    }));

  return (
    <main className={styles.page}>
      <SiteHeader t={t} locale={locale} current="report" />
      <section className={styles.content} aria-labelledby="report-title">
        <nav className={styles.breadcrumb} aria-label={t.detail.breadcrumbAria}>
          <Link href="/">CityEye</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{t.form.title}</span>
        </nav>
        <div className={styles.layout}>
          <div className={styles.main}>
            <div className={styles.intro}>
              <span className={styles.eyebrow}>{t.form.eyebrow}</span>
              <h1 id="report-title">{t.form.title}</h1>
              <p>{t.form.intro}</p>
            </div>
            <p className={styles.account}>
              {user ? (
                <><span aria-hidden="true">●</span> {user.displayName ? fill(t.form.signedInAs, { name: user.displayName }) : t.form.signedInAnonymous}</>
              ) : (
                <>{t.form.signInHint} <Link href="/login?next=/report">{t.common.navLogin} →</Link></>
              )}
            </p>
            <div className={styles.card}>
              <ReportForm t={t.form} categories={t.categories} locale={locale} nearbyCandidates={nearbyCandidates} />
            </div>
          </div>
          <aside className={styles.aside} aria-labelledby="tips-title">
            <div className={styles.tips}>
              <h2 id="tips-title">{t.form.tipsTitle}</h2>
              <ul>
                <li><span aria-hidden="true">✓</span>{t.form.tipWhat}</li>
                <li><span aria-hidden="true">✓</span>{t.form.tipWhere}</li>
                <li><span aria-hidden="true">✓</span>{t.form.tipWhen}</li>
                <li><span aria-hidden="true">✓</span>{t.form.tipPhoto}</li>
              </ul>
            </div>
            <div className={styles.flow}>
              <span className={styles.eyebrow}>{t.home.howEyebrow}</span>
              <ol>
                <li><b>01</b>{t.home.stepSpotTitle}</li>
                <li><b>02</b>{t.home.stepShareTitle}</li>
                <li><b>03</b>{t.home.stepChangeTitle}</li>
              </ol>
            </div>
          </aside>
        </div>
      </section>
      <SiteFooter t={t} />
    </main>
  );
}
