import Link from "next/link";
import { LanguageMenu, MobileMenu, type MenuLink } from "@/app/components/header-menus";
import LanguageSwitcher from "@/app/components/language-switcher";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { createSupabaseServerClient, getCurrentUser } from "@/lib/supabase-server";

export function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 32 32" fill="none">
        <path d="M3.5 16s4.6-8 12.5-8 12.5 8 12.5 8-4.6 8-12.5 8S3.5 16 3.5 16Z" stroke="currentColor" strokeWidth="2.4" />
        <circle cx="16" cy="16" r="4.1" fill="currentColor" />
        <path d="M16 11.9v8.2M11.9 16h8.2" stroke="white" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    </span>
  );
}

type NavKey = "notifications" | "neighborhoods" | "reports" | "about" | "report" | "stats" | "my-reports" | "map" | "privacy" | "login" | "profile";

export async function SiteHeader({ t, locale, home = false, current }: { t: Dictionary; locale: Locale; home?: boolean; current?: NavKey }) {
  const user = await getCurrentUser();
  const userName = user ? user.displayName || user.email.split("@")[0] : null;
  let unread = 0;
  if (user) {
    try {
      const supabase = await createSupabaseServerClient();
      const { count } = await supabase.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null);
      unread = count ?? 0;
    } catch {
      unread = 0;
    }
  }
  const bellLabel = unread > 0 ? `${t.notifications.title} (${unread})` : t.notifications.title;
  const howHref = home ? "#how-it-works" : "/#how-it-works";
  const mobileLinks = [
    { href: "/reports", label: t.common.navReports, current: current === "reports" },
    { href: "/map", label: t.common.navMap, current: current === "map" },
    { href: "/neighborhoods", label: t.common.navCommunity, current: current === "neighborhoods" },
    { href: "/my-reports", label: t.common.navMyReports, current: current === "my-reports" },
    { href: "/stats", label: t.common.navStats, current: current === "stats" },
    { href: howHref, label: t.common.navHowItWorks },
    { href: "/about", label: t.common.navAbout, current: current === "about" },
    user
      ? { href: "/notifications", label: `${t.common.navNotifications}${unread > 0 ? ` (${unread})` : ""}`, current: current === "notifications" }
      : null,
    user
      ? { href: "/profile", label: t.common.navProfile, current: current === "profile" }
      : { href: "/login", label: t.common.navLogin, current: current === "login" },
  ].filter((link): link is MenuLink => link !== null);
  return (
    <header className="site-header" id="top">
      <div className="header-inner">
        <Link className="brand" href="/" aria-label={t.common.homeAria}>
          <BrandMark />
          <span>city<span className="brand-accent">eye</span></span>
        </Link>
        <nav className="main-nav" aria-label={t.common.mainNav}>
          <Link href="/reports" aria-current={current === "reports" ? "page" : undefined}>{t.common.navReports}</Link>
          <Link href="/map" aria-current={current === "map" ? "page" : undefined}>{t.common.navMap}</Link>
          <Link href="/neighborhoods" aria-current={current === "neighborhoods" ? "page" : undefined}>{t.common.navCommunity}</Link>
          <Link href="/stats" aria-current={current === "stats" ? "page" : undefined}>{t.common.navStats}</Link>
          <Link href="/about" aria-current={current === "about" ? "page" : undefined}>{t.common.navAbout}</Link>
        </nav>
        <div className="header-actions">
          {user && (
            <Link className="bell-link" href="/notifications" aria-label={bellLabel} title={bellLabel} aria-current={current === "notifications" ? "page" : undefined}>
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Zm4 4h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
              {unread > 0 && <span className="bell-count">{unread > 9 ? "9+" : unread}</span>}
            </Link>
          )}
          {user ? (
            <Link className="profile-chip" href="/profile" aria-label={t.common.navProfile} title={userName ?? undefined} aria-current={current === "profile" ? "page" : undefined}>
              <span aria-hidden="true">{(userName ?? "?").charAt(0).toLocaleUpperCase(locale)}</span>
            </Link>
          ) : (
            <Link className="login-link" href="/login" aria-current={current === "login" ? "page" : undefined}>{t.common.navLogin}</Link>
          )}
          <LanguageMenu label={t.common.language} current={locale === "mk" ? "МК" : "EN"}>
            <LanguageSwitcher locale={locale} />
          </LanguageMenu>
          {current !== "report" && (
            <Link className="header-cta" href="/report">
              <span aria-hidden="true">+</span>
              <span className="cta-long">{t.common.reportCta}</span>
              <span className="cta-short">{t.common.reportCtaShort}</span>
            </Link>
          )}
          <MobileMenu links={mobileLinks} openLabel={t.common.menuOpen} closeLabel={t.common.menuClose}>
            <LanguageSwitcher locale={locale} />
          </MobileMenu>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter({ t }: { t: Dictionary }) {
  return (
    <footer className="site-footer">
      <span>© {new Date().getFullYear()} CityEye</span>
      <nav className="footer-links" aria-label="Footer">
        <Link href="/reports">{t.common.navReports}</Link>
        <Link href="/report">{t.common.reportCta}</Link>
        <Link href="/map">{t.common.navMap}</Link>
        <Link href="/neighborhoods">{t.common.navCommunity}</Link>
        <Link href="/my-reports">{t.common.navMyReports}</Link>
        <Link href="/stats">{t.common.navStats}</Link>
        <Link href="/about">{t.common.navAbout}</Link>
        <Link href="/privacy">{t.common.navPrivacy}</Link>
      </nav>
      <span className="footer-made">{t.common.footerMade} <b>♥</b></span>
    </footer>
  );
}
