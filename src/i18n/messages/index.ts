import type { Locale } from "../config";
import en, { type Messages } from "./en";
import zh from "./zh";

export type { Messages };

/** Free of `astro:*` imports so build-time code (Markdown plugins) can use it. A missing locale is a TS error. */
export const messages: Record<Locale, Messages> = { en, zh };
