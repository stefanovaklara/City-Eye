import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/app/components/site-chrome";
import { DiscussionCard } from "@/app/community/discussion-parts";
import styles from "@/app/community/community.module.css";
import { areas, type Discussion } from "@/lib/community";
import { getI18n } from "@/lib/i18n";
import { supabase } from "@/lib/supabase";
import AreaPicker, { type PickerArea } from "./area-picker";
import local from "./neighborhoods.module.css";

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
  const other = locale === "mk" ? "en" : "mk";
  const pickerAreas: PickerArea[] = areas.map((area) => ({
    slug: area.slug,
    label: area[locale],
    other: area[other],
    group: area.slug === "other" ? "other" : area.kind === "municipality" ? "skopje" : "cities",
    count: counts.get(area.slug) ?? 0,
  }));

  return (
    <main className={styles.page}>
      <SiteHeader t={t} locale={locale} current="neighborhoods" />
      <section className={styles.content}>
        <header className={local.hero}>
          <span className={styles.eyebrow}>{c.eyebrow}</span>
          <h1>{c.title}</h1>
          <p>{c.intro} <Link href="/report">{c.reportInstead} →</Link></p>
        </header>

        <AreaPicker areas={pickerAreas} t={{ home: t.home, categories: t.categories, community: t.community }} locale={locale} />

        <section className={local.latest} aria-labelledby="latest-title">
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

        <details className={local.rules}>
          <summary>{c.guidelinesToggle}</summary>
          <ol>
            <li>{c.guideline1}</li>
            <li>{c.guideline2}</li>
            <li>{c.guideline3}</li>
            <li>{c.guideline4}</li>
          </ol>
          <p>{c.guidelinesFlag}</p>
          <p><strong>112</strong> {c.emergency}</p>
        </details>
      </section>
      <SiteFooter t={t} />
    </main>
  );
}
