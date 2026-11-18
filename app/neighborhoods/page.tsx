import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/app/components/site-chrome";
import { DiscussionCard, Guidelines } from "@/app/community/discussion-parts";
import styles from "@/app/community/community.module.css";
import { areas, type Discussion } from "@/lib/community";
import { plural } from "@/lib/dictionaries";
import { getI18n } from "@/lib/i18n";
import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.community.metaTitle, description: t.community.metaDescription };
}

async function loadOverview() {
  try {
    const [{ data: activity }, { data: latest }] = await Promise.all([
      supabase.from("discussions").select("area").eq("hidden", false).limit(5000),
      supabase.from("discussions").select("*").eq("hidden", false).order("last_activity_at", { ascending: false }).limit(6),
    ]);
    const counts = new Map<string, number>();
    for (const row of activity ?? []) counts.set(row.area, (counts.get(row.area) ?? 0) + 1);
    return { counts, latest: (latest ?? []) as Discussion[] };
  } catch {
    return { counts: new Map<string, number>(), latest: [] as Discussion[] };
  }
}

export default async function NeighborhoodsPage() {
  const [{ locale, t }, { counts, latest }] = await Promise.all([getI18n(), loadOverview()]);
  const c = t.community;
  const groups = [
    { heading: c.skopjeHeading, items: areas.filter((area) => area.kind === "municipality") },
    { heading: c.citiesHeading, items: areas.filter((area) => area.kind === "city") },
  ];

  return (
    <main className={styles.page}>
      <SiteHeader t={t} locale={locale} current="neighborhoods" />
      <section className={styles.content}>
        <header className={styles.hero}>
          <span className={styles.eyebrow}>{c.eyebrow}</span>
          <h1>{c.title}</h1>
          <p>{c.intro}</p>
        </header>

        <div className={styles.layout}>
          <div className={styles.mainColumn}>
            {groups.map((group) => (
              <section key={group.heading} className={styles.areaGroup} aria-labelledby={`group-${group.heading}`}>
                <h2 id={`group-${group.heading}`}>{group.heading}</h2>
                <ul className={styles.areaGrid}>
                  {group.items.map((area) => {
                    const count = counts.get(area.slug) ?? 0;
                    return (
                      <li key={area.slug}>
                        <Link href={`/neighborhoods/${area.slug}`} className={styles.areaCard} data-active={count > 0 || undefined}>
                          <strong>{area[locale]}</strong>
                          <span>{count > 0 ? plural(locale, count, c.conversations) : c.quiet}</span>
                          <i aria-hidden="true">→</i>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}

            <section className={styles.latest} aria-labelledby="latest-title">
              <h2 id="latest-title">{c.latestTitle}</h2>
              {latest.length === 0 ? (
                <p className={styles.empty}>{c.latestEmpty}</p>
              ) : (
                <ul className={styles.discussionList}>
                  {latest.map((discussion) => (
                    <li key={discussion.id}><DiscussionCard discussion={discussion} t={c} locale={locale} showArea /></li>
                  ))}
                </ul>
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
