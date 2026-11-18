import { fill, type Dictionary, type Locale } from "@/lib/dictionaries";
import type { CommunityPost, FlagTarget } from "@/lib/community";
import { formatDateTime, formatRelative } from "@/lib/reports";
import type { CurrentUser } from "@/lib/supabase-server";
import { deletePost, flagPost, moderatePost } from "./actions";
import styles from "./community.module.css";

export function postingNote(user: CurrentUser, t: Dictionary["community"]) {
  return user.showName && user.displayName ? fill(t.postingAs, { name: user.displayName }) : t.postingAnon;
}

export function Avatar({ name, official }: { name: string; official: boolean }) {
  return (
    <span className={styles.avatar} data-official={official || undefined} aria-hidden="true">
      {official ? "✓" : name.charAt(0).toLocaleUpperCase()}
    </span>
  );
}

export function PostByline({ post, user, t, locale }: { post: CommunityPost; user: CurrentUser | null; t: Dictionary["community"]; locale: Locale }) {
  const name = post.author_name || (post.is_official ? t.officialName : t.neighbor);
  const mine = Boolean(user && post.user_id === user.id);
  return (
    <span className={styles.byline}>
      <strong>{name}</strong>
      {mine && <span className={styles.youTag}>{t.you}</span>}
      {post.is_official && <span className={styles.officialTag}>{t.official}</span>}
      <time dateTime={post.created_at} title={formatDateTime(post.created_at, locale) ?? undefined}>{formatRelative(post.created_at, locale)}</time>
    </span>
  );
}

export function PostActions({ post, type, user, path, t }: { post: CommunityPost; type: FlagTarget; user: CurrentUser | null; path: string; t: Dictionary["community"] }) {
  if (!user) return null;
  const mine = post.user_id === user.id;
  return (
    <div className={styles.postActions}>
      {!mine && !post.is_official && (
        <form action={flagPost}>
          <input type="hidden" name="type" value={type} />
          <input type="hidden" name="id" value={post.id} />
          <input type="hidden" name="path" value={path} />
          <button type="submit" title={t.flagTitle}>⚑ {t.flag}</button>
        </form>
      )}
      {user.isAdmin && (
        <form action={moderatePost}>
          <input type="hidden" name="type" value={type} />
          <input type="hidden" name="id" value={post.id} />
          <input type="hidden" name="path" value={path} />
          <input type="hidden" name="hidden" value={post.hidden ? "false" : "true"} />
          <button type="submit">{post.hidden ? t.show : t.hide}</button>
        </form>
      )}
      {(mine || user.isAdmin) && (
        <form action={deletePost}>
          <input type="hidden" name="type" value={type} />
          <input type="hidden" name="id" value={post.id} />
          <input type="hidden" name="path" value={path} />
          <button type="submit" data-danger>{t.delete}</button>
        </form>
      )}
    </div>
  );
}

export function PostList({ posts, type, user, path, t, locale, empty }: { posts: CommunityPost[]; type: FlagTarget; user: CurrentUser | null; path: string; t: Dictionary["community"]; locale: Locale; empty: string }) {
  if (posts.length === 0) return <p className={styles.empty}>{empty}</p>;
  return (
    <ol className={styles.postList}>
      {posts.map((post) => (
        <li key={post.id} id={`${type}-${post.id}`} className={styles.post} data-official={post.is_official || undefined} data-hidden={post.hidden || undefined}>
          <Avatar name={post.author_name || t.neighbor} official={post.is_official} />
          <div className={styles.postBody}>
            <PostByline post={post} user={user} t={t} locale={locale} />
            {post.hidden && <p className={styles.hiddenNote}>{user?.isAdmin ? t.hiddenAdmin : t.hiddenOwn}</p>}
            <p className={styles.postText}>{post.body}</p>
            <PostActions post={post} type={type} user={user} path={path} t={t} />
          </div>
        </li>
      ))}
    </ol>
  );
}
