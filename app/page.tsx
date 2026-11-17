import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/app/components/site-chrome";
import { fill, plural, type Dictionary, type Locale } from "@/lib/dictionaries";
import { getI18n } from "@/lib/i18n";
import { categoryGroup, categoryLabel, categoryOrder, formatRelative, normalizeStatus, type CategoryKey, type Report, type StatusKey } from "@/lib/reports";
import { getAllReports } from "@/lib/report-queries";
import { computeStats, type ReportStats } from "@/lib/stats";

export const dynamic = "force-dynamic";

type HomeData =
  | { ok: true; latest: Report[]; total: number; counts: Record<StatusKey, number>; stats: ReportStats }
  | { ok: false };

async function getHomeData(): Promise<HomeData> {
  const { reports, ok } = await getAllReports();
  if (!ok) return { ok: false };
  const stats = computeStats(reports);
  return { ok: true, latest: reports.slice(0, 6), total: stats.total, counts: stats.byStatus, stats };
}

const statusTone: Record<StatusKey, "gold" | "coral" | "green"> = {
  open: "gold",
  in_progress: "coral",
  resolved: "green",
  unknown: "gold",
};

const categoryTone: Record<CategoryKey, "gold" | "coral" | "green"> = {
  roads: "coral",
  lighting: "gold",
  waste: "green",
  parks: "green",
  water: "gold",
  other: "gold",
};

function CityVisual({ t, locale, data }: { t: Dictionary; locale: Locale; data: HomeData }) {
  const number = new Intl.NumberFormat(locale);
  const count = (value: number) => (data.ok ? number.format(value) : "—");
  const active = data.ok ? data.counts.open + data.counts.in_progress : 0;

  const pulse = [
    { key: "open", icon: "!", tone: "coral", title: t.home.pulseOpenTitle, sub: t.home.pulseOpenSub, value: data.ok ? data.counts.open : 0 },
    { key: "in_progress", icon: "↻", tone: "gold", title: t.home.pulseProgressTitle, sub: t.home.pulseProgressSub, value: data.ok ? data.counts.in_progress : 0 },
    { key: "resolved", icon: "✓", tone: "green", title: t.home.pulseResolvedTitle, sub: t.home.pulseResolvedSub, value: data.ok ? data.counts.resolved : 0 },
  ] as const;

  return (
    <section className="visual-wrap" aria-label={t.home.visualAria}>
      <div className="visual-halo" />
      <div className="map-card">
        <div className="map-topline"><span className="live-dot" /><span>{t.home.mapTopline}</span><span className="map-menu" aria-hidden="true">•••</span></div>
        <div className="map-art" role="img" aria-label={t.home.mapAria}>
          <svg viewBox="0 0 560 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <rect width="560" height="360" fill="#e8efdf" />
            <path d="M-30 99 158 147 304 119 590 175M-35 283 166 229 313 258 585 205M204-25 225 390M417-20 367 387" stroke="white" strokeWidth="31" fill="none" />
            <path d="M-30 99 158 147 304 119 590 175M-35 283 166 229 313 258 585 205M204-25 225 390M417-20 367 387" stroke="#d9dfd1" strokeWidth="2" fill="none" strokeDasharray="4 5" />
            <path d="m11 29 67-14 18 46-59 15ZM290 18l83-4 11 51-71 7ZM463 249l75-17 13 57-74 20ZM71 183l63-20 15 42-67 20Z" fill="#d0dfc7" />
            <path d="M274 181c22-20 46-25 73-17 22 7 37 22 43 44-17 27-35 40-59 43-26-8-45-28-57-70Z" fill="#c1d8b8" />
          </svg>
          <span className="map-pin pin-one"><span>!</span></span><span className="map-pin pin-two"><span>!</span></span><span className="map-pin pin-three"><span>✓</span></span>
          {data.ok && <div className="map-label"><span className="live-dot" />{plural(locale, active, t.home.activeReports)}</div>}
        </div>
        <div className="map-foot"><span><strong>{t.home.mapFootTitle}</strong><br />{t.home.mapFootSub}</span><span className="map-zoom" aria-hidden="true">＋<i />−</span></div>
      </div>
      <div className="reports-card">
        <div className="reports-heading"><div><span className="eyebrow">{t.home.pulseEyebrow}</span><h3>{t.home.pulseTitle}</h3></div><Link href="/reports" aria-label={t.home.pulseAllAria}>↗</Link></div>
        <div className="report-list">
          {pulse.map((row) => (
            <Link className="report-row" href={`/reports?status=${row.key}`} key={row.key}>
              <span className={`report-icon ${row.tone}`} aria-hidden="true">{row.icon}</span>
              <span className="report-copy"><strong>{row.title}</strong><span>{row.sub}</span></span>
              <span className={`pulse-count status-${row.tone}`}>{count(row.value)}</span>
            </Link>
          ))}
        </div>
        <Link className="all-reports" href="/reports">{t.home.pulseAll} <span aria-hidden="true">→</span></Link>
      </div>
      <div className="floating-note"><span className="note-check" aria-hidden="true">✓</span><span><strong>{t.home.noteTitle}</strong><small>{t.home.noteSub}</small></span></div>
      {data.ok && (
        <div className="floating-stat"><span className="stat-spark" aria-hidden="true">✳</span><span><strong>{number.format(data.total)}</strong><small>{plural(locale, data.total, t.home.totalReports)}</small></span></div>
      )}
    </section>
  );
}

