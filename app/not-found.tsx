import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/app/components/site-chrome";
import { getI18n } from "@/lib/i18n";
import reportStyles from "./reports/reports.module.css";
import styles from "./reports/[id]/details.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.notFound.metaTitle };
}

export default async function NotFound() {
  const { locale, t } = await getI18n();
  return (
    <main className={reportStyles.page}>
      <SiteHeader t={t} locale={locale} />
      <section className={`${reportStyles.content} ${styles.detailContent}`}>
        <div className={styles.stateCard} role="status">
          <span className={styles.stateIcon} aria-hidden="true">⌕</span>
          <h1>{t.notFound.title}</h1>
          <p>{t.notFound.text}</p>
          <div className={styles.stateActions}>
            <Link className={styles.stateLink} href="/">{t.notFound.home}</Link>
            <Link className={styles.stateLink} href="/reports">{t.detail.returnAll}</Link>
          </div>
        </div>
      </section>
      <SiteFooter t={t} />
    </main>
  );
}
