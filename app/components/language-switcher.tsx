import { setLocale } from "@/app/actions/locale";
import { dictionaries, locales, type Locale } from "@/lib/dictionaries";

const labels: Record<Locale, string> = { mk: "МК", en: "EN" };

export default function LanguageSwitcher({ locale, className = "" }: { locale: Locale; className?: string }) {
  return (
    <form action={setLocale} className={`lang-switch ${className}`.trim()} aria-label={dictionaries[locale].common.language}>
      {locales.map((option) => (
        <button
          key={option}
          type="submit"
          name="locale"
          value={option}
          lang={option}
          aria-pressed={option === locale}
          aria-label={dictionaries[option].common.switchTo}
          title={dictionaries[option].common.switchTo}
        >
          {labels[option]}
        </button>
      ))}
    </form>
  );
}
