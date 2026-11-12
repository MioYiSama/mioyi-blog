export const locales: ["en", "zh"] = ["en", "zh"];
export type Locale = (typeof locales)[number];
export const defaultLocale = "en" satisfies Locale;

export const i18n = {
  en: {
    title: "MioYi's Blog",
  },
  zh: {
    title: "澪依的博客",
  },
} satisfies Record<Locale, Record<string, string>>;

export function getLocale(locale: string | undefined): Locale {
  if (locale === undefined) {
    return defaultLocale;
  }

  if (locale === locales[0] || locale === locales[1]) {
    return locale;
  }

  throw new Error(`Unexpected locale: ${locale}`);
}
