import { readdirSync } from "node:fs";
import { defineConfig, fontProviders } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import mdx from "@astrojs/mdx";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import { satteri, type SatteriProcessorOptions } from "@astrojs/markdown-satteri";
import { satteriKatex } from "satteri-katex";
import { locales, defaultLocale, localeMeta } from "./src/i18n/config";
import { alerts, externalLinks, headingAnchors, mdxcnHeadings } from "./src/lib/markdown-plugins";
import { mdxcnTag } from "./src/lib/mdxcn-tags";
import { pagefind } from "./src/lib/pagefind";
import { codeBlockTransformer } from "./src/lib/shiki-code-block";
import { customLanguages, preloadLanguages } from "./src/lib/shiki-languages";

const site = "https://www.mioyi.net";

/** Tags of the mdxcn components installed by the shadcn CLI (see src/components/Mdxcn.astro). */
const mdxcnTags = new Set(
  readdirSync(new URL("./src/components/mdxcn", import.meta.url)).flatMap((file) => {
    const tag = file.endsWith(".tsx") ? mdxcnTag(file.slice(0, -".tsx".length)) : undefined;
    return tag === undefined ? [] : [tag];
  }),
);

const satteriOptions = {
  features: {
    gfm: true,
    math: true,
    frontmatter: true,
  },
  mdastPlugins: [satteriKatex()],
  hastPlugins: [alerts, headingAnchors, externalLinks(site)],
} satisfies SatteriProcessorOptions;

export default defineConfig({
  integrations: [
    mdx({
      processor: satteri({
        ...satteriOptions,
        // MDX compiles to JSX, which has no raw-HTML node: reparse KaTeX's HTML output into elements.
        features: { ...satteriOptions.features, rawHtml: true },
        hastPlugins: [mdxcnHeadings(mdxcnTags), ...satteriOptions.hastPlugins],
      }),
    }),
    // mdxcn figures in .mdx posts.
    react(),
    sitemap({
      i18n: {
        defaultLocale,
        locales: Object.fromEntries(locales.map((l) => [l, localeMeta[l].htmlLang])),
      },
    }),
    pagefind(),
  ],
  site,
  output: "static",
  fonts: [
    {
      provider: fontProviders.google(),
      name: "Great Vibes",
      cssVariable: "--font-script",
      weights: [400],
      styles: ["normal"],
      subsets: ["latin"],
      fallbacks: ["cursive"],
    },
  ],
  i18n: {
    locales: [...locales],
    defaultLocale,
  },
  markdown: {
    processor: satteri(satteriOptions),
    shikiConfig: {
      themes: {
        light: "github-light",
        dark: "github-dark",
      },
      langs: preloadLanguages,
      transformers: [codeBlockTransformer(customLanguages)],
    },
  },
  vite: {
    plugins: [tailwindcss()],
    resolve: { tsconfigPaths: true },
  },
});
