import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { NewPasswordForm } from "@/app/auth/auth-forms";
import styles from "@/app/auth/auth.module.css";
import { SiteFooter, SiteHeader } from "@/app/components/site-chrome";
import { getI18n } from "@/lib/i18n";
import { getCurrentUser } from "@/lib/supabase-server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.auth.passwordTitle, robots: { index: false } };
}

export default async function NewPasswordPage() {
  const [{ locale, t }, user] = await Promise.all([getI18n(), getCurrentUser()]);
  if (!user) redirect("/login?next=/profile/password");
  return (
    <main className={styles.page}>
      <SiteHeader t={t} locale={locale} current="profile" />
      <section className={styles.wrap}>
        <div className={styles.card}>
          <h1>{t.auth.passwordTitle}</h1>
          <NewPasswordForm t={t.auth} />
          <div className={styles.links}><Link href="/profile">← {t.auth.profileTitle}</Link></div>
        </div>
      </section>
      <SiteFooter t={t} />
    </main>
  );
}
