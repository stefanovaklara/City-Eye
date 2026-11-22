import { plural, type Dictionary, type Locale } from "@/lib/dictionaries";
import type { ReportComment } from "@/lib/community";
import { createSupabaseServerClient, getCurrentUser } from "@/lib/supabase-server";
import { ReplyForm, SignInPrompt } from "@/app/community/post-form";
import { PostList, postingNote } from "@/app/community/post-list";
import styles from "@/app/community/community.module.css";
import FollowButton from "@/app/notifications/follow-button";

export default async function ReportComments({ reportId, t, locale, flagged }: { reportId: string; t: Dictionary; locale: Locale; flagged: boolean }) {
  const user = await getCurrentUser();
  let comments: ReportComment[] = [];
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from("report_comments")
      .select("id, report_id, user_id, author_name, body, is_official, hidden, created_at")
      .eq("report_id", reportId)
      .order("created_at", { ascending: true })
      .limit(200);
    comments = (data ?? []) as ReportComment[];
  } catch {
    comments = [];
  }
  const c = t.community;
  const path = `/reports/${encodeURIComponent(reportId)}`;
  const official = comments.filter((comment) => comment.is_official && !comment.hidden).at(-1);

  return (
    <section className={styles.thread} id="conversation" aria-labelledby="conversation-title">
      <header className={styles.threadHead}>
        <h2 id="conversation-title">{c.commentsTitle}</h2>
        {comments.length > 0 && <span>{plural(locale, comments.length, c.commentCount)}</span>}
      </header>
      <p className={styles.threadIntro}>{c.commentsIntro}</p>
      <FollowButton type="report" id={reportId} path={`${path}#conversation`} t={t.follow} />
      {official && (
        <div className={styles.officialCallout}>
          <strong>✓ {c.official}</strong>
          <p>{official.body}</p>
        </div>
      )}
      {flagged && <p className={styles.formDone} role="status">{c.flagged}</p>}
      <PostList posts={comments} type="comment" user={user} path={path} t={c} locale={locale} empty={c.commentsEmpty} />
      {user ? <ReplyForm t={c} mode="comment" targetId={reportId} postingNote={postingNote(user, c)} /> : <SignInPrompt t={c} next={`${path}#conversation`} />}
    </section>
  );
}
