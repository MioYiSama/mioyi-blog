import GithubSlugger from "github-slugger";
import { defineHastPlugin, type HastNode, type PluginFactoryContext } from "satteri";
import { messages } from "../i18n/messages";
import { parseBlogId, blogIdFromEntry } from "./blog-id";
import { mdxcnHeadingPrefix } from "./mdxcn-tags";

type Element = Extract<HastNode, { type: "element" }>;

function h(
  tagName: string,
  properties: Element["properties"],
  children: Element["children"] = [],
): Element {
  return { type: "element", tagName, properties, children };
}

/** Lucide icons rendered by @iconify/tailwind4; class names must stay literal for Tailwind. */
const calloutIcons = {
  note: "icon-[lucide--info]",
  tip: "icon-[lucide--lightbulb]",
  important: "icon-[lucide--message-square-warning]",
  warning: "icon-[lucide--triangle-alert]",
  caution: "icon-[lucide--octagon-alert]",
} as const;
type CalloutKind = keyof typeof calloutIcons;

const alertMarker = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*(?:\r?\n|$)/i;

/**
 * GitHub alerts (`> [!NOTE]` …) → `.callout` boxes with an icon and a title in the post's locale
 * (taken from the file name, like the content collection ids).
 */
export function alerts({ fileURL }: PluginFactoryContext) {
  const locale =
    fileURL === undefined
      ? undefined
      : parseBlogId(blogIdFromEntry(fileURL.pathname.split("/").at(-1) ?? "")).locale;
  const titles = messages[locale ?? "en"].callout;

  return defineHastPlugin({
    name: "mioyi:alerts",
    element: {
      filter: ["blockquote"],
      visit(node, ctx) {
        const children = node.children.filter(
          (child) => !(child.type === "text" && child.value.trim() === ""),
        );
        const [first, ...rest] = children;
        if (first?.type !== "element" || first.tagName !== "p") return;
        const [lead, ...inline] = first.children;
        const match = lead?.type === "text" ? alertMarker.exec(lead.value) : null;
        if (lead?.type !== "text" || match === null) return;

        const kind = match[1]!.toLowerCase() as CalloutKind;
        const remainder = lead.value.slice(match[0].length);
        const firstChildren =
          remainder === "" ? inline : [{ ...lead, value: remainder }, ...inline];
        ctx.replaceNode(
          node,
          h("div", { className: ["callout", `callout-${kind}`] }, [
            h("p", { className: ["callout-title"] }, [
              h("span", { className: ["callout-icon", calloutIcons[kind]], ariaHidden: "true" }),
              { type: "text", value: titles[kind] },
            ]),
            ...(firstChildren.length > 0 ? [{ ...first, children: firstChildren }] : []),
            ...rest,
          ]),
        );
      },
    },
  });
}

/**
 * Ids + hover anchors on headings. Astro's own heading-ids plugin runs after user plugins and keeps existing ids,
 * so this slugs with the same github-slugger. The anchor has no text (drawn by CSS) to keep heading text clean.
 */
export function headingAnchors() {
  const slugger = new GithubSlugger();
  return defineHastPlugin({
    name: "mioyi:heading-anchors",
    element: {
      filter: ["h1", "h2", "h3", "h4", "h5", "h6"],
      visit(node, ctx) {
        const existing = node.properties["id"];
        const id = typeof existing === "string" ? existing : slugger.slug(ctx.textContent(node));
        ctx.setProperty(node, "id", id);
        if (node.tagName === "h1") return;
        ctx.appendChild(
          node,
          h("a", {
            className: ["heading-anchor"],
            href: `#${id}`,
            ariaHidden: "true",
            tabIndex: -1,
          }),
        );
      },
    },
  });
}

/**
 * Headings inside an mdxcn tag are its data (Faq questions, Board columns …), not sections of the page:
 * renamed `mdxcn-h3` … so `headingAnchors` and Astro's heading-ids skip them (no anchor, no TOC entry).
 * Mdxcn.astro renames them back. Runs before `headingAnchors`.
 */
export function mdxcnHeadings(tags: ReadonlySet<string>) {
  return defineHastPlugin({
    name: "mioyi:mdxcn-headings",
    element: {
      filter: ["h1", "h2", "h3", "h4", "h5", "h6"],
      visit(node, ctx) {
        for (
          let parent: Readonly<HastNode> | undefined = ctx.parent(node);
          parent !== undefined;
          parent = ctx.parent(parent)
        ) {
          if (
            parent.type === "mdxJsxFlowElement" &&
            parent.name !== null &&
            tags.has(parent.name)
          ) {
            ctx.setField(node, "tagName", `${mdxcnHeadingPrefix}${node.tagName}`);
            return;
          }
        }
      },
    },
  });
}

/** Links leaving `site` open in a new tab and get an ↗ marker (`.external-link`, drawn by CSS). */
export function externalLinks(site: string) {
  const origin = new URL(site).origin;
  return defineHastPlugin({
    name: "mioyi:external-links",
    element: {
      filter: ["a"],
      visit(node, ctx) {
        const href = node.properties["href"];
        if (typeof href !== "string" || !URL.canParse(href)) return;
        const url = new URL(href);
        if (!url.protocol.startsWith("http") || url.origin === origin) return;
        const className = node.properties["className"];
        ctx.setProperty(node, "className", [
          ...(Array.isArray(className) ? className : []),
          "external-link",
        ]);
        ctx.setProperty(node, "target", "_blank");
        ctx.setProperty(node, "rel", ["noopener", "noreferrer"]);
      },
    },
  });
}
