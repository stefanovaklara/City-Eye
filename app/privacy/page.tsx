import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/app/components/site-chrome";
import { getI18n } from "@/lib/i18n";
import { contactEmail } from "@/lib/site";
import styles from "./privacy.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.privacy.metaTitle, description: t.privacy.metaDescription };
}

export default async function PrivacyPage() {
  const { locale, t } = await getI18n();
  const p = t.privacy;

  return (
    <main className={styles.page}>
      <SiteHeader t={t} locale={locale} current="privacy" />
      <article className={styles.content}>
        <header className={styles.intro}>
          <span className={styles.eyebrow}>{p.eyebrow}</span>
          <h1>{p.title}</h1>
          <p>{p.intro}</p>
          <small>{p.updated}</small>
        </header>

        <section>
          <h2>{p.collectTitle}</h2>
          <ul>
            <li>{p.collectReport}</li>
            <li>{p.collectPhoto}</li>
            <li>{p.collectPlace}</li>
            <li>{p.collectNothing}</li>
          </ul>
        </section>

        <section className={styles.highlight}>
          <h2>{p.publicTitle}</h2>
          <p>{p.publicText}</p>
          <p>{p.publicCommunity}</p>
        </section>

        <section>
          <h2>{p.deviceTitle}</h2>
          <ul>
            <li>{p.deviceLanguage}</li>
            <li>{p.deviceMyReports}</li>
            <li>{p.deviceSupport}</li>
            <li>{p.deviceOffline}</li>
            <li>{p.deviceNoTracking}</li>
          </ul>
        </section>

        <section>
          <h2>{p.accountTitle}</h2>
          <ul>
            <li>{p.accountEmail}</li>
            <li>{p.accountName}</li>
            <li>{p.accountReports}</li>
          </ul>
        </section>

        <section>
          <h2>{p.followTitle}</h2>
          <ul>
            <li>{p.followWhat}</li>
            <li>{p.followNotes}</li>
            <li>{p.followKeep}</li>
            <li>{p.followStop}</li>
          </ul>
        </section>

        <section>
          <h2>{p.storageTitle}</h2>
          <p>{p.storageText}</p>
        </section>

        <section>
          <h2>{p.moderationTitle}</h2>
          <p>{p.moderationText}</p>
        </section>

        <section>
          <h2>{p.rightsTitle}</h2>
          <p>{p.rightsText}</p>
          <p>{p.rightsAccount}</p>
          <p className={styles.contact}>
            <strong>{p.contactLabel}</strong>{" "}
            {contactEmail ? <a href={`mailto:${contactEmail}`}>{contactEmail}</a> : <span>{p.contactPending}</span>}
          </p>
        </section>
      </article>
      <SiteFooter t={t} />
    </main>
  );
}
