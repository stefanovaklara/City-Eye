import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { deletePost, moderatePost } from "@/app/community/actions";
import { BrandMark } from "@/app/components/site-chrome";
import { areaName, type CommunityPost, type Discussion, type DiscussionReply, type FlagTarget, type ReportComment } from "@/lib/community";
import { fill } from "@/lib/dictionaries";
import { getI18n } from "@/lib/i18n";
import { formatDateTime } from "@/lib/reports";
import { getAdmin } from "@/lib/supabase-server";
import { signOut } from "../actions";
import styles from "../admin.module.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.admin.communityTitle, robots: { index: false, follow: false } };
}

type Row = CommunityPost & { type: FlagTarget; href: string; heading: string | null; flags: number };

export default async function AdminCommunityPage() {
  const [{ locale, t }, { supabase, user, isAdmin }] = await Promise.all([getI18n(), getAdmin()]);
  if (!user) redirect("/admin/login");
  if (!isAdmin) redirect("/admin");

  const [comments, discussions, replies, flags] = await Promise.all([
    supabase.from("report_comments").select("*").order("created_at", { ascending: false }).limit(100),
    supabase.from("discussions").select("*").order("created_at", { ascending: false }).limit(100),
    supabase.from("discussion_replies").select("*, discussions(area, title)").order("created_at", { ascending: false }).limit(100),
    supabase.from("content_flags").select("target_type, target_id").limit(5000),
  ]);
  const flagCount = new Map<string, number>();
  for (const flag of (flags.data ?? []) as { target_type: string; target_id: string }[]) flagCount.set(`${flag.target_type}:${flag.target_id}`, (flagCount.get(`${flag.target_type}:${flag.target_id}`) ?? 0) + 1);

  const rows: Row[] = [
    ...((comments.data ?? []) as ReportComment[]).map((post) => ({ ...post, type: "comment" as const, href: `/reports/${post.report_id}#comment-${post.id}`, heading: null })),
    ...((discussions.data ?? []) as Discussion[]).map((post) => ({ ...post, type: "discussion" as const, href: `/neighborhoods/${post.area}/${post.id}`, heading: `${post.title} · ${areaName(post.area, locale)}` })),
    ...((replies.data ?? []) as (DiscussionReply & { discussions: unknown })[]).map(({ discussions: joined, ...post }) => {
      const parent = joined as { area: string; title: string } | null;
      return { ...post, type: "reply" as const, href: parent ? `/neighborhoods/${parent.area}/${post.discussion_id}#reply-${post.id}` : "/neighborhoods", heading: parent ? `↳ ${parent.title}` : null };
    }),
  ]
    .map((row) => ({ ...row, flags: flagCount.get(`${row.type}:${row.id}`) ?? 0 }))
    .sort((a, b) => Number(b.hidden) - Number(a.hidden) || b.flags - a.flags || b.created_at.localeCompare(a.created_at));

  const typeLabel: Record<FlagTarget, string> = { comment: t.admin.typeComment, discussion: t.admin.typeDiscussion, reply: t.admin.typeReply };
  const path = "/admin/community";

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
          <Link href="/admin">{t.admin.reportsTab}</Link>
          <Link href="/admin/community" aria-current="page">{t.admin.communityTab}</Link>
        </nav>
        <h1>{t.admin.communityTitle}</h1>
        <p className={styles.count}>{t.admin.communityIntro}</p>

        {rows.length === 0 ? (
          <p className={styles.empty}>{t.admin.communityEmpty}</p>
        ) : (
          <ul className={styles.list}>
            {rows.map((row) => (
              <li key={`${row.type}-${row.id}`} className={styles.row} data-hidden={row.hidden || undefined}>
                <span className={styles.thumb} aria-hidden="true">{row.type === "discussion" ? "💬" : row.type === "reply" ? "↳" : "✎"}</span>
                <div className={styles.info}>
                  <div className={styles.meta}>
                    <span>{typeLabel[row.type]}</span>
                    <span>{row.author_name || (row.is_official ? t.community.officialName : t.community.neighbor)}{row.is_official ? ` · ${t.community.official}` : ""}</span>
                    <span>{formatDateTime(row.created_at, locale)}</span>
                    {row.flags > 0 && <strong className={styles.hiddenBadge}>⚑ {fill(t.admin.flags, { count: row.flags })}</strong>}
                    {row.hidden && <strong className={styles.hiddenBadge}>{t.admin.hiddenBadge}</strong>}
                  </div>
                  {row.heading && <h2>{row.heading}</h2>}
                  <p>{row.body.length > 280 ? `${row.body.slice(0, 277)}…` : row.body}</p>
                </div>
                <div className={styles.controls}>
                  <div className={styles.rowActions}>
                    <form action={moderatePost}>
                      <input type="hidden" name="type" value={row.type} />
                      <input type="hidden" name="id" value={row.id} />
                      <input type="hidden" name="path" value={path} />
                      <input type="hidden" name="hidden" value={row.hidden ? "false" : "true"} />
                      <button className={styles.link} type="submit">{row.hidden ? t.admin.unhide : t.admin.hide}</button>
                    </form>
                    <form action={deletePost}>
                      <input type="hidden" name="type" value={row.type} />
                      <input type="hidden" name="id" value={row.id} />
                      <input type="hidden" name="path" value={path} />
                      <button className={styles.link} type="submit">{t.community.delete}</button>
                    </form>
                    <Link className={styles.link} href={row.href} target="_blank">{t.admin.open} ↗</Link>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
