import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  output: "static",
  i18n: {
    locales: ["en", "zh"],
    defaultLocale: "en",
  },
  vite: {
    plugins: [tailwindcss()],
    resolve: { tsconfigPaths: true },
  },
});
