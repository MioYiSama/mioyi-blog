export const locales: ["en", "zh"] = ["en", "zh"];
export type Locale = (typeof locales)[number];
export const defaultLocale = locales[0];
export const nonDefaultLocales = locales.slice(1);

export const i18n = {
  en: {
    title: "MioYi's Blog",
    description: "TODO",
  },
  zh: {
    title: "澪依的博客",
    description: "TODO",
  },
} satisfies Record<Locale, Record<string, string>>;

export function getLocale(locale: string | undefined): Locale {
  if (locale === undefined) {
    return defaultLocale;
  }

  // @ts-expect-error
  if (locales.includes(locale)) {
    return locale as Locale;
  }

  throw new Error(`Unexpected locale: ${locale}`);
}

export function parseBlog(filePath: string) {
  // a/b/c.zh.md
  const parts = filePath.split("/");
  const base = parts.pop()!.replace(/\.md$/, "");

  const dot = base.lastIndexOf(".");
  const suffix = dot >= 0 ? base.slice(dot + 1) : ""; // locale

  let name = base;
  let locale: Locale = defaultLocale;
  if (locales.includes(suffix)) {
    locale = suffix as Locale;
    name = base.slice(0, dot);
  }

  const segments = locale === defaultLocale ? [...parts, name] : [locale, ...parts, name];
  return { name, locale, slug: segments.join("/") };
}
