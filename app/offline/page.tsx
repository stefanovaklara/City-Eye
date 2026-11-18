import type { Metadata } from "next";
import Link from "next/link";
import { BrandMark } from "@/app/components/site-chrome";
import reportStyles from "../reports/reports.module.css";
import styles from "../reports/[id]/details.module.css";
import RetryButton from "./retry-button";

// Saved by the service worker and shown when a page can't load without a connection.
// Both languages, because it may be shown before the language cookie can be read.
export const metadata: Metadata = { title: "Offline", robots: { index: false } };

export default function OfflinePage() {
  return (
    <main className={reportStyles.page}>
      <section className={`${reportStyles.content} ${styles.detailContent}`}>
        <Link className="brand" href="/" aria-label="CityEye">
          <BrandMark />
          <span>city<span className="brand-accent">eye</span></span>
        </Link>
        <div className={styles.stateCard} role="status" style={{ marginTop: 32 }}>
          <span className={styles.stateIcon} aria-hidden="true">⌁</span>
          <h1 lang="mk">Немаш интернет</h1>
          <p lang="mk">Оваа страница не е зачувана на уредот. Провери ја врската и обиди се повторно — пријавите што веќе си ги отворил/а се достапни и без интернет.</p>
          <p lang="en">You’re offline. This page isn’t saved on your device yet. Check your connection and try again — reports you’ve opened before still work offline.</p>
          <div className={styles.stateActions}>
            <RetryButton className={styles.stateLink} label="Обиди се пак · Try again" />
            <Link className={styles.stateLink} href="/">CityEye</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
