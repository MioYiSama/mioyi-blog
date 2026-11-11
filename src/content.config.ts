import { glob } from "astro/loaders";
import { defineCollection } from "astro:content";

const blogs = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "blogs" }),
});

export const collections = { blogs };
