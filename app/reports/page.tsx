import type { Metadata } from "next";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import ReportFilters, { type Report } from "./report-filters";
import styles from "./reports.module.css";

export const metadata: Metadata = {
  title: "City Reports | CityEye",
  description: "Browse the latest reports shared by your community.",
};

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  let reports: Report[] = [];
  let hasError = false;

  try {
    const { data, error } = await supabase
      .from("reports")
      .select("id, title, description, category, location, status, created_at")
      .order("created_at", { ascending: false });

    if (error) {
      hasError = true;
    } else {
      reports = (data ?? []) as Report[];
    }
  } catch {
    hasError = true;
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link className={styles.brand} href="/" aria-label="CityEye home">
          <span className={styles.brandMark} aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <path d="M3.5 16s4.6-8 12.5-8 12.5 8 12.5 8-4.6 8-12.5 8S3.5 16 3.5 16Z" stroke="currentColor" strokeWidth="2.4" />
              <circle cx="16" cy="16" r="4.1" fill="currentColor" />
              <path d="M16 11.9v8.2M11.9 16h8.2" stroke="white" strokeWidth="1.3" strokeLinecap="round" />
            </svg>
          </span>
          <span>city<span className={styles.brandAccent}>eye</span></span>
        </Link>
        <Link className={styles.homeLink} href="/">← Back to home</Link>
      </header>

      <section className={styles.content} aria-labelledby="reports-title">
        <div className={styles.pageIntro}>
          <span className={styles.eyebrow}>Community pulse</span>
          <h1 id="reports-title">Reports from your city</h1>
          <p>See what neighbors are bringing to light and follow the little fixes that make a city better.</p>
        </div>

        {hasError ? (
          <div className={styles.stateCard} role="alert">
            <span className={styles.stateIcon} aria-hidden="true">!</span>
            <h2>Reports aren’t available right now</h2>
            <p>Please try again in a moment.</p>
          </div>
        ) : reports.length === 0 ? (
          <div className={styles.stateCard} role="status">
            <span className={styles.stateIcon} aria-hidden="true">✳</span>
            <h2>No reports yet</h2>
            <p>When neighbors share a city issue, it will show up here.</p>
          </div>
        ) : (
          <ReportFilters reports={reports} />
        )}
      </section>
    </main>
  );
}