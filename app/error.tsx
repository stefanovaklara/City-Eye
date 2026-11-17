"use client";

import { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { dictionaries, isLocale, type Locale } from "@/lib/dictionaries";
import reportStyles from "./reports/reports.module.css";
import styles from "./reports/[id]/details.module.css";

const subscribe = () => () => {};

export default function Error({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const lang = useSyncExternalStore(subscribe, () => document.documentElement.lang, () => "");
  const locale: Locale = isLocale(lang) ? lang : "mk";

  useEffect(() => {
    console.error(error);
  }, [error]);

  const t = dictionaries[locale].error;

  return (
    <main className={reportStyles.page}>
      <section className={`${reportStyles.content} ${styles.detailContent}`}>
        <div className={styles.stateCard} role="alert">
          <span className={styles.stateIcon} aria-hidden="true">!</span>
          <h1>{t.title}</h1>
          <p>{t.text}</p>
          <div className={styles.stateActions}>
            <button className={styles.stateLink} type="button" onClick={() => retry()}>{t.retry}</button>
            <Link className={styles.stateLink} href="/">{t.home}</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
