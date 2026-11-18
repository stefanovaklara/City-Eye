import Link from "next/link";
import { LanguageMenu, MobileMenu, type MenuLink } from "@/app/components/header-menus";
import LanguageSwitcher from "@/app/components/language-switcher";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { getCurrentUser } from "@/lib/supabase-server";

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

type NavKey = "neighborhoods" | "reports" | "about" | "report" | "stats" | "my-reports" | "map" | "privacy" | "login" | "profile";

export async function SiteHeader({ t, locale, home = false, current }: { t: Dictionary; locale: Locale; home?: boolean; current?: NavKey }) {
  const user = await getCurrentUser();
  const userName = user ? user.displayName || user.email.split("@")[0] : null;
  const howHref = home ? "#how-it-works" : "/#how-it-works";
  const mobileLinks: MenuLink[] = [
    { href: "/reports", label: t.common.navReports, current: current === "reports" },
    { href: "/map", label: t.common.navMap, current: current === "map" },
    { href: "/neighborhoods", label: t.common.navCommunity, current: current === "neighborhoods" },
    { href: "/my-reports", label: t.common.navMyReports, current: current === "my-reports" },
    { href: "/stats", label: t.common.navStats, current: current === "stats" },
    { href: howHref, label: t.common.navHowItWorks },
    { href: "/about", label: t.common.navAbout, current: current === "about" },
    user
      ? { href: "/profile", label: t.common.navProfile, current: current === "profile" }
      : { href: "/login", label: t.common.navLogin, current: current === "login" },
  ];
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
