import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BrandMark } from "@/app/components/site-chrome";
import { getI18n } from "@/lib/i18n";
import { getAdmin } from "@/lib/supabase-server";
import styles from "../admin.module.css";
import LoginForm from "./login-form";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.admin.loginTitle, robots: { index: false, follow: false } };
}

export default async function AdminLoginPage() {
  const [{ t }, { isAdmin }] = await Promise.all([getI18n(), getAdmin()]);
  if (isAdmin) redirect("/admin");

  return (
    <main className={styles.loginPage}>
      <div className={styles.loginCard}>
        <span className={`brand ${styles.loginBrand}`}><BrandMark /><span>city<span className="brand-accent">eye</span></span></span>
        <h1>{t.admin.loginTitle}</h1>
        <p>{t.admin.loginIntro}</p>
        <LoginForm t={t.admin} />
      </div>
    </main>
  );
}
