import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BrandMark } from "@/app/components/site-chrome";
import { fill, plural } from "@/lib/dictionaries";
import { getI18n } from "@/lib/i18n";
import { categoryLabel, formatDateTime, normalizeStatus, type Report } from "@/lib/reports";
import { getAdmin } from "@/lib/supabase-server";
import { setHidden, signOut, updateStatus } from "./actions";
import styles from "./admin.module.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.admin.metaTitle, robots: { index: false, follow: false } };
}

const views = ["all", "open", "in_progress", "resolved", "hidden"] as const;
type View = (typeof views)[number];

export default async function AdminPage({ searchParams }: PageProps<"/admin">) {
  const [{ locale, t }, params, { supabase, user, isAdmin }] = await Promise.all([getI18n(), searchParams, getAdmin()]);
  if (!user) redirect("/admin/login");
  if (!isAdmin) {
    return (
      <main className={styles.loginPage}>
        <div className={styles.loginCard}>
          <h1>{t.admin.errNotAdmin}</h1>
          <form action={signOut}><button className={styles.secondary} type="submit">{t.admin.signOut}</button></form>
        </div>
      </main>
    );
  }

  const viewParam = Array.isArray(params.view) ? params.view[0] : params.view;
  const view: View = (views as readonly string[]).includes(viewParam ?? "") ? (viewParam as View) : "all";
  const q = (Array.isArray(params.q) ? params.q[0] : params.q)?.trim().slice(0, 100) ?? "";
  const saved = Array.isArray(params.saved) ? params.saved[0] : params.saved;

  const { data, error } = await supabase.from("reports").select("*").order("created_at", { ascending: false }).limit(500);
  const all = (data ?? []) as Report[];
  const needle = q.toLocaleLowerCase(locale);
  const reports = all.filter((report) => {
    const matchesView = view === "all" ? true : view === "hidden" ? Boolean(report.hidden) : !report.hidden && normalizeStatus(report.status) === view;
    const matchesQuery = !needle || `${report.title ?? ""} ${report.location ?? ""}`.toLocaleLowerCase(locale).includes(needle);
    return matchesView && matchesQuery;
  });
  const counts = Object.fromEntries(
    views.map((key) => [key, all.filter((report) => (key === "all" ? true : key === "hidden" ? report.hidden : !report.hidden && normalizeStatus(report.status) === key)).length]),
  ) as Record<View, number>;
  const back = `?${new URLSearchParams({ ...(view !== "all" ? { view } : {}), ...(q ? { q } : {}) }).toString()}`;
  const tabLabel = (key: View) => (key === "all" ? t.admin.tabAll : key === "hidden" ? t.admin.tabHidden : t.status[key]);

  return (
    <main className={styles.page}>
      <header className={styles.topbar}>
        <Link className="brand" href="/" aria-label={t.common.homeAria}><BrandMark /><span>city<span className="brand-accent">eye</span></span></Link>
        <div className={styles.account}>
          <span>{fill(t.admin.signedInAs, { email: user.email ?? "" })}</span>
          <form action={signOut}><button className={styles.secondary} type="submit">{t.admin.signOut}</button></form>
        </div>
      </header>

      <section className={styles.content}>
        <nav className={styles.tabs} aria-label={t.admin.metaTitle}>
          <Link href="/admin" aria-current="page">{t.admin.reportsTab}</Link>
          <Link href="/admin/community">{t.admin.communityTab}</Link>
        </nav>
        <h1>{t.admin.title}</h1>
        <nav className={styles.tabs} aria-label={t.admin.statusLabel}>
          {views.map((key) => (
            <Link key={key} href={key === "all" ? `/admin${q ? `?q=${encodeURIComponent(q)}` : ""}` : `/admin?view=${key}${q ? `&q=${encodeURIComponent(q)}` : ""}`} aria-current={view === key ? "page" : undefined}>
              {tabLabel(key)} <span>{counts[key]}</span>
            </Link>
          ))}
        </nav>
        <form className={styles.search} role="search">
          {view !== "all" && <input type="hidden" name="view" value={view} />}
          <input type="search" name="q" defaultValue={q} placeholder={t.admin.searchPlaceholder} aria-label={t.admin.searchPlaceholder} />
          <button className={styles.secondary} type="submit">{t.admin.search}</button>
        </form>

        {error ? (
          <p className={styles.empty} role="alert">{t.reports.errorTitle}</p>
        ) : reports.length === 0 ? (
          <p className={styles.empty}>{t.admin.empty}</p>
        ) : (
          <>
            <p className={styles.count}>{plural(locale, reports.length, t.reports.count)}</p>
            <ul className={styles.list}>
              {reports.map((report) => {
                const status = normalizeStatus(report.status);
                const changed = formatDateTime(report.status_changed_at, locale);
                return (
                  <li key={report.id} className={styles.row} data-hidden={report.hidden || undefined}>
                    {report.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element -- user photos come from Supabase Storage
                      <img className={styles.thumb} src={report.image_url} alt="" loading="lazy" />
                    ) : (
                      <span className={styles.thumb} aria-hidden="true">⌖</span>
                    )}
                    <div className={styles.info}>
                      <div className={styles.meta}>
                        <span>{categoryLabel(report.category, t.categories, t.reports.communityReport)}</span>
                        <span>{formatDateTime(report.created_at, locale) ?? t.reports.dateUnavailable}</span>
                        {(report.support_count ?? 0) > 0 && <span>✋ {fill(t.admin.supporters, { count: report.support_count ?? 0 })}</span>}
                        {report.hidden && <strong className={styles.hiddenBadge}>{t.admin.hiddenBadge}</strong>}
                        {saved === String(report.id) && <strong className={styles.savedBadge} role="status">✓ {t.admin.saved}</strong>}
                      </div>
                      <h2>{report.title || t.reports.untitled}</h2>
                      <p>{report.location || t.reports.noLocation}</p>
                      {changed && <p className={styles.changed}>{fill(t.admin.statusChanged, { date: changed })}</p>}
                    </div>
                    <div className={styles.controls}>
                      <form action={updateStatus} className={styles.statusForm}>
                        <input type="hidden" name="id" value={report.id} />
                        <input type="hidden" name="back" value={back} />
                        <label className="sr-only" htmlFor={`status-${report.id}`}>{t.admin.statusLabel}</label>
                        <select id={`status-${report.id}`} name="status" defaultValue={status === "unknown" ? "open" : status} data-status={status}>
                          <option value="open">{t.status.open}</option>
                          <option value="in_progress">{t.status.in_progress}</option>
                          <option value="resolved">{t.status.resolved}</option>
                        </select>
                        <button className={styles.primary} type="submit">{t.admin.save}</button>
                      </form>
                      <div className={styles.rowActions}>
                        <form action={setHidden}>
                          <input type="hidden" name="id" value={report.id} />
                          <input type="hidden" name="back" value={back} />
                          <input type="hidden" name="hidden" value={report.hidden ? "false" : "true"} />
                          <button className={styles.link} type="submit">{report.hidden ? t.admin.unhide : t.admin.hide}</button>
                        </form>
                        {!report.hidden && <Link className={styles.link} href={`/reports/${encodeURIComponent(report.id)}`} target="_blank">{t.admin.view} ↗</Link>}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>
    </main>
  );
}
