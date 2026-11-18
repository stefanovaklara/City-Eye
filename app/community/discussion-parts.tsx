import Link from "next/link";
import { areaName, type Discussion } from "@/lib/community";
import { fill, plural, type Dictionary, type Locale } from "@/lib/dictionaries";
import { formatRelative } from "@/lib/reports";
import styles from "./community.module.css";

export function KindTag({ kind, t }: { kind: Discussion["kind"]; t: Dictionary["community"] }) {
  return <span className={styles.kindTag} data-kind={kind}>{t.kinds[kind]}</span>;
}

export function DiscussionCard({ discussion, t, locale, showArea = false }: { discussion: Discussion; t: Dictionary["community"]; locale: Locale; showArea?: boolean }) {
  const excerpt = discussion.body.length > 180 ? `${discussion.body.slice(0, 177).trimEnd()}…` : discussion.body;
  return (
    <Link className={styles.discussionCard} href={`/neighborhoods/${discussion.area}/${discussion.id}`} data-official={discussion.is_official || undefined}>
      <span className={styles.cardTags}>
        <KindTag kind={discussion.kind} t={t} />
        {discussion.is_official && <span className={styles.officialTag}>{t.official}</span>}
        {showArea && <span className={styles.areaTag}>⌖ {areaName(discussion.area, locale)}</span>}
      </span>
      <strong>{discussion.title}</strong>
      <span className={styles.excerpt}>{excerpt}</span>
      <span className={styles.cardMeta}>
        <span>{discussion.author_name || (discussion.is_official ? t.officialName : t.neighbor)}</span>
        <span>💬 {discussion.reply_count > 0 ? plural(locale, discussion.reply_count, t.replies) : t.noReplies}</span>
        <span>{fill(t.active, { time: formatRelative(discussion.last_activity_at, locale) ?? "" })}</span>
      </span>
    </Link>
  );
}

export function Guidelines({ t }: { t: Dictionary["community"] }) {
  return (
    <aside className={styles.guidelines} aria-labelledby="guidelines-title">
      <h2 id="guidelines-title">{t.guidelinesTitle}</h2>
      <ol>
        <li>{t.guideline1}</li>
        <li>{t.guideline2}</li>
        <li>{t.guideline3}</li>
        <li>{t.guideline4}</li>
      </ol>
      <p className={styles.guidelinesNote}>{t.guidelinesFlag}</p>
      <p className={styles.emergency}><strong>112</strong> {t.emergency}</p>
      <Link className={styles.reportLink} href="/report">{t.reportInstead} <span aria-hidden="true">→</span></Link>
    </aside>
  );
}
