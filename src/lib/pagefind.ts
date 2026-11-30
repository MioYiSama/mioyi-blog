import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";
import { close, createIndex } from "pagefind";

/**
 * Builds the Pagefind search index into `dist/pagefind/` after `astro build`.
 * Only elements marked `data-pagefind-body` (blog posts) are indexed; one index per `<html lang>`.
 */
export function pagefind(): AstroIntegration {
  return {
    name: "mioyi:pagefind",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        try {
          const { index, errors } = await createIndex();
          if (index === undefined) throw new Error(errors.join("\n"));
          const added = await index.addDirectory({ path: fileURLToPath(dir) });
          if (added.errors.length > 0) throw new Error(added.errors.join("\n"));
          const written = await index.writeFiles({
            outputPath: fileURLToPath(new URL("pagefind/", dir)),
          });
          if (written.errors.length > 0) throw new Error(written.errors.join("\n"));
          logger.info(`Indexed ${added.page_count} pages`);
        } finally {
          await close();
        }
      },
    },
  };
}
