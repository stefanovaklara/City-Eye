import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/app/components/site-chrome";
import { fill } from "@/lib/dictionaries";
import { getI18n } from "@/lib/i18n";
import styles from "./about.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.about.metaTitle, description: t.about.metaDescription };
}

const cities = [
  { query: "Skopje", mk: "Скопје", en: "Skopje" },
  { query: "Bitola", mk: "Битола", en: "Bitola" },
  { query: "Ohrid", mk: "Охрид", en: "Ohrid" },
  { query: "London", mk: "Лондон", en: "London" },
  { query: "Berlin", mk: "Берлин", en: "Berlin" },
  { query: "New York", mk: "Њујорк", en: "New York" },
] as const;

export default async function AboutPage() {
  const { locale, t } = await getI18n();

  const steps = [
    { title: t.home.stepSpotTitle, text: t.home.stepSpotText },
    { title: t.home.stepShareTitle, text: t.home.stepShareText },
    { title: t.home.stepChangeTitle, text: t.home.stepChangeText },
  ];
  const statuses = [
    { tone: "gold", label: t.status.open, text: t.about.statusOpen },
    { tone: "coral", label: t.status.in_progress, text: t.about.statusProgress },
    { tone: "green", label: t.status.resolved, text: t.about.statusResolved },
  ];
  const values = [
    { icon: "◎", title: t.about.valueOpenTitle, text: t.about.valueOpenText },
    { icon: "⌖", title: t.about.valueLocalTitle, text: t.about.valueLocalText },
    { icon: "◍", title: t.about.valueGlobalTitle, text: t.about.valueGlobalText },
    { icon: "♡", title: t.about.valuePrivacyTitle, text: t.about.valuePrivacyText },
  ];

  return (
    <main className={styles.page}>
      <SiteHeader t={t} locale={locale} current="about" />

      <section className={styles.hero} aria-labelledby="about-title">
        <span className={styles.eyebrow}>{t.about.eyebrow}</span>
        <h1 id="about-title">{t.about.title}</h1>
        <p>{t.about.intro}</p>
      </section>

      <section className={styles.why} aria-labelledby="why-title">
        <h2 id="why-title">{t.about.whyTitle}</h2>
        <p>{t.about.whyText}</p>
      </section>

      <section className={styles.section} aria-labelledby="how-title">
        <h2 id="how-title">{t.about.howTitle}</h2>
        <ol className={styles.steps}>
          {steps.map((step, index) => (
            <li key={step.title}>
              <span className={styles.stepNumber}>{String(index + 1).padStart(2, "0")}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.section} aria-labelledby="statuses-title">
        <h2 id="statuses-title">{t.about.statusesTitle}</h2>
        <ul className={styles.statuses}>
          {statuses.map((status) => (
            <li key={status.label}>
              <span className={styles.statusPill} data-tone={status.tone}><i aria-hidden="true" />{status.label}</span>
              <p>{status.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="city-reach" id="cities" aria-labelledby="city-reach-title">
        <div className="city-reach-copy"><span className="eyebrow">{t.home.reachEyebrow}</span><h2 id="city-reach-title">{t.home.reachTitle}</h2><p>{t.home.reachText}</p></div>
        <ul className="city-list" aria-label={t.home.reachListAria}>
          {cities.map((city) => (
            <li key={city.query}><Link href={`/reports?q=${encodeURIComponent(city.query)}`} aria-label={fill(t.home.cityLinkAria, { city: city[locale] })}>{city[locale]}</Link></li>
          ))}
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="values-title">
        <h2 id="values-title">{t.about.valuesTitle}</h2>
        <ul className={styles.values}>
          {values.map((value) => (
            <li key={value.title}>
              <span className={styles.valueIcon} aria-hidden="true">{value.icon}</span>
              <h3>{value.title}</h3>
              <p>{value.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.cta} aria-labelledby="cta-title">
        <div>
          <h2 id="cta-title">{t.about.ctaTitle}</h2>
          <p>{t.about.ctaText}</p>
        </div>
        <div className={styles.ctaActions}>
          <Link className={styles.ctaPrimary} href="/report">{t.common.reportCta} <span aria-hidden="true">↗</span></Link>
          <Link className={styles.ctaSecondary} href="/reports">{t.common.exploreReports}</Link>
        </div>
      </section>

      <SiteFooter t={t} />
    </main>
  );
}
