import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
// import compressor from "astro-compressor";

export default defineConfig({
  // integrations: [compressor({ gzip: true, brotli: false, zstd: true })],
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
