import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignInForm } from "@/app/auth/auth-forms";
import styles from "@/app/auth/auth.module.css";
import { SiteFooter, SiteHeader } from "@/app/components/site-chrome";
import { getI18n } from "@/lib/i18n";
import { getCurrentUser } from "@/lib/supabase-server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.auth.loginTitle, robots: { index: false } };
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const [{ locale, t }, params, user] = await Promise.all([getI18n(), searchParams, getCurrentUser()]);
  const nextParam = typeof params.next === "string" ? params.next : "/profile";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/profile";
  if (user) redirect(next);

  return (
    <main className={styles.page}>
      <SiteHeader t={t} locale={locale} current="login" />
      <section className={styles.wrap}>
        <div className={styles.card}>
          <h1>{t.auth.loginTitle}</h1>
          <p className={styles.intro}>{t.auth.loginIntro}</p>
          <SignInForm t={t.auth} next={next} linkError={params.error === "link"} />
          <div className={styles.links}>
            <Link href="/forgot-password">{t.auth.forgot}</Link>
            <span>{t.auth.noAccount} <Link href="/signup">{t.auth.signUp}</Link></span>
          </div>
        </div>
      </section>
      <SiteFooter t={t} />
    </main>
  );
}
