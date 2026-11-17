import { SiteHeader } from "@/app/components/site-chrome";
import { getI18n } from "@/lib/i18n";
import reportStyles from "../reports.module.css";
import styles from "./details.module.css";

export default async function ReportDetailsLoading() {
  const { locale, t } = await getI18n();
  return (
    <main className={reportStyles.page}>
      <SiteHeader t={t} locale={locale} current="reports" />
      <section className={`${reportStyles.content} ${styles.detailContent}`} aria-label={t.detail.metaTitle} aria-busy="true">
        <span className={styles.skeletonBack} />
        <div className={styles.detailSkeleton} aria-hidden="true">
          <span className={styles.skeletonCategory} />
          <span className={styles.skeletonTitle} />
          <span className={styles.skeletonMeta} />
          <span className={styles.skeletonLine} />
          <span className={styles.skeletonLine} />
          <span className={styles.skeletonLineShort} />
        </div>
      </section>
    </main>
  );
}
