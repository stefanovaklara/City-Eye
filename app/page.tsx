import Link from "next/link";
import MacedoniaMap from "@/app/components/macedonia-map";
import { SiteFooter, SiteHeader } from "@/app/components/site-chrome";
import { plural, type Dictionary, type Locale } from "@/lib/dictionaries";
import { getI18n } from "@/lib/i18n";
import { type Report, type StatusKey } from "@/lib/reports";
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

function CityVisual({ t, locale, data }: { t: Dictionary; locale: Locale; data: HomeData }) {
  const active = data.ok ? data.counts.open + data.counts.in_progress : 0;

  return (
    <section className="visual-wrap" aria-label={t.home.visualAria}>
      <div className="map-card">
        <div className="map-topline"><span className="live-dot" /><span>{t.home.mapTopline}</span>{data.ok && <span className="map-live-count">{plural(locale, active, t.home.activeReports)}</span>}</div>
        <MacedoniaMap locale={locale} t={{ home: t.home, categories: t.categories }} />
        <div className="map-foot"><span>{t.home.pickerCredit}</span></div>
      </div>
    </section>
  );
}

function PulseStrip({ t, locale, data }: { t: Dictionary; locale: Locale; data: HomeData }) {
  const number = new Intl.NumberFormat(locale);
  const count = (value: number) => (data.ok ? number.format(value) : "—");
  const pulse = [
    { key: "open", icon: "!", tone: "coral", title: t.home.pulseOpenTitle, sub: t.home.pulseOpenSub, value: data.ok ? data.counts.open : 0 },
    { key: "in_progress", icon: "↻", tone: "gold", title: t.home.pulseProgressTitle, sub: t.home.pulseProgressSub, value: data.ok ? data.counts.in_progress : 0 },
    { key: "resolved", icon: "✓", tone: "green", title: t.home.pulseResolvedTitle, sub: t.home.pulseResolvedSub, value: data.ok ? data.counts.resolved : 0 },
  ] as const;

  return (
    <section className="pulse-strip" aria-label={t.home.pulseTitle}>
      <div className="pulse-strip-head">
        <span className="eyebrow">{t.home.pulseEyebrow}</span>
        <h2>{t.home.pulseTitle}</h2>
        <Link className="all-reports" href="/reports">{t.home.pulseAll} <span aria-hidden="true">→</span></Link>
      </div>
      {pulse.map((row) => (
        <Link className="pulse-strip-item" href={`/reports?status=${row.key}`} key={row.key}>
          <span className={`report-icon ${row.tone}`} aria-hidden="true">{row.icon}</span>
          <span className="report-copy"><strong>{row.title}</strong><span>{row.sub}</span></span>
          <span className={`pulse-count status-${row.tone}`}>{count(row.value)}</span>
        </Link>
      ))}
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

export default async function Home() {
  const [{ locale, t }, data] = await Promise.all([getI18n(), getHomeData()]);

  return (
    <main>
      <SiteHeader t={t} locale={locale} home />
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow hero-kicker">{t.home.kicker}</div>
          <h1>{t.home.titleA}<br /><span>{t.home.titleB}</span></h1>
          <p className="hero-description">{t.home.description}</p>
          <div className="hero-actions"><Link className="button button-primary" href="/report">{t.home.primary} <span aria-hidden="true">↗</span></Link><Link className="button button-secondary" href="/reports">{t.home.secondary}</Link></div>
        </div>
        <CityVisual t={t} locale={locale} data={data} />
      </section>
      <PulseStrip t={t} locale={locale} data={data} />
      <Impact t={t} locale={locale} data={data} />
      <Faq t={t} />
      <FinalCta t={t} />
      <SiteFooter t={t} />
    </main>
  );
}
