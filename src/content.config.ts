import { glob } from "astro/loaders";
import * as z from "astro/zod";
import { defineCollection } from "astro:content";
import { blogIdFromEntry } from "./lib/blog-id";

export const collections = {
  blogs: defineCollection({
    loader: glob({
      base: "blogs",
      pattern: "**/*.{md,mdx}",
      generateId({ entry }) {
        return blogIdFromEntry(entry);
      },
    }),
    schema: z.looseObject({
      tags: z.array(z.string()).default([]),
    }),
  }),
};
