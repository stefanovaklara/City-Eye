import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { SiteFooter, SiteHeader } from "@/app/components/site-chrome";
import { Guidelines, KindTag } from "@/app/community/discussion-parts";
import { ReplyForm, SignInPrompt } from "@/app/community/post-form";
import { Avatar, PostActions, PostByline, PostList, postingNote } from "@/app/community/post-list";
import styles from "@/app/community/community.module.css";
import FollowButton from "@/app/notifications/follow-button";
import { findArea, type Discussion, type DiscussionReply } from "@/lib/community";
import { plural } from "@/lib/dictionaries";
import { getI18n } from "@/lib/i18n";
import { createSupabaseServerClient, getCurrentUser } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const loadDiscussion = cache(async (id: string) => {
  if (!UUID.test(id)) return { discussion: null, replies: [] as DiscussionReply[] };
  try {
    const supabase = await createSupabaseServerClient();
    const [{ data: discussion }, { data: replies }] = await Promise.all([
      supabase.from("discussions").select("*").eq("id", id).maybeSingle(),
      supabase.from("discussion_replies").select("*").eq("discussion_id", id).order("created_at", { ascending: true }).limit(500),
    ]);
    return { discussion: discussion as Discussion | null, replies: (replies ?? []) as DiscussionReply[] };
  } catch {
    return { discussion: null, replies: [] as DiscussionReply[] };
  }
});

export async function generateMetadata({ params }: PageProps<"/neighborhoods/[area]/[id]">): Promise<Metadata> {
  const [{ id }, { t }] = await Promise.all([params, getI18n()]);
  const { discussion } = await loadDiscussion(id);
  if (!discussion) return { title: t.notFound.title, robots: { index: false } };
  return { title: discussion.title, description: discussion.body.slice(0, 160), ...(discussion.hidden ? { robots: { index: false } } : {}) };
}

export default async function DiscussionPage({ params, searchParams }: PageProps<"/neighborhoods/[area]/[id]">) {
  const [{ area: slug, id }, query, { locale, t }, user] = await Promise.all([params, searchParams, getI18n(), getCurrentUser()]);
  const area = findArea(slug);
  const { discussion, replies } = await loadDiscussion(id);
  if (!area || !discussion || discussion.area !== area.slug) notFound();
  const c = t.community;
  const path = `/neighborhoods/${area.slug}/${discussion.id}`;
  const flagged = query.flagged === "1";

  return (
    <main className={styles.page}>
      <SiteHeader t={t} locale={locale} current="neighborhoods" />
      <section className={styles.content}>
        <nav className={styles.breadcrumb} aria-label={c.backAll}>
          <Link href="/neighborhoods">{c.backAll}</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/neighborhoods/${area.slug}`}>{area[locale]}</Link>
        </nav>

        <div className={styles.layout}>
          <div className={styles.mainColumn}>
            <article className={styles.discussion} id={`discussion-${discussion.id}`} data-official={discussion.is_official || undefined} data-hidden={discussion.hidden || undefined}>
              <span className={styles.cardTags}><KindTag kind={discussion.kind} t={c} /></span>
              <h1>{discussion.title}</h1>
              <div className={styles.discussionAuthor}>
                <Avatar name={discussion.author_name || c.neighbor} official={discussion.is_official} />
                <PostByline post={discussion} user={user} t={c} locale={locale} />
              </div>
              {discussion.hidden && <p className={styles.hiddenNote}>{user?.isAdmin ? c.hiddenAdmin : c.hiddenOwn}</p>}
              <p className={styles.discussionBody}>{discussion.body}</p>
              <FollowButton type="discussion" id={discussion.id} path={path} t={t.follow} />
              <PostActions post={discussion} type="discussion" user={user} path={path} t={c} />
            </article>

            {flagged && <p className={styles.formDone} role="status">{c.flagged}</p>}

            <section className={styles.thread} id="replies" aria-labelledby="replies-title">
              <header className={styles.threadHead}>
                <h2 id="replies-title">{c.repliesTitle}</h2>
                {replies.length > 0 && <span>{plural(locale, replies.length, c.replies)}</span>}
              </header>
              <PostList posts={replies} type="reply" user={user} path={path} t={c} locale={locale} empty={c.repliesEmpty} />
              {user ? (
                <ReplyForm t={c} mode="reply" targetId={discussion.id} area={area.slug} postingNote={postingNote(user, c)} />
              ) : (
                <SignInPrompt t={c} next={`${path}#replies`} />
              )}
            </section>
          </div>
          <Guidelines t={c} />
        </div>
      </section>
      <SiteFooter t={t} />
    </main>
  );
}
