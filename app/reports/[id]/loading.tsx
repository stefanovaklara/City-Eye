import Link from "next/link";
import reportStyles from "../reports.module.css";
import styles from "./details.module.css";

export default function ReportDetailsLoading() {
  return (
    <main className={reportStyles.page}>
      <header className={reportStyles.header}>
        <Link className={reportStyles.brand} href="/" aria-label="CityEye home">
          <span className={reportStyles.brandMark} aria-hidden="true">◉</span>
          <span>city<span className={reportStyles.brandAccent}>eye</span></span>
        </Link>
        <Link className={reportStyles.homeLink} href="/reports">← All reports</Link>
      </header>
      <section className={`${reportStyles.content} ${styles.detailContent}`} aria-label="Loading report" aria-busy="true">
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