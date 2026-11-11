import { glob } from "astro/loaders";
import * as z from "astro/zod";
import { defineCollection } from "astro:content";

export const collections = {
  blogs: defineCollection({
    loader: glob({ pattern: "**/*.md", base: "blogs" }),
    schema: z.object({
      tags: z.array(z.string()).default([]),
    }),
  }),
};
