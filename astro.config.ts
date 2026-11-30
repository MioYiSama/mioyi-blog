import { defineConfig, fontProviders } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import sitemap from "@astrojs/sitemap";
import { satteri } from "@astrojs/markdown-satteri";
import { satteriKatex } from "satteri-katex";
import { locales, defaultLocale, localeMeta } from "./src/i18n/config";
import { alerts, externalLinks, headingAnchors } from "./src/lib/markdown-plugins";
import { pagefind } from "./src/lib/pagefind";
import { codeBlockTransformer } from "./src/lib/shiki-code-block";
import { customLanguages, preloadLanguages } from "./src/lib/shiki-languages";

const site = "https://www.mioyi.net";

export default defineConfig({
  integrations: [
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
    processor: satteri({
      features: {
        gfm: true,
        math: true,
        frontmatter: true,
      },
      mdastPlugins: [satteriKatex()],
      hastPlugins: [alerts, headingAnchors, externalLinks(site)],
    }),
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
