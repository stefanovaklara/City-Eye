import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader } from "@/app/components/site-chrome";
import { DiscussionCard, Guidelines } from "@/app/community/discussion-parts";
import { SignInPrompt, StartDiscussionForm } from "@/app/community/post-form";
import { postingNote } from "@/app/community/post-list";
import styles from "@/app/community/community.module.css";
import FollowButton from "@/app/notifications/follow-button";
import { discussionKinds, findArea, isDiscussionKind, type Discussion } from "@/lib/community";
import { fill } from "@/lib/dictionaries";
import { getI18n } from "@/lib/i18n";
import { createSupabaseServerClient, getCurrentUser } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/neighborhoods/[area]">): Promise<Metadata> {
  const [{ area: slug }, { locale, t }] = await Promise.all([params, getI18n()]);
  const area = findArea(slug);
  if (!area) return { title: t.notFound.title, robots: { index: false } };
  return { title: `${area[locale]} · ${t.community.metaTitle}`, description: fill(t.community.areaIntro, { area: area[locale] }) };
}

export default async function AreaPage({ params, searchParams }: PageProps<"/neighborhoods/[area]">) {
  const [{ area: slug }, query, { locale, t }, user] = await Promise.all([params, searchParams, getI18n(), getCurrentUser()]);
  const area = findArea(slug);
  if (!area) notFound();
  const c = t.community;
  const kindParam = Array.isArray(query.kind) ? query.kind[0] : query.kind;
  const kind = isDiscussionKind(kindParam) ? kindParam : null;

  let discussions: Discussion[] = [];
  try {
    const supabase = await createSupabaseServerClient();
    let request = supabase.from("discussions").select("*").eq("area", area.slug).order("last_activity_at", { ascending: false }).limit(60);
    if (kind) request = request.eq("kind", kind);
    const { data } = await request;
    discussions = (data ?? []) as Discussion[];
  } catch {
    discussions = [];
  }
  const name = area[locale];

  return (
    <main className={styles.page}>
      <SiteHeader t={t} locale={locale} current="neighborhoods" />
      <section className={styles.content}>
        <nav className={styles.breadcrumb} aria-label={c.backAll}>
          <Link href="/neighborhoods">{c.backAll}</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{name}</span>
        </nav>
        <header className={styles.hero}>
          <span className={styles.eyebrow}>{c.areaEyebrow}</span>
          <h1>{name}</h1>
          <p>{fill(c.areaIntro, { area: name })}</p>
          <div className={styles.heroLinks}>
            <FollowButton type="area" id={area.slug} path={`/neighborhoods/${area.slug}`} t={t.follow} areaLabel={name} compact />
            <a className={styles.primarySmall} href="#start">{c.startTitle}</a>
            {area.slug !== "other" && <Link className={styles.secondarySmall} href={`/reports?q=${encodeURIComponent(area.mk)}`}>{fill(c.areaReports, { area: name })} →</Link>}
          </div>
        </header>

        <div className={styles.layout}>
          <div className={styles.mainColumn}>
            <nav className={styles.kindFilter} aria-label={c.kindLabel}>
              <Link href={`/neighborhoods/${area.slug}`} aria-current={!kind ? "page" : undefined}>{c.allKinds}</Link>
              {discussionKinds.map((value) => (
                <Link key={value} href={`/neighborhoods/${area.slug}?kind=${value}`} aria-current={kind === value ? "page" : undefined} data-kind={value}>{c.kinds[value]}</Link>
              ))}
            </nav>

            {discussions.length === 0 ? (
              <p className={styles.empty}>{fill(c.areaEmpty, { area: name })}</p>
            ) : (
              <ul className={styles.discussionList}>
                {discussions.map((discussion) => (
                  <li key={discussion.id}><DiscussionCard discussion={discussion} t={c} locale={locale} /></li>
                ))}
              </ul>
            )}

            <section className={styles.startBox} id="start" aria-labelledby="start-title">
              <h2 id="start-title">{c.startTitle}</h2>
              {user ? <StartDiscussionForm t={c} area={area.slug} postingNote={postingNote(user, c)} /> : <SignInPrompt t={c} next={`/neighborhoods/${area.slug}#start`} />}
            </section>
          </div>
          <Guidelines t={c} />
        </div>
      </section>
      <SiteFooter t={t} />
    </main>
  );
}
