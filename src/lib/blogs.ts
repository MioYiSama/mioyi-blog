import type { MarkdownHeading } from "astro";
import { getCollection, render, type CollectionEntry } from "astro:content";
import { locales, localeMeta, localizePath, type Alternates, type Locale } from "@/i18n";
import { parseBlogId } from "./blog-id";

export interface Blog {
  entry: CollectionEntry<"blogs">;
  locale: Locale;
  slug: string;
  title: string;
  tags: string[];
  url: string;
}

export interface TagSummary {
  tag: string;
  slug: string;
  count: number;
  url: string;
}

async function toBlog(entry: CollectionEntry<"blogs">): Promise<Blog> {
  const { locale, slug } = parseBlogId(entry.id);
  // The generated `astro:content` types leave `headings` as unknown; Astro's data store fills it with MarkdownHeading[].
  // Only .md entries are pre-rendered into the store; .mdx ones must be rendered to get their headings.
  const headings =
    (entry.rendered?.metadata?.["headings"] as MarkdownHeading[] | undefined) ??
    (await render(entry)).headings;
  const title = headings.find((h) => h.depth === 1)?.text ?? slug.split("/").at(-1) ?? slug;
  return {
    entry,
    locale,
    slug,
    title,
    tags: [...new Set(entry.data.tags)],
    url: localizePath(locale, `blog/${slug}`),
  };
}

function collator(locale: Locale): Intl.Collator {
  return new Intl.Collator(localeMeta[locale].htmlLang);
}

export async function getBlogs(locale: Locale): Promise<Blog[]> {
  const { compare } = collator(locale);
  return (await Promise.all((await getCollection("blogs")).map(toBlog)))
    .filter((blog) => blog.locale === locale)
    .sort((a, b) => compare(a.title, b.title));
}

/** URL-safe path segment for a tag: `#?/%\` and whitespace can't live in a path segment. */
export function tagSlug(tag: string): string {
  return tag
    .trim()
    .replaceAll("#", "sharp")
    .replace(/[\s/?%\\]+/g, "-");
}

export function tagUrl(locale: Locale, tag: string): string {
  return localizePath(locale, `tag/${tagSlug(tag)}`);
}

/** Tag statistics over a single locale's posts only. */
export async function getTags(locale: Locale): Promise<TagSummary[]> {
  const counts = new Map<string, number>();
  for (const blog of await getBlogs(locale)) {
    for (const tag of blog.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }

  // Compared case-insensitively: on case-insensitive file systems (macOS, Windows) "Tag" and "tag" pages collide.
  const bySlug = new Map<string, string>();
  for (const tag of counts.keys()) {
    const slug = tagSlug(tag);
    const other = bySlug.get(slug.toLowerCase());
    if (other !== undefined) {
      throw new Error(`Tags "${other}" and "${tag}" (${locale}) map to the same URL "${slug}"`);
    }
    bySlug.set(slug.toLowerCase(), tag);
  }

  const { compare } = collator(locale);
  return [...counts]
    .map(([tag, count]) => ({ tag, slug: tagSlug(tag), count, url: tagUrl(locale, tag) }))
    .sort((a, b) => b.count - a.count || compare(a.tag, b.tag));
}

export async function getBlogsByTag(locale: Locale, slug: string): Promise<Blog[]> {
  return (await getBlogs(locale)).filter((blog) => blog.tags.some((t) => tagSlug(t) === slug));
}

export async function getBlogAlternates(blog: Blog): Promise<Alternates> {
  const entries = await Promise.all(
    locales.map(async (l) => {
      const match = (await getBlogs(l)).find((b) => b.slug === blog.slug);
      return match === undefined ? [] : [[l, match.url] as const];
    }),
  );
  return Object.fromEntries(entries.flat());
}

export async function getTagAlternates(slug: string): Promise<Alternates> {
  const entries = await Promise.all(
    locales.map(async (l) => {
      const match = (await getTags(l)).find((t) => t.slug === slug);
      return match === undefined ? [] : [[l, match.url] as const];
    }),
  );
  return Object.fromEntries(entries.flat());
}
