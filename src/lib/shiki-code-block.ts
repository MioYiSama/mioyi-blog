import { icons } from "@iconify-json/material-icon-theme";
import { getIconData, iconToHTML, iconToSVG, replaceIDs, svgToData } from "@iconify/utils";
import { bundledLanguagesInfo } from "shiki/langs";
import type { LanguageRegistration, ShikiTransformer } from "shiki/types";

type Root = Parameters<NonNullable<ShikiTransformer["root"]>>[0];
type Element = Extract<Root["children"][number], { type: "element" }>;

interface LanguageInfo {
  id: string;
  name: string;
  aliases?: string[] | undefined;
}

/** Canonical Shiki language id → material-icon-theme icon name, where they differ. */
const iconNames: Record<string, string> = {
  caddyfile: "caddy",
  jsx: "react",
  tsx: "react-ts",
  scss: "sass",
  jsonc: "json",
  json5: "json",
  jsonl: "json",
  ini: "settings",
  shellscript: "console",
  shellsession: "console",
  fish: "console",
  nushell: "console",
  bat: "console",
  make: "makefile",
  sql: "database",
  plsql: "database",
  latex: "tex",
  asm: "assembly",
  riscv: "assembly",
  wasm: "webassembly",
  viml: "vim",
  glsl: "shader",
  wgsl: "shader",
  hlsl: "shader",
  csv: "table",
  tsv: "table",
  dotenv: "tune",
  "git-commit": "git",
  "git-rebase": "git",
  "ssh-config": "key",
  "common-lisp": "lisp",
  "fortran-free-form": "fortran",
  vhdl: "verilog",
  v: "vlang",
  vb: "visualstudio",
  blade: "laravel",
  po: "i18n",
  plaintext: "document",
};

/**
 * Header for fences without a language, with one Shiki can't load (Astro downgrades those to `plaintext`),
 * or with a special plain language (`text`, `txt`, `plain`, `ansi`).
 */
const plainText: LanguageInfo = { id: "plaintext", name: "Plain Text" };

const filenameAttribute = /\bfilename\s*=\s*"([^"]*)"/;

const iconCache = new Map<string, string | undefined>();

/** Data URI of the language's icon, or undefined when the icon set has none. */
function languageIcon(id: string): string | undefined {
  if (!iconCache.has(id)) {
    const data = getIconData(icons, iconNames[id] ?? id);
    let uri: string | undefined;
    if (data !== null) {
      const { attributes, body } = iconToSVG(data, { height: 16 });
      uri = svgToData(iconToHTML(replaceIDs(body), attributes));
    }
    iconCache.set(id, uri);
  }
  return iconCache.get(id);
}

function h(
  tagName: string,
  properties: Element["properties"],
  children: Element["children"] = [],
): Element {
  return { type: "element", tagName, properties, children };
}

/** Decorative Lucide icon, rendered by the @iconify/tailwind4 plugin; class names must stay literal for Tailwind. */
function icon(className: string): Element {
  return h("span", { class: className, ariaHidden: "true" });
}

/**
 * Wraps each highlighted block in `.code-block` with a `.code-header`: language icon + name (or the fence's
 * `{filename="…"}`), copy button, collapse chevron.
 * The block takes the theme colours of its `<pre>` so header and code share one background.
 * Line numbers are drawn by CSS; the buttons stay hidden until the page script labels and reveals them.
 */
export function codeBlockTransformer(
  customLanguages: LanguageRegistration[] = [],
): ShikiTransformer {
  const infos: LanguageInfo[] = [
    ...bundledLanguagesInfo,
    ...customLanguages.map((lang) => ({
      id: lang.name,
      name: lang.displayName ?? lang.name,
      aliases: lang.aliases,
    })),
  ];
  /** Shiki language id or alias → language info (canonical id + display name). */
  const languages = new Map(
    infos.flatMap((info) => [info.id, ...(info.aliases ?? [])].map((key) => [key, info] as const)),
  );

  return {
    name: "mioyi:code-block",
    root(root) {
      const header: Element[] = [];
      const info = languages.get(this.options.lang.toLowerCase()) ?? plainText;
      const src = languageIcon(info.id);
      if (src !== undefined) {
        header.push(h("img", { class: "code-icon", src, alt: "", width: 16, height: 16 }));
      }
      // ```lang {filename="x"} shows the file name in place of the language name.
      const label =
        filenameAttribute.exec(String(this.options.meta?.__raw ?? ""))?.[1] ?? info.name;
      header.push(h("span", { class: "code-lang" }, [{ type: "text", value: label }]));
      header.push(
        h("div", { class: "code-actions" }, [
          h("button", { type: "button", class: "code-button code-copy", hidden: true }, [
            icon("code-copy-icon icon-[lucide--copy]"),
            icon("code-copied-icon icon-[lucide--check]"),
          ]),
          h(
            "button",
            {
              type: "button",
              class: "code-button code-collapse",
              ariaExpanded: "true",
              hidden: true,
            },
            [icon("code-chevron icon-[lucide--chevron-down]")],
          ),
        ]),
      );

      const colors = String(this.pre.properties["style"] ?? "")
        .split(";")
        .filter(
          (declaration) => declaration.trim() !== "" && !declaration.trim().startsWith("overflow"),
        );
      root.children = [
        h(
          "div",
          {
            class: "code-block",
            style: [...colors, `--line-digits:${String(this.lines.length).length}`].join(";"),
          },
          [
            h("div", { class: "code-header", dataPagefindIgnore: "" }, header),
            ...root.children.filter((node) => node.type === "element"),
          ],
        ),
      ];
    },
  };
}
