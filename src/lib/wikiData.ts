/** Typed accessors and formatting helpers for exported JSON datasets. */
import rawWiki from "../data/wiki.json";
import rawReleases from "../data/releases.json";
import rawPublicTexts from "../data/public_texts.json";
import type { ItemSlot, PublicTexts, ReleaseEntry, WikiData, WikiItem } from "./types";

export const wiki = rawWiki as unknown as WikiData;
export const releases = rawReleases as unknown as ReleaseEntry[];
export const publicTexts = rawPublicTexts as unknown as PublicTexts;

export const itemsById: Record<string, WikiItem> = Object.fromEntries(
  wiki.items.map((item) => [item.id, item]),
);

export const SLOT_ORDER: ItemSlot[] = [
  "floor",
  "rider",
  "luggage",
  "part",
  "event",
  "rule",
  "look",
  "sound",
  "fix",
];

export const SLOT_LABELS: Record<ItemSlot, string> = {
  floor: "Floor",
  rider: "Rider",
  luggage: "Luggage",
  part: "Part",
  event: "Event",
  rule: "Rule",
  look: "Look",
  sound: "Sound",
  fix: "Fix",
};

export const TRAIT_LABELS: Record<string, string> = {
  plain: "Plain",
  rush: "Rush",
  sweaty: "Sweaty",
  vip: "VIP",
  fragile: "Fragile",
  chatty: "Chatty",
  robber: "Robber",
};

/** Format money identically to core/ui/theme.gd:Ui.money(). */
export function formatMoney(amount: number): string {
  return amount < 0 ? `-$${Math.abs(amount)}` : `$${amount}`;
}

/** Format plaque attribution line matching locale/en.json conventions. */
export function formatCredit(credit: string): string {
  if (!credit || credit === "a founding item") return "a founding item";
  if (credit === "a guest") return "idea by a guest";
  if (credit.startsWith("idea by ")) return credit;
  return `idea by ${credit}`;
}

/** Compute light/dark ink color based on luminance, matching Ui.ink_on(). */
export function inkOnHex(hex: string): "#ffffff" | "#2c2a42" {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  // Godot Color.get_luminance() uses Rec. 709 relative weights: 0.2126 R + 0.7152 G + 0.0722 B
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum < 0.5 ? "#ffffff" : "#2c2a42";
}

/** Return bidirectional synergy items (both outgoing links and reverse incoming links). */
export function getSynergyItems(itemId: string): { outgoing: WikiItem[]; incoming: WikiItem[] } {
  const current = itemsById[itemId];
  const outgoing = (current?.links ?? [])
    .map((id) => itemsById[id])
    .filter((x): x is WikiItem => Boolean(x));
  const incoming = wiki.items.filter(
    (other) => other.id !== itemId && other.links.includes(itemId),
  );
  return { outgoing, incoming };
}

export function linkedItems(itemId: string): WikiItem[] {
  const { outgoing, incoming } = getSynergyItems(itemId);
  return [...new Set([...outgoing, ...incoming])];
}

/** Human-readable explanation for a core tuning change key/value. */
const CHANGE_NAMES: Record<string, string> = {
  "lift.speed": "Top lift speed",
  "lift.accel": "Lift acceleration",
  "lift.coast": "Coast braking",
  "lift.brake": "Reverse braking",
  "stop.perfect_px": "Perfect stop window",
  "stop.catch_px": "Stop assist catch",
  "doors.open": "Slow door open time",
  "doors.snap": "Perfect door snap time",
  "doors.close": "Door close time",
  "riders.capacity": "Car rider slots",
  "riders.step": "Boarding step time",
  "riders.patience": "Queue patience",
  "riders.patience_rate": "Patience drain rate",
  "riders.every": "Rider spawn interval",
  "riders.give_up_cost": "Give-up penalty",
  "shift.length": "Shift length",
  "pay.factor": "All positive fares",
  "pay.perfect": "Perfect stop bonus",
  "pay.sweep_max": "Max sweep bonus",
};

export function formatChangeEntry(key: string, amount: number): { label: string; detail: string } {
  const label = CHANGE_NAMES[key] ?? key;
  const isPlus = key in wiki.limits.plus;
  if (isPlus) {
    const sign = amount >= 0 ? "+" : "";
    return { label, detail: `${sign}${amount}` };
  }
  const pct = Math.round((amount - 1) * 100);
  const pctText = pct === 0 ? "unchanged" : `${pct > 0 ? "+" : ""}${pct}%`;
  return { label, detail: `×${amount} (${pctText})` };
}
