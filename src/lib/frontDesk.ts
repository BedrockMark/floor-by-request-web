import { wiki } from "./wikiData";

/** Only an exact catalogue ID may print a ticket. */
export function lookupCode(raw: string) {
  const code = raw.trim().toUpperCase();
  const item = wiki.items.find((entry) => entry.id === code);
  if (item) return { code, item, status: "match" } as const;
  if (!code) return { code, item, status: "empty" } as const;
  const partial = wiki.items.some((entry) => entry.id.startsWith(code));
  return { code, item, status: partial ? "partial" : "unknown" } as const;
}
