import * as fs from "node:fs/promises";
import * as path from "node:path";

type Manifest = Array<{
  path: string;
  name: string;
}>;

const r = /^(.+?)(?:\.([^.]+))?\.md$/;

function parse(p: string) {
  const m = p.match(r);
  if (m === null) return;

  const [, name, locale] = m;
  return { name, locale };
}

async function getManifest(): Promise<Manifest> {
  const result: Manifest = [];

  for await (const file of fs.glob("content/**/*.md")) {
    const x = file.match(r);

    const locale = getLocale(file);

    result.push({
      path: file,
      name: "",
    });
  }

  return result;
}

export const manifest = await getManifest();
