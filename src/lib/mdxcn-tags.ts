/** Frame primitives among the mdxcn files, not tags a post writes. */
const primitives: Record<string, true> = { "graph-frame": true, "graph-arrow": true };

/** mdxcn file name (without `.tsx`) → the tag it exports: graph-meter → GraphMeter; primitives → undefined. */
export function mdxcnTag(file: string): string | undefined {
  if (primitives[file]) return undefined;
  return file.replace(/(?:^|-)([a-z])/g, (_, c: string) => c.toUpperCase());
}

/** Headings inside an mdxcn tag are renamed `mdxcn-h2` … while Markdown is compiled (see `mdxcnHeadings`). */
export const mdxcnHeadingPrefix = "mdxcn-";
