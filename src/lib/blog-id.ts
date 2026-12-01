import { defaultLocale, isLocale, type Locale } from "../i18n/config";

/** Glob entry (relative to blogs/) → collection id "<locale>/<dirs>/<name>".
 *  "a.md" → "en/a", "os/rust.zh.md" → "zh/os/rust", "x.en.mdx" → "en/x". */
export function blogIdFromEntry(entry: string): string {
  const dirs = entry.split("/");
  const base = dirs.pop()!.replace(/\.mdx?$/, "");

  const dot = base.lastIndexOf(".");
  const suffix = dot >= 0 ? base.slice(dot + 1) : "";

  const [locale, name] = isLocale(suffix) ? [suffix, base.slice(0, dot)] : [defaultLocale, base];
  return [locale, ...dirs, name].join("/");
}

export function parseBlogId(id: string): { locale: Locale; slug: string } {
  const [locale, ...rest] = id.split("/");
  if (locale === undefined || !isLocale(locale) || rest.length === 0) {
    throw new Error(`Invalid blog id: ${id}`);
  }
  return { locale, slug: rest.join("/") };
}
