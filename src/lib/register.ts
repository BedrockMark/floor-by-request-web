import { paginateItems } from "./pagination";
import { SLOT_ORDER, wiki } from "./wikiData";

export const traits = Object.keys(wiki.traits.traits);
export const versions = [...new Set(wiki.items.map((item) => item.version))];
export const sorts = [
  ["name", "Name (A–Z)"],
  ["price-asc", "Lowest price"],
  ["price-desc", "Highest price"],
];

export function readRegister(search: string) {
  const params = new URLSearchParams(search);
  function choice(name: string, options: readonly string[]) {
    const value = params.get(name);
    return value && options.includes(value) ? value : "";
  }

  const slot = choice("slot", SLOT_ORDER);
  const trait = choice("trait", traits);
  const version = choice("version", versions);
  const sort = choice("sort", sorts.map(([key]) => key));
  const showAll = params.get("view") === "all";
  const q = params.get("q") ?? "";
  const term = q.trim().toLowerCase();
  const items = wiki.items.filter((item) => {
    if (slot && item.slot !== slot) return false;
    if (trait && !item.traits.includes(trait)) return false;
    if (version && item.version !== version) return false;
    return [item.id, item.name, item.rule, item.summary, item.want, item.slot, ...item.gossip, ...item.traits]
      .join(" ").toLowerCase().includes(term);
  });
  if (sort === "name") items.sort((a, b) => a.name.localeCompare(b.name));

  if (sort === "price-asc") items.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
  if (sort === "price-desc") items.sort((a, b) => (b.price ?? -Infinity) - (a.price ?? -Infinity));

  const slice = paginateItems(items, Number(params.get("page")), 8, showAll);
  const link = new URLSearchParams();
  for (const [key, value] of Object.entries({ q, slot, trait, version, sort })) {
    if (value) link.set(key, value);
  }
  if (showAll) link.set("view", "all");
  if (slice.page > 1) link.set("page", String(slice.page));
  return { ...slice, q, slot, trait, version, sort, search: link.size ? "?" + link : "" };
}
