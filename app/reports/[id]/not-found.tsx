import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/app/components/site-chrome";
import { getI18n } from "@/lib/i18n";
import reportStyles from "../reports.module.css";
import styles from "./details.module.css";

export default async function ReportNotFound() {
  const { locale, t } = await getI18n();
  return (
    <main className={reportStyles.page}>
      <SiteHeader t={t} locale={locale} current="reports" />
      <section className={`${reportStyles.content} ${styles.detailContent}`}>
        <div className={styles.stateCard} role="status">
          <span className={styles.stateIcon} aria-hidden="true">⌕</span>
          <h1>{t.detail.notFoundTitle}</h1>
          <p>{t.detail.notFoundText}</p>
          <div className={styles.stateActions}>
            <Link className={styles.stateLink} href="/reports">{t.detail.returnAll}</Link>
            <Link className={styles.stateLink} href="/report">{t.detail.reportAnother}</Link>
          </div>
        </div>
      </section>
      <SiteFooter t={t} />
    </main>
  );
}
