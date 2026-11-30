import css from "shiki/langs/css.mjs";
import html from "shiki/langs/html.mjs";
import javascript from "shiki/langs/javascript.mjs";
import json from "shiki/langs/json.mjs";
import xml from "shiki/langs/xml.mjs";
import type { LanguageRegistration } from "shiki/types";
import caddyfileGrammar from "../grammars/caddyfile.tmLanguage.json";

/** Languages Shiki doesn't bundle; grammars are vendored in src/grammars/ with their licenses. */
export const customLanguages: LanguageRegistration[] = [
  {
    ...caddyfileGrammar,
    name: "caddyfile",
    displayName: "Caddyfile",
    aliases: ["caddy"],
    // Heredocs in the grammar embed these.
    embeddedLangs: ["css", "html", "javascript", "json", "xml"],
  },
];

/** What Shiki must load up front: custom languages, preceded by the bundled ones they embed. */
export const preloadLanguages: LanguageRegistration[] = [
  ...css,
  ...html,
  ...javascript,
  ...json,
  ...xml,
  ...customLanguages,
];
