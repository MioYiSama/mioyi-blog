import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import sitemap from "@astrojs/sitemap";
import { satteri } from "@astrojs/markdown-satteri";
import { satteriKatex } from "satteri-katex";
import { locales, defaultLocale } from "./src/i18n";

export default defineConfig({
  integrations: [sitemap()],
  site: "https://www.mioyi.net",
  output: "static",
  i18n: {
    locales,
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
    }),
    shikiConfig: {
      themes: {
        light: "github-light",
        dark: "github-dark",
      },
    },
  },
  vite: {
    plugins: [tailwindcss()],
    resolve: { tsconfigPaths: true },
  },
});
