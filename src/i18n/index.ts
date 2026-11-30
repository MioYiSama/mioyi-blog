import { getRelativeLocaleUrl } from "astro:i18n";
import { locales, nonDefaultLocales, type Locale } from "./config";
import { messages, type Messages } from "./messages";

export * from "./config";
export type { Messages };

export function getI18n(locale: Locale): Messages {
  return messages[locale];
}

/** "" → locale home; "blog/a" → "/blog/a/" or "/zh/blog/a/" (respects i18n routing + trailingSlash config). */
export function localizePath(locale: Locale, path = ""): string {
  return getRelativeLocaleUrl(locale, path);
}

/** Locale → URL of the equivalent page; only locales where that page exists. */
export type Alternates = Partial<Record<Locale, string>>;

export function alternatesFor(path: string): Alternates {
  return Object.fromEntries(locales.map((l) => [l, localizePath(l, path)]));
}

export function localeStaticPaths() {
  return nonDefaultLocales.map((locale) => ({ params: { locale }, props: { locale } }));
}
