import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/app/components/site-chrome";
import { getI18n } from "@/lib/i18n";
import { notificationHref, notificationText, type NotificationRow } from "@/lib/notifications";
import { createSupabaseServerClient, getCurrentUser } from "@/lib/supabase-server";
import { formatRelative } from "@/lib/reports";
import { markAllRead, removeNotification } from "./actions";
import styles from "./notifications.module.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.notifications.title, robots: { index: false, follow: false } };
}

export default async function NotificationsPage() {
  const [{ locale, t }, user] = await Promise.all([getI18n(), getCurrentUser()]);
  const n = t.notifications;
  if (!user) redirect("/login?next=/notifications");

  let rows: NotificationRow[] = [];
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from("notifications")
      .select("id, kind, report_id, discussion_id, area, title, status, actor_name, excerpt, read_at, created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    rows = (data ?? []) as NotificationRow[];
  } catch {
    rows = [];
  }
  const unread = rows.filter((row) => !row.read_at).length;

  return (
    <main className={styles.page}>
      <SiteHeader t={t} locale={locale} current="notifications" />
      <section className={styles.content}>
        <header className={styles.head}>
          <div>
            <h1>{n.title}</h1>
            <p>{n.intro}</p>
          </div>
          {unread > 0 && (
            <form action={markAllRead}>
              <button className={styles.secondary} type="submit">{n.markAll}</button>
            </form>
          )}
        </header>

        {rows.length === 0 ? (
          <p className={styles.empty}>{n.empty}</p>
        ) : (
          <ul className={styles.list}>
            {rows.map((row) => (
              <li key={row.id} className={styles.item} data-unread={!row.read_at || undefined}>
                <Link href={notificationHref(row)} className={styles.itemLink}>
                  <span className={styles.itemText}>
                    {!row.read_at && <span className={styles.badge}>{n.unread}</span>}
                    {notificationText(row, t, locale)}
                  </span>
                  {row.excerpt && <span className={styles.excerpt}>{row.actor_name ? `${row.actor_name}: ` : ""}{row.excerpt}</span>}
                  <time dateTime={row.created_at}>{formatRelative(row.created_at, locale)}</time>
                </Link>
                <form action={removeNotification}>
                  <input type="hidden" name="id" value={row.id} />
                  <button className={styles.remove} type="submit" aria-label={n.remove}>×</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
      <SiteFooter t={t} />
    </main>
  );
}
