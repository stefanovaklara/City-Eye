import styles from "./reports.module.css";

export default function ReportsLoading() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <a className={styles.brand} href="/" aria-label="CityEye home">
          <span className={styles.brandMark} aria-hidden="true">◉</span>
          <span>city<span className={styles.brandAccent}>eye</span></span>
        </a>
        <a className={styles.homeLink} href="/">← Back to home</a>
      </header>
      <section className={styles.content} aria-label="Loading reports" aria-busy="true">
        <div className={styles.pageIntro}>
          <span className={styles.eyebrow}>Community pulse</span>
          <h1>Reports from your city</h1>
          <p>Loading the latest reports from your community…</p>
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