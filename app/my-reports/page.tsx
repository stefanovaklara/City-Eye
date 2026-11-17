import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/app/components/site-chrome";
import { getI18n } from "@/lib/i18n";
import MyReportsList from "./my-reports-list";
import styles from "./my-reports.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.myReports.metaTitle, robots: { index: false } };
}

export default async function MyReportsPage() {
  const { locale, t } = await getI18n();
  return (
    <main className={styles.page}>
      <SiteHeader t={t} locale={locale} current="my-reports" />
      <section className={styles.content} aria-labelledby="my-reports-title">
        <div className={styles.intro}>
          <span className={styles.eyebrow}>{t.myReports.eyebrow}</span>
          <h1 id="my-reports-title">{t.myReports.title}</h1>
          <p>{t.myReports.intro}</p>
        </div>
        <MyReportsList
          locale={locale}
          t={{ myReports: t.myReports, reports: t.reports, status: t.status, categories: t.categories, detail: t.detail, common: t.common }}
        />
        <p className={styles.note}><span aria-hidden="true">◎</span>{t.myReports.note}</p>
      </section>
      <SiteFooter t={t} />
    </main>
  );
}
