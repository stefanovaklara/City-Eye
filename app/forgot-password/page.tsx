import type { Metadata } from "next";
import Link from "next/link";
import { ForgotPasswordForm } from "@/app/auth/auth-forms";
import styles from "@/app/auth/auth.module.css";
import { SiteFooter, SiteHeader } from "@/app/components/site-chrome";
import { getI18n } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.auth.forgotTitle, robots: { index: false } };
}

export default async function ForgotPasswordPage() {
  const { locale, t } = await getI18n();
  return (
    <main className={styles.page}>
      <SiteHeader t={t} locale={locale} current="login" />
      <section className={styles.wrap}>
        <div className={styles.card}>
          <h1>{t.auth.forgotTitle}</h1>
          <p className={styles.intro}>{t.auth.forgotIntro}</p>
          <ForgotPasswordForm t={t.auth} />
          <div className={styles.links}><Link href="/login">← {t.auth.signIn}</Link></div>
        </div>
      </section>
      <SiteFooter t={t} />
    </main>
  );
}
