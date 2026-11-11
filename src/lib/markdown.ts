import rehypeShiki from "@shikijs/rehype";
import rehypeSanitize from "rehype-sanitize";
import rehypeStringify from "rehype-stringify";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import YAML from "yaml";
import type { Root } from "mdast";

const processor = unified()
  .use(remarkParse)
  .use(remarkFrontmatter)
  .use(() => {
    return (tree: Root, file) => {
      const node = tree.children.find((n) => n.type === "yaml");
      if (node) {
        file.data.frontmatter = YAML.parse(node.value);
      }
    };
  })
  .use(remarkGfm)
  .use(remarkRehype)
  .use(rehypeSanitize)
  .use(rehypeShiki, {
    themes: {
      light: "github-light",
      dark: "github-dark",
    },
  })
  .use(rehypeStringify);

export async function parseMarkdown(content: string) {
  const file = await processor.process(content);

  return {
    metadata: file.data.frontmatter ?? {},
    content: String(file),
  };
}
