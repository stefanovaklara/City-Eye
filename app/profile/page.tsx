import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { signOutAction } from "@/app/auth/actions";
import { SiteFooter, SiteHeader } from "@/app/components/site-chrome";
import { fill, plural } from "@/lib/dictionaries";
import { getI18n } from "@/lib/i18n";
import { categoryLabel, formatDateTime, normalizeStatus, type Report } from "@/lib/reports";
import { createSupabaseServerClient, getCurrentUser } from "@/lib/supabase-server";
import DeleteAccount from "./delete-account";
import ProfileForm from "./profile-form";
import styles from "./profile.module.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.auth.profileTitle, robots: { index: false } };
}

export default async function ProfilePage() {
  const [{ locale, t }, user] = await Promise.all([getI18n(), getCurrentUser()]);
  if (!user) redirect("/login?next=/profile");

  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.from("report_owners").select("report_id, created_at, reports(*)").order("created_at", { ascending: false });
  const rows = (data ?? []) as { report_id: string; reports: Report | Report[] | null }[];
  const reports = rows
    .map((row) => (Array.isArray(row.reports) ? row.reports[0] : row.reports) ?? null)
    .filter((report): report is Report => Boolean(report));

  const name = user.displayName || user.email.split("@")[0];
  const steps = ["open", "in_progress", "resolved"] as const;

  return (
    <main className={styles.page}>
      <SiteHeader t={t} locale={locale} current="profile" />
      <section className={styles.content}>
        <header className={styles.hero}>
          <span className={styles.avatar} aria-hidden="true">{name.charAt(0).toLocaleUpperCase(locale)}</span>
          <div>
            <span className={styles.eyebrow}>{t.auth.profileTitle}</span>
            <h1>{name}</h1>
            <p>{user.email} · {fill(t.auth.memberSince, { date: formatDateTime(user.createdAt, locale, false) ?? "" })}</p>
          </div>
          <div className={styles.heroActions}>
            {user.isAdmin && <Link className={styles.secondary} href="/admin">{t.auth.adminLink}</Link>}
            <form action={signOutAction}><button className={styles.secondary} type="submit">{t.auth.signOut}</button></form>
          </div>
        </header>

        <div className={styles.grid}>
          <section className={styles.panel} aria-labelledby="my-reports-title">
            <div className={styles.panelHead}>
              <h2 id="my-reports-title">{t.auth.myReportsTitle}</h2>
              <span>{plural(locale, reports.length, t.reports.count)}</span>
            </div>
            {reports.length === 0 ? (
              <div className={styles.empty}>
                <p>{t.auth.myReportsEmpty}</p>
                <Link className={styles.primary} href="/report">{t.common.reportCta} <span aria-hidden="true">↗</span></Link>
              </div>
            ) : (
              <ul className={styles.list}>
                {reports.map((report) => {
                  const status = normalizeStatus(report.status);
                  const index = steps.indexOf(status as (typeof steps)[number]);
                  return (
                    <li key={report.id}>
                      <Link href={`/reports/${encodeURIComponent(report.id)}`} className={styles.item}>
                        <span className={styles.itemTop}>
                          <span>{categoryLabel(report.category, t.categories, t.reports.communityReport)}</span>
                          <span className={styles.status} data-status={status}>{status === "unknown" ? report.status || t.status.unknown : t.status[status]}</span>
                        </span>
                        <strong>{report.title || t.reports.untitled}</strong>
                        <span className={styles.itemMeta}>
                          {report.location || t.reports.noLocation} · {formatDateTime(report.created_at, locale, false) ?? t.reports.dateUnavailable}
                          {(report.support_count ?? 0) > 0 && <> · ✋ {report.support_count}</>}
                        </span>
                        <span className={styles.steps} aria-hidden="true">
                          {steps.map((step, i) => <i key={step} data-on={index >= i || undefined} />)}
                        </span>
                        {report.hidden && <span className={styles.hidden}>{t.auth.hiddenNote}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <aside className={styles.side}>
            <section className={styles.panel} aria-labelledby="details-title">
              <h2 id="details-title">{t.auth.detailsTitle}</h2>
              <ProfileForm t={t.auth} displayName={user.displayName ?? ""} showName={user.showName} />
            </section>
            <section className={styles.panel}>
              <Link className={styles.textLink} href="/profile/password">{t.auth.changePassword} →</Link>
            </section>
            <section className={styles.panel}>
              <DeleteAccount t={t.auth} />
            </section>
          </aside>
        </div>
      </section>
      <SiteFooter t={t} />
    </main>
  );
}
