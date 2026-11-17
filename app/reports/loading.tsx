import { SiteHeader } from "@/app/components/site-chrome";
import { getI18n } from "@/lib/i18n";
import styles from "./reports.module.css";

export default async function ReportsLoading() {
  const { locale, t } = await getI18n();
  return (
    <main className={styles.page}>
      <SiteHeader t={t} locale={locale} current="reports" />
      <section className={styles.content} aria-label={t.reports.loading} aria-busy="true">
        <div className={styles.pageIntro}>
          <span className={styles.eyebrow}>{t.reports.eyebrow}</span>
          <h1>{t.reports.title}</h1>
          <p>{t.reports.loading}</p>
        </div>
        <div className={styles.reportGrid} aria-hidden="true">
          {[1, 2, 3].map((item) => (
            <div className={styles.skeletonCard} key={item}>
              <span className={styles.skeletonTag} />
              <span className={styles.skeletonTitle} />
              <span className={styles.skeletonLine} />
              <span className={styles.skeletonLineShort} />
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
