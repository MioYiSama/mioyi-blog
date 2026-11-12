import { glob } from "astro/loaders";
import * as z from "astro/zod";
import { defineCollection } from "astro:content";
import { parseBlog } from "./i18n";

export const collections = {
  blogs: defineCollection({
    loader: glob({
      base: "blogs",
      pattern: "**/*.md",
      generateId({ entry }) {
        return parseBlog(entry).slug;
      },
    }),
    schema: z.looseObject({
      tags: z.array(z.string()).default([]),
    }),
  }),
};
