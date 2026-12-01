import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import type { Root } from "hast";
import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import { mdxcnTag } from "@/lib/mdxcn-tags";

type AnyComponent = ComponentType<Record<string, unknown>>;

/** Tag name → module loader, from the file names the shadcn CLI writes. */
const loaders = new Map(
  Object.entries(import.meta.glob<Record<string, AnyComponent>>("./mdxcn/*.tsx")).flatMap(
    ([path, load]) => {
      const tag = mdxcnTag(path.slice("./mdxcn/".length, -".tsx".length));
      return tag === undefined ? [] : [[tag, load] as const];
    },
  ),
);

export const mdxcnNames: readonly string[] = [...loaders.keys()];

async function load(name: string): Promise<AnyComponent> {
  const component = (await loaders.get(name)?.())?.[name];
  if (component === undefined) throw new Error(`Unknown mdxcn component: ${name}`);
  return component;
}

/** Filled on the server before rendering, so SSR never suspends. */
const loaded = new Map<string, AnyComponent>();
/** In the browser the component loads on hydration; React keeps the server HTML until then. */
const lazies = new Map<string, LazyExoticComponent<AnyComponent>>();

export async function preloadMdxcn(name: string): Promise<void> {
  if (!loaded.has(name)) loaded.set(name, await load(name));
}

function componentOf(name: string): AnyComponent | LazyExoticComponent<AnyComponent> {
  const ready = loaded.get(name);
  if (ready !== undefined) return ready;
  let component = lazies.get(name);
  if (component === undefined) {
    component = lazy(async () => ({ default: await load(name) }));
    lazies.set(name, component);
  }
  return component;
}

interface Props {
  name: string;
  props: Record<string, unknown>;
  /** The MDX children, rendered by Astro and parsed on the server (see Mdxcn.astro). */
  tree?: Root;
}

/**
 * mdxcn components read their Markdown children as a React tree (lists, bold, tables …),
 * but Astro hands framework components their children as an HTML string.
 * Rebuild the tree from hast, identically on the server and in the browser.
 */
export default function MdxcnIsland({ name, props, tree }: Props) {
  const Component = componentOf(name);
  const children =
    tree === undefined ? undefined : toJsxRuntime(tree, { Fragment, jsx, jsxs }).props.children;
  return (
    <Suspense>
      <Component {...props}>{children}</Component>
    </Suspense>
  );
}