function RecentReports({ t, locale, data }: { t: Dictionary; locale: Locale; data: HomeData }) {
  return (
    <section className="recent-section" id="recent-reports" aria-labelledby="recent-reports-title">
      <div className="recent-heading">
        <div><span className="eyebrow">{t.home.recentEyebrow}</span><h2 id="recent-reports-title">{t.home.recentTitle}</h2></div>
        <Link className="recent-link" href="/reports">{t.home.recentLink} <span aria-hidden="true">→</span></Link>
      </div>
      {!data.ok ? (
        <div className="recent-state" role="alert"><span aria-hidden="true">!</span><div><strong>{t.home.recentErrorTitle}</strong><p>{t.home.recentErrorText}</p></div></div>
      ) : data.latest.length === 0 ? (
        <div className="recent-state" role="status">
          <span aria-hidden="true">✳</span>
          <div><strong>{t.home.recentEmptyTitle}</strong><p>{t.home.recentEmptyText}</p></div>
          <Link className="button button-primary recent-state-cta" href="/report">{t.common.reportCta} <span aria-hidden="true">↗</span></Link>
        </div>
      ) : (
        <div className="recent-grid">
          {data.latest.map((report) => {
            const status = normalizeStatus(report.status);
            const group = categoryGroup(report.category);
            const relative = formatRelative(report.created_at, locale);
            const title = report.title || t.reports.untitled;
            return (
              <Link className="recent-card-link" href={`/reports/${encodeURIComponent(report.id)}`} key={report.id} aria-label={fill(t.reports.viewAria, { title })}>
                <article className="recent-card">
                  <div className="recent-card-top">
                    <span className={`recent-category ${categoryTone[group]}`}>{categoryLabel(report.category, t.categories, t.reports.communityReport)}</span>
                    <span className={`recent-status status-${statusTone[status]}`}><i aria-hidden="true" />{status === "unknown" ? report.status || t.status.unknown : t.status[status]}</span>
                  </div>
                  <h3>{title}</h3>
                  <p className="recent-location"><span aria-hidden="true">⌖</span>{report.location || t.reports.noLocation}</p>
                  <span className="recent-card-cta">
                    <span className="recent-time">{relative}</span>
                    <span className="recent-view">{t.home.viewReport} <span aria-hidden="true">→</span></span>
                  </span>
                </article>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}

const categoryIcons: Record<CategoryKey, string> = {
  roads: "M7 3 4 21M17 3l3 18M12 4v3M12 10v3M12 16v3",
  lighting: "M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.6.6 1 1.4 1 2.3V16h6v-.2c0-.9.4-1.7 1-2.3A6 6 0 0 0 12 3Z",
  waste: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  parks: "M12 21v-5M6 16h12L12 3Z",
  water: "M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z",
  other: "M12 5v14M5 12h14",
};

const categoryDescription: Record<CategoryKey, keyof Dictionary["home"]> = {
  roads: "catDescRoads",
  lighting: "catDescLighting",
  waste: "catDescWaste",
  parks: "catDescParks",
  water: "catDescWater",
  other: "catDescOther",
};

function Categories({ t, locale, data }: { t: Dictionary; locale: Locale; data: HomeData }) {
  return (
    <section className="categories-section" aria-labelledby="categories-title">
      <div className="recent-heading">
        <div><span className="eyebrow">{t.home.categoriesEyebrow}</span><h2 id="categories-title">{t.home.categoriesTitle}</h2></div>
        <Link className="recent-link" href="/reports">{t.home.categoriesLink} <span aria-hidden="true">→</span></Link>
      </div>
      <ul className="category-grid">
        {categoryOrder.map((key) => (
          <li key={key}>
            <Link className="category-tile" href={`/reports?category=${key}`} data-tone={categoryTone[key]}>
              <span className="category-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={categoryIcons[key]} /></svg>
              </span>
              <span className="category-copy">
                <strong>{t.categories[key]}</strong>
                <small>{t.home[categoryDescription[key]] as string}</small>
              </span>
              {data.ok && <span className="category-count">{plural(locale, data.stats.byCategory[key], t.reports.count)}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Impact({ t, locale, data }: { t: Dictionary; locale: Locale; data: HomeData }) {
  if (!data.ok || data.stats.total === 0) return null;
  const number = new Intl.NumberFormat(locale);
  const share = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }).format(data.stats.resolvedShare);
  const items = [
    { value: number.format(data.stats.total), label: t.home.impactTotal },
    { value: share, label: t.home.impactResolved },
    { value: number.format(data.stats.thisMonth), label: t.home.impactMonth },
    { value: number.format(data.stats.cities.length), label: t.home.impactCities },
  ];
  return (
    <section className="impact-strip" aria-labelledby="impact-title">
      <div className="impact-copy">
        <span className="eyebrow">{t.home.impactEyebrow}</span>
        <h2 id="impact-title">{t.home.impactTitle}</h2>
        <Link className="recent-link" href="/stats">{t.home.impactLink} <span aria-hidden="true">→</span></Link>
      </div>
      <dl className="impact-numbers">
        {items.map((item) => (
          <div key={item.label}><dt>{item.label}</dt><dd>{item.value}</dd></div>
        ))}
      </dl>
    </section>
  );
}

function Faq({ t }: { t: Dictionary }) {
  const items = [
    [t.home.faq1q, t.home.faq1a],
    [t.home.faq2q, t.home.faq2a],
    [t.home.faq3q, t.home.faq3a],
    [t.home.faq4q, t.home.faq4a],
    [t.home.faq5q, t.home.faq5a],
    [t.home.faq6q, t.home.faq6a],
  ];
  return (
    <section className="faq-section" id="faq" aria-labelledby="faq-title">
      <div className="faq-intro"><span className="eyebrow">{t.home.faqEyebrow}</span><h2 id="faq-title">{t.home.faqTitle}</h2></div>
      <div className="faq-list">
        {items.map(([question, answer]) => (
          <details key={question}>
            <summary>{question}<span aria-hidden="true">+</span></summary>
            <p>{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function FinalCta({ t }: { t: Dictionary }) {
  return (
    <section className="final-cta" aria-labelledby="final-cta-title">
      <div>
        <h2 id="final-cta-title">{t.about.ctaTitle}</h2>
        <p>{t.about.ctaText}</p>
      </div>
      <div className="final-cta-actions">
        <Link className="final-cta-primary" href="/report">{t.common.reportCta} <span aria-hidden="true">↗</span></Link>
        <Link className="final-cta-secondary" href="/reports">{t.common.exploreReports}</Link>
      </div>
    </section>
  );
}

const cities = [
  { query: "Skopje", mk: "Скопје", en: "Skopje" },
  { query: "Bitola", mk: "Битола", en: "Bitola" },
  { query: "Ohrid", mk: "Охрид", en: "Ohrid" },
  { query: "London", mk: "Лондон", en: "London" },
  { query: "Berlin", mk: "Берлин", en: "Berlin" },
  { query: "New York", mk: "Њујорк", en: "New York" },
] as const;

export default async function Home() {
  const [{ locale, t }, data] = await Promise.all([getI18n(), getHomeData()]);

  return (
    <main>
      <SiteHeader t={t} locale={locale} home />
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow hero-kicker"><span className="kicker-icon" aria-hidden="true">✳</span>{t.home.kicker}</div>
          <h1>{t.home.titleA}<br /><span>{t.home.titleB}</span></h1>
          <p className="hero-description">{t.home.description}</p>
          <div className="hero-actions"><Link className="button button-primary" href="/report">{t.home.primary} <span aria-hidden="true">↗</span></Link><Link className="button button-secondary" href="/reports"><span className="play-icon" aria-hidden="true">▷</span>{t.home.secondary}</Link></div>
          <div className="hero-proof"><div className="avatar-stack" aria-hidden="true"><span>J</span><span>M</span><span>A</span><span>+</span></div><p><strong>{t.home.proofTitle}</strong><br />{t.home.proofText}</p></div>
        </div>
        <CityVisual t={t} locale={locale} data={data} />
      </section>
      <RecentReports t={t} locale={locale} data={data} />
      <Categories t={t} locale={locale} data={data} />
      <Impact t={t} locale={locale} data={data} />
      <section className="city-reach" id="cities" aria-labelledby="city-reach-title">
        <div className="city-reach-copy"><span className="eyebrow">{t.home.reachEyebrow}</span><h2 id="city-reach-title">{t.home.reachTitle}</h2><p>{t.home.reachText}</p></div>
        <ul className="city-list" aria-label={t.home.reachListAria}>
          {cities.map((city) => (
            <li key={city.query}><Link href={`/reports?q=${encodeURIComponent(city.query)}`} aria-label={fill(t.home.cityLinkAria, { city: city[locale] })}>{city[locale]}</Link></li>
          ))}
        </ul>
      </section>
      <section className="how-strip" id="how-it-works">
        <div className="how-intro"><span className="eyebrow">{t.home.howEyebrow}</span><h2>{t.home.howTitleA}<br />{t.home.howTitleB}</h2></div>
        <div className="how-step"><span className="step-number">01</span><div><h3>{t.home.stepSpotTitle}</h3><p>{t.home.stepSpotText}</p></div></div>
        <div className="how-step"><span className="step-number">02</span><div><h3>{t.home.stepShareTitle}</h3><p>{t.home.stepShareText}</p></div></div>
        <div className="how-step"><span className="step-number">03</span><div><h3>{t.home.stepChangeTitle}</h3><p>{t.home.stepChangeText}</p></div></div>
      </section>
      <Faq t={t} />
      <FinalCta t={t} />
      <SiteFooter t={t} />
    </main>
  );
}
