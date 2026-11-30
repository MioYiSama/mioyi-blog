export const locales = ["en", "zh"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";
export const nonDefaultLocales: Locale[] = locales.filter((l) => l !== defaultLocale);

export const localeMeta = {
  en: { label: "English", htmlLang: "en" },
  zh: { label: "简体中文", htmlLang: "zh-CN" },
} as const satisfies Record<Locale, { label: string; htmlLang: string }>;

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}
