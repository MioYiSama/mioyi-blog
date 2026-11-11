import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import sitemap from "@astrojs/sitemap";
import { satteri } from "@astrojs/markdown-satteri";
import { satteriKatex } from "satteri-katex";

export default defineConfig({
  integrations: [sitemap()],
  site: "https://www.mioyi.net",
  output: "static",
  i18n: {
    locales: ["en", "zh"],
    defaultLocale: "en",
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
