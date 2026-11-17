import { cookies, headers } from "next/headers";
import { cache } from "react";
import { defaultLocale, dictionaries, isLocale, localeCookie, type Locale } from "./dictionaries";

/** Resolves the visitor's language: saved choice first, then the browser's preferred language. */
export const getLocale = cache(async (): Promise<Locale> => {
  const saved = (await cookies()).get(localeCookie)?.value;
  if (isLocale(saved)) return saved;

  const accepted = (await headers()).get("accept-language") ?? "";
  const preferred = accepted
    .split(",")
    .map((part) => part.split(";")[0]?.trim().toLowerCase().slice(0, 2))
    .find((code) => isLocale(code));

  return isLocale(preferred) ? preferred : defaultLocale;
});

export async function getI18n() {
  const locale = await getLocale();
  return { locale, t: dictionaries[locale] };
}
