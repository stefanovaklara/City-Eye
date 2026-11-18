import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignUpForm } from "@/app/auth/auth-forms";
import styles from "@/app/auth/auth.module.css";
import { SiteFooter, SiteHeader } from "@/app/components/site-chrome";
import { getI18n } from "@/lib/i18n";
import { getCurrentUser } from "@/lib/supabase-server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.auth.signupTitle };
}

export default async function SignUpPage() {
  const [{ locale, t }, user] = await Promise.all([getI18n(), getCurrentUser()]);
  if (user) redirect("/profile");

  return (
    <main className={styles.page}>
      <SiteHeader t={t} locale={locale} current="login" />
      <section className={styles.wrap}>
        <div className={styles.card}>
          <h1>{t.auth.signupTitle}</h1>
          <p className={styles.intro}>{t.auth.signupIntro}</p>
          <SignUpForm t={t.auth} />
          <div className={styles.links}>
            <span>{t.auth.haveAccount} <Link href="/login">{t.auth.signIn}</Link></span>
            <Link href="/privacy">{t.common.navPrivacy}</Link>
          </div>
        </div>
      </section>
      <SiteFooter t={t} />
    </main>
  );
}
