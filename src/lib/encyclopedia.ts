/**
 * Stardew-style Hotel Encyclopedia taxonomy, article generator, unified search,
 * and item-to-mechanic cross-linker. Every numeric value is pulled directly
 * from src/data/wiki.json (exported from core/tuning.json, core/traits.json,
 * core/limits.json, and content/card.json) so articles stay synced with releases.
 */
import type { ItemSlot, WikiItem } from "./types";
import {
  SLOT_LABELS,
  SLOT_ORDER,
  TRAIT_LABELS,
  formatChangeEntry,
  formatMoney,
  itemsById,
  wiki,
} from "./wikiData";

export type WikiCategoryId =
  | "basics"
  | "attributes"
  | "economy"
  | "traits"
  | "catalogue"
  | "systems"
  | "world";

export type PixelSymbolId =
  | "controls"
  | "hud"
  | "sliders"
  | "save"
  | "speed"
  | "coast"
  | "target"
  | "doors"
  | "capacity"
  | "coins"
  | "sweep"
  | "clock"
  | "walkout"
  | "queue"
  | "clash"
  | "shifts"
  | "draft"
  | "office"
  | "event"
  | "desk"
  | "rule"
  | "limits"
  | "music"
  | "wish"
  | "floor"
  | "rider"
  | "luggage"
  | "part"
  | "look"
  | "fix";

export type WikiIconSpec =
  | { kind: "trait"; trait: string }
  | { kind: "image"; src: string; alt?: string }
  | { kind: "strip"; src: string; frame: [number, number]; first?: number; sheetWidth: number; sheetHeight: number }
  | { kind: "symbol"; symbol: PixelSymbolId; color?: string };

export interface WikiCategory {
  id: WikiCategoryId;
  title: string;
  subtitle: string;
  accent: string;
  icon: WikiIconSpec;
}

export interface InfoboxRow {
  label: string;
  value: string;
  href?: string;
}

export interface ArticleTable {
  caption?: string;
  headers: string[];
  rows: Array<Array<{ text: string; href?: string; tone?: "good" | "bad" | "accent" | "muted" }>>;
}

export interface ArticleSection {
  id: string;
  heading: string;
  paragraphs?: string[];
  bullets?: Array<{ lead?: string; text: string; href?: string; linkLabel?: string }>;
  formula?: { label: string; expression: string; note?: string };
  table?: ArticleTable;
}

export interface RelatedItemRow {
  item: WikiItem;
  effect: string;
}

export interface WikiArticle {
  slug: string;
  title: string;
  shortTitle: string;
  category: WikiCategoryId;
  badge?: string;
  summary: string;
  keywords: string[];
  icon: WikiIconSpec;
  infoboxTitle?: string;
  infoboxRows: InfoboxRow[];
  quickLink?: { href: string; label: string };
  sections: ArticleSection[];
  relatedItems?: RelatedItemRow[];
  relatedSlugs: string[];
  /** Present when the article is one of the 7 individual trait pages. */
  traitId?: string;
  /** Present when the article is one of the 9 item-slot category pages. */
  slotId?: ItemSlot;
}

export interface EncyclopediaSearchHit {
  article: WikiArticle;
  score: number;
}

export interface ItemNumberMeta {
  label: string;
  formatted: string;
  articleSlug?: string;
}

const { tuning, traits, limits } = wiki;

/** Map each of the 9 item slots to its dedicated Encyclopedia category slug. */
export const SLOT_ARTICLE_SLUGS: Record<ItemSlot, string> = {
  floor: "floors",
  rider: "riders",
  luggage: "luggage",
  part: "parts",
  event: "events",
  rule: "rules",
  look: "looks",
  sound: "sounds",
  fix: "fixes",
};

/** Map each tunable core key (from change / limits) to its attribute article slug. */
export const CHANGE_KEY_ARTICLES: Record<string, string> = {
  "lift.speed": "lift-speed",
  "lift.accel": "lift-speed",
  "lift.coast": "coasting",
  "lift.brake": "lift-speed",
  "stop.perfect_px": "perfect-stops",
  "stop.catch_px": "perfect-stops",
  "doors.open": "doors-and-boarding",
  "doors.snap": "doors-and-boarding",
  "doors.close": "doors-and-boarding",
  "riders.capacity": "car-capacity",
  "riders.step": "doors-and-boarding",
  "riders.patience": "patience",
  "riders.patience_rate": "patience",
  "riders.every": "spawning-and-queues",
  "riders.give_up_cost": "give-up-penalty",
  "shift.length": "shifts-and-runs",
  "pay.factor": "fares-and-tips",
  "pay.perfect": "perfect-stops",
  "pay.sweep_max": "sweep",
};

/** Map trait IDs to their dedicated Encyclopedia trait article slug. */
export function traitArticleSlug(traitId: string): string {
  return `trait-${traitId}`;
}

export const WIKI_CATEGORIES: WikiCategory[] = [
  {
    id: "basics",
    title: "Basics",
    subtitle: "Controls, tags, assists, and portable save codes",
    accent: "#ffcf65",
    icon: { kind: "symbol", symbol: "controls", color: "#ffcf65" },
  },
  {
    id: "attributes",
    title: "Lift Attributes & Physics",
    subtitle: "Every physical stat of the cab, stops, doors, and capacity",
    accent: "#7be08a",
    icon: { kind: "image", src: "/assets/made/car/wood.png", alt: "Wooden lift cab" },
  },
  {
    id: "economy",
    title: "Scoring, Patience & Economy",
    subtitle: "Fare math, Sweep combos, queue patience, walk-outs, and spawns",
    accent: "#ffc84a",
    icon: { kind: "strip", src: "/assets/made/strips/tip_jar.png", frame: [13, 14], first: 3, sheetWidth: 78, sheetHeight: 14 },
  },
  {
    id: "traits",
    title: "Rider Traits & Mood",
    subtitle: "Every trait listed individually with fares, clashes, and rescues",
    accent: "#e8699c",
    icon: { kind: "trait", trait: "vip" },
  },
  {
    id: "catalogue",
    title: "Hotel Catalogue (9 Slots)",
    subtitle: "All rooms, guests, luggage, upgrades, events, rules, looks, sounds, and fixes",
    accent: "#4fb0dc",
    icon: { kind: "symbol", symbol: "floor", color: "#4fb0dc" },
  },
  {
    id: "systems",
    title: "Run Structure & Systems",
    subtitle: "5-shift targets, drafting, The Office bank, Front Desk, and hard caps",
    accent: "#c5a3ff",
    icon: { kind: "symbol", symbol: "shifts", color: "#c5a3ff" },
  },
  {
    id: "world",
    title: "Audio, World & Community",
    subtitle: "Floor chimes, tunes, Discord suggestions, and plaque credits",
    accent: "#f08a3c",
    icon: { kind: "symbol", symbol: "music", color: "#f08a3c" },
  },
];

export const CATEGORIES_BY_ID: Record<WikiCategoryId, WikiCategory> = Object.fromEntries(
  WIKI_CATEGORIES.map((c) => [c.id, c]),
) as Record<WikiCategoryId, WikiCategory>;

// ---------------------------------------------------------------- helpers

function glideFloors(speed: number, coast: number): number {
  return (speed * speed) / (2 * coast);
}

function fmtPct(ratio: number): string {
  return `${Math.round(ratio * 100)}%`;
}

function fmtLimit(key: string): string {
  if (key in limits.times) {
    const [lo, hi] = limits.times[key];
    return `×${lo} to ×${hi}`;
  }
  if (key in limits.plus) {
    const [lo, hi] = limits.plus[key];
    const loS = lo >= 0 ? `+${lo}` : `${lo}`;
    const hiS = hi >= 0 ? `+${hi}` : `${hi}`;
    return `${loS} to ${hiS}`;
  }
  return "Fixed";
}

function itemsWithChangeKeys(keys: string[]): RelatedItemRow[] {
  const out: RelatedItemRow[] = [];
  for (const item of wiki.items) {
    const hits = keys
      .filter((k) => k in item.change)
      .map((k) => {
        const entry = formatChangeEntry(k, item.change[k]);
        return `${entry.label}: ${entry.detail}`;
      });
    if (hits.length > 0) {
      out.push({ item, effect: hits.join(" · ") });
    }
  }
  return out;
}

function itemsByIdsWithNotes(entries: Array<[string, string]>): RelatedItemRow[] {
  const out: RelatedItemRow[] = [];
  for (const [id, effect] of entries) {
    const item = itemsById[id];
    if (item) out.push({ item, effect });
  }
  return out;
}

function mergeRelatedItems(...lists: RelatedItemRow[][]): RelatedItemRow[] {
  const seen = new Map<string, RelatedItemRow>();
  for (const list of lists) {
    for (const row of list) {
      if (!seen.has(row.item.id)) {
        seen.set(row.item.id, row);
      } else {
        const prev = seen.get(row.item.id)!;
        if (!prev.effect.includes(row.effect)) {
          prev.effect = `${prev.effect}; ${row.effect}`;
        }
      }
    }
  }
  return [...seen.values()];
}

function presetVal(id: "heavy" | "standard" | "nimble", key: "accel" | "coast" | "brake"): number {
  return tuning.presets[id]?.lift?.[key] ?? tuning.lift[key];
}

// ---------------------------------------------------------------- trait page builder

const TRAIT_META: Record<
  string,
  {
    tagline: string;
    overview: string[];
    strategy: string[];
    extraItems: Array<[string, string]>;
    keywords: string[];
  }
> = {
  plain: {
    tagline: "Everyday hotel guests whose fare rewards a prompt pickup.",
    overview: [
      `Plain riders are the hotel's default guests. They pay ${formatMoney(traits.traits.plain.pay)} base plus up to +${formatMoney(traits.traits.plain.speed_bonus ?? 3)} speed bonus that melts linearly over ${tuning.pay.speed_span} s counted from the moment they appear.`,
      "Ordinary guests with no special portrait are Plain, and special riders such as Inspector (F18) and Lost Tourist (F19) also use Plain as their base trait. When the rider pool's trait shares exceed 90%, the game scales them down so at least 10% of arrivals remain ordinary Plain guests.",
    ],
    strategy: [
      "Keep Plain guests away from Sweaty riders — a single Sweaty co-rider drops their fare to $0.",
      "Delivering Plain guests quickly preserves the +$3 speed bonus and keeps your Sweep combo climbing.",
      "Stopping at Japanese Bath (F10) washes Sweaty riders into Plain guests and mends spoilt Plain rides.",
    ],
    extraItems: [
      ["F04", "Can turn a Plain guest from the Gym into a Sweaty rider (50% chance) with +$3 promised."],
      ["F09", "Can turn a Plain guest from the TV Studio into a VIP (70% chance)."],
      ["F10", "Washes Sweaty riders into Plain guests and mends spoilt Plain rides for free."],
      ["F18", "Inspector uses Plain base pay while grading every floor stop."],
      ["F19", "Lost Tourist uses Plain base pay plus +$9 after changing destination."],
    ],
    keywords: ["ordinary", "guest", "default", "speed bonus", "base"],
  },
  rush: {
    tagline: "High-paying couriers on a strict countdown from the moment they press call.",
    overview: [
      `Rush riders pay ${formatMoney(traits.traits.rush.pay)} if delivered within ${traits.traits.rush.within} s of appearing on their floor — and ${formatMoney(traits.traits.rush.late ?? 0)} if even a fraction of a second late.`,
      "Crucially, the timer counts from when the rider spawned in the queue (called_at), not from when they stepped into the lift. Watch the draining countdown bar on their floor tag before picking them up.",
    ],
    strategy: [
      "Check how much hurry bar remains before detours: an expired Rush rider still counts for Sweep combo, but pays $0 base fare.",
      "Keep Rush guests away from Sweaty riders; being spoilt drops the $18 fare straight to $0.",
      "Courier (F12) doubles boarding speed for everyone while riding — use them to clear crowded queues fast.",
    ],
    extraItems: [
      ["F12", "Courier is the founding Rush rider and doubles boarding speed (step ×0.5) while aboard."],
      ["F10", "Mends spoilt Rush rides for free if they still have time left on the clock."],
      ["F21", "Cat Basket prevents Sweaty co-riders from spoiling a Rush fare."],
    ],
    keywords: ["courier", "timer", "hurry", "countdown", "14s", "fast", "late"],
  },
  sweaty: {
    tagline: "Gym regulars and joggers who never mind company — but spoil Plain, Rush, and Fragile guests.",
    overview: [
      `Sweaty riders pay a steady ${formatMoney(traits.traits.sweaty.pay)} and cannot be spoilt themselves (spoilt pay is also ${formatMoney(traits.traits.sweaty.spoilt)}).`,
      "The catch is their neighbours: sharing the lift with a Sweaty rider immediately spoils Plain, Rush, and Fragile riders — and like any co-rider, spoils VIPs too. Chatty riders and Robbers do not mind them at all.",
    ],
    strategy: [
      "Batch Sweaty riders together, or pair them with Chatty riders who ignore sweat and still stack friend bonuses.",
      "Jogger (F13) waits only half as long (8 s) and leaves for free ($0 penalty) — if your car holds a Fragile or Rush rider, simply drive past.",
      "Stop at Japanese Bath (F10) to wash every Sweaty rider aboard and in the queue into clean Plain guests.",
    ],
    extraItems: [
      ["F04", "Gym turns 50% of non-VIP/non-Robber spawns Sweaty and promises +$3 extra."],
      ["F10", "Japanese Bath washes Sweaty riders into Plain guests on stop."],
      ["F13", "Jogger has 0.5× patience (8 s) and $0 give-up cost."],
      ["F21", "Cat Basket stops Sweaty riders from spoiling anybody in the car."],
    ],
    keywords: ["jogger", "gym", "smell", "spoil", "bath", "wash"],
  },
  vip: {
    tagline: "Top-dollar celebrities who demand the entire lift to themselves.",
    overview: [
      `VIP riders pay ${formatMoney(traits.traits.vip.pay)} when they ride completely alone, making them the single largest base fare in the hotel.`,
      `If ANY other guest shares the lift with a VIP at any moment — even another VIP — the VIP's ride is spoilt immediately and drops to ${formatMoney(traits.traits.vip.spoilt)} (a $26 swing!).`,
    ],
    strategy: [
      "Clear the car before opening doors for a VIP, or drive off before another guest finishes boarding.",
      "Film Star (F14) adds +$3 on a perfect arrival, and TV Studio (F09) adds +$5 applause on a perfect pickup or drop-off — stacking up to $32+ on one solo ride.",
      "Japanese Bath (F10) does NOT mend a spoilt VIP. Only Cat Basket (F21) prevents the clash, and only Hospital (F07) can mend a spoilt VIP (for $5).",
    ],
    extraItems: [
      ["F09", "TV Studio turns 70% of non-Robber spawns into VIPs and pays +$5 applause on a perfect stop for one."],
      ["F14", "Film Star adds +$3 promised bonus on a perfect stop at her destination (while unspoilt)."],
      ["F07", "Hospital is the only floor that mends a spoilt VIP ($5 bill + 3 s immunity)."],
      ["F10", "Japanese Bath explicitly excludes VIPs from mending."],
      ["F21", "Cat Basket lets VIPs ride alongside anybody without getting spoilt."],
    ],
    keywords: ["film star", "celebrity", "diva", "alone", "solo", "empty", "studio"],
  },
  fragile: {
    tagline: "High-value passengers carrying breakables who cannot stand Sweaty company.",
    overview: [
      `Fragile riders pay ${formatMoney(traits.traits.fragile.pay)} normally, or ${formatMoney(traits.traits.fragile.spoilt)} if spoilt by a Sweaty rider (a $17 swing).`,
      "They ride safely alongside Plain, Rush, Chatty, Robber, and other Fragile guests — only Sweaty riders trigger a trait clash (and of course they will spoil any VIP).",
    ],
    strategy: [
      "Collector (F15) adds a +$3 nonstop bonus that breaks if you stop at any intermediate floor before his destination — plan a direct run when possible.",
      "If a Sweaty rider accidentally boards, stop at Hospital (F07) or Japanese Bath (F10) before dropping off the Fragile guest.",
    ],
    extraItems: [
      ["F15", "Collector adds +$3 for a nonstop ride straight to his floor; lost on any detour stop or if spoilt."],
      ["F07", "Hospital mends spoilt Fragile rides for $5 (recovering $17 net -> +$12 saved)."],
      ["F10", "Japanese Bath mends spoilt Fragile rides for free."],
      ["F21", "Cat Basket protects Fragile guests from Sweaty co-riders."],
    ],
    keywords: ["collector", "vase", "break", "nonstop", "direct"],
  },
  chatty: {
    tagline: "Social riders who ignore clashes and pay big bonuses when travelling in groups.",
    overview: [
      `Chatty riders pay ${formatMoney(traits.traits.chatty.pay)} alone and cannot be spoilt (spoilt pay stays ${formatMoney(traits.traits.chatty.spoilt)}).`,
      `For every other Chatty rider they share the lift with at peak simultaneous occupancy, they add +${formatMoney(traits.traits.chatty.per_friend ?? 5)} to their fare. That peak count (r.friends) is remembered even if the friend gets off at an earlier floor!`,
    ],
    strategy: [
      "Stack 3 or 4 Chatty riders together: 2 Chatty = $8 each ($16 total), 3 Chatty = $13 each ($39 total), 4 Chatty = $18 each ($72 total) before Sweep and Gossip bonuses!",
      "Fifth Place (F24) unlocks a 5-Chatty car worth $23 each ($115 base in one load!).",
      "Gossip (F16) also promises +$1 every 2 s to every co-rider aboard, turning crowded cars into money printers.",
    ],
    extraItems: [
      ["F16", "Gossip is the founding Chatty rider and promises +$1 every 2 s to all other riders in the car."],
      ["F24", "Fifth Place adds a 5th car seat, enabling up to +$20 friend bonus per Chatty rider."],
    ],
    keywords: ["gossip", "friend", "friends", "group", "social", "stack", "combo"],
  },
  robber: {
    tagline: "Sly guests who pilfer tips en route — avoid them, or deliver them straight to Jail.",
    overview: [
      `The base Robber trait pays ${formatMoney(traits.traits.robber.pay)} (spoilt ${formatMoney(traits.traits.robber.spoilt)}) and never clashes with anyone except VIPs (who clash with everybody).`,
      "The Founding Robber (F17) promises +$5 on boarding (paying $8 total on normal arrival), steals $3 from your tips every 2 s while aboard, waits 70% as long (11.2 s), and leaves the queue for FREE ($0 penalty).",
    ],
    strategy: [
      "Without Jail (F06): either leave Robbers waiting (0 penalty!) or only take them on ultra-short 1-floor hops where arrival beats the $3/2s theft.",
      "With Jail (F06) in the tower: board Robbers and stop at Jail immediately — they stop stealing while parked at Jail, get locked up for +$12 each, and never pay their normal fare.",
      "Note: Jail itself spawns extra Robbers whenever the tower stays robber-free for 12 s.",
    ],
    extraItems: [
      ["F17", "Robber steals $3 every 2 s aboard, pays $8 on arrival, waits 11.2 s, and leaves for $0."],
      ["F06", "Jail locks up every Robber in the car for +$12 each and spawns a new Robber after 12 quiet seconds."],
    ],
    keywords: ["thief", "steal", "loot", "jail", "arrest", "crime", "free leave"],
  },
};

function buildTraitArticles(): WikiArticle[] {
  const allTraitIds = Object.keys(traits.traits);
  return allTraitIds.map((traitId) => {
    const def = traits.traits[traitId];
    const metaInfo = TRAIT_META[traitId];
    const label = TRAIT_LABELS[traitId] ?? traitId;

    const spoilsTargets =
      traitId === "plain" || traitId === "rush" || traitId === "fragile" || traitId === "chatty" || traitId === "robber"
        ? (traits.spoils[traitId] ?? [])
        : (traits.spoils[traitId] ?? []);
    const anybodySpoils = traits.spoils.anybody ?? [];
    const spoiltByList = allTraitIds.filter(
      (actor) => anybodySpoils.includes(traitId) || (traits.spoils[actor] ?? []).includes(traitId),
    );
    const fullSpoilsTargets = [...new Set([...spoilsTargets, ...anybodySpoils])];

    const matchingRiders = wiki.items
      .filter((item) => item.slot === "rider" && item.traits.includes(traitId))
      .map((item) => ({ item, effect: item.rule }));
    const relatedItems = mergeRelatedItems(
      matchingRiders,
      itemsByIdsWithNotes(metaInfo?.extraItems ?? []),
    );

    const mixShare = tuning.riders.mix[traitId];
    const infoboxRows: InfoboxRow[] = [
      { label: "Base fare", value: formatMoney(def.pay), href: "/wiki/fares-and-tips" },
      { label: "If spoilt", value: formatMoney(def.spoilt), href: "/wiki/spoilt-and-clashes" },
      ...(def.speed_bonus !== undefined
        ? [{ label: "Speed bonus", value: `Up to +${formatMoney(def.speed_bonus)} (${tuning.pay.speed_span} s)`, href: "/wiki/fares-and-tips" }]
        : []),
      ...(def.within !== undefined
        ? [{ label: "Hurry window", value: `${def.within} s (late: ${formatMoney(def.late ?? 0)})`, href: "/wiki/fares-and-tips" }]
        : []),
      ...(def.per_friend !== undefined
        ? [{ label: "Friend bonus", value: `+${formatMoney(def.per_friend)} per other ${TRAIT_LABELS[def.friend ?? traitId]}` }]
        : []),
      {
        label: "Spawn share",
        value: mixShare !== undefined ? fmtPct(mixShare) : "Remainder (min 10%)",
        href: "/wiki/spawning-and-queues",
      },
      {
        label: "Spoilt by",
        value:
          anybodySpoils.includes(traitId)
            ? "Anybody (must ride alone)"
            : spoiltByList.length > 0
              ? spoiltByList.map((t) => TRAIT_LABELS[t] ?? t).join(", ")
              : "Nobody (immune)",
        href: "/wiki/spoilt-and-clashes",
      },
      {
        label: "Spoils others",
        value: fullSpoilsTargets.map((t) => TRAIT_LABELS[t] ?? t).join(", "),
        href: "/wiki/spoilt-and-clashes",
      },
      { label: "Tag colour", value: `#${def.color.toUpperCase()}` },
    ];

    const compatibilityRows = allTraitIds.map((other) => {
      const iSpoilThem =
        anybodySpoils.includes(other) || (traits.spoils[traitId] ?? []).includes(other);
      const theySpoilMe =
        anybodySpoils.includes(traitId) || (traits.spoils[other] ?? []).includes(traitId);
      const isFriend = def.friend === other;
      let outcome = "Safe together";
      let tone: "good" | "bad" | "accent" | "muted" = "muted";
      if (iSpoilThem && theySpoilMe) {
        outcome = "Both spoilt";
        tone = "bad";
      } else if (theySpoilMe) {
        outcome = `Spoils ${label} (${formatMoney(def.spoilt)})`;
        tone = "bad";
      } else if (iSpoilThem) {
        outcome = `Spoils ${TRAIT_LABELS[other]}`;
        tone = "bad";
      } else if (isFriend) {
        outcome = `Friend bonus (+${formatMoney(def.per_friend ?? 5)} each)`;
        tone = "good";
      }
      return [
        { text: TRAIT_LABELS[other] ?? other, href: `/wiki/${traitArticleSlug(other)}` },
        { text: outcome, tone },
      ];
    });

    return {
      slug: traitArticleSlug(traitId),
      title: `${label} (Trait)`,
      shortTitle: label,
      category: "traits",
      badge: `${formatMoney(def.pay)} / ${formatMoney(def.spoilt)}`,
      summary: metaInfo?.tagline ?? `${label} rider trait.`,
      keywords: [traitId, label.toLowerCase(), "trait", "clash", "spoil", "fare", ...(metaInfo?.keywords ?? [])],
      icon: { kind: "trait", trait: traitId },
      infoboxTitle: `${label} Trait`,
      infoboxRows,
      quickLink: { href: "/clash", label: "Test in Clash Lab" },
      sections: [
        {
          id: "overview",
          heading: "How it works",
          paragraphs: metaInfo?.overview ?? [],
        },
        {
          id: "compatibility",
          heading: "Car compatibility",
          paragraphs: [
            "Every combination below applies the instant two guests share the lift (unless Cat Basket F21 calms the car or Hospital F07 immunity is active).",
          ],
          table: {
            headers: ["Co-rider trait", "Result when sharing the car"],
            rows: compatibilityRows,
          },
        },
        {
          id: "strategy",
          heading: "Tips & strategy",
          bullets: (metaInfo?.strategy ?? []).map((text) => ({ text })),
        },
      ],
      relatedItems,
      relatedSlugs: [
        "spoilt-and-clashes",
        "fares-and-tips",
        "riders",
        ...allTraitIds.filter((t) => t !== traitId).map(traitArticleSlug),
      ],
      traitId,
    };
  });
}

// ---------------------------------------------------------------- 9 item-slot catalogue pages

const SLOT_GUIDE_COPY: Record<
  ItemSlot,
  {
    title: string;
    shortTitle: string;
    summary: string;
    howAcquired: string;
    runCap: string;
    overview: string[];
    quickLink?: { href: string; label: string };
    icon: WikiIconSpec;
    keywords: string[];
  }
> = {
  floor: {
    title: "Floors",
    shortTitle: "Floors",
    summary: "Rooms stacked in the tower, each with custom cutaway art, a pentatonic chime, and a stop or rider rule.",
    howAcquired: "5 starting floors (F01–F05), then Draft 1 of 3 free after each shift",
    runCap: "Up to 11 floors per run (Lobby always stays on Floor 1)",
    overview: [
      "Every run starts with five founding floors — Lobby (F01), Ice Cream Parlour (F02), Museum (F03), Gym (F04), and Haunted Library (F05). After each passed shift, you draft 1 of 3 new floors for free to stack on top of your tower.",
      "A floor's stop number changes from run to run depending on draft order, while its Front Desk code (such as F06 for Jail) never changes. Front Desk floor picks replace upper starting floors so Lobby always stays at ground level.",
    ],
    quickLink: { href: "/floors", label: "Explore Tower Cutaway" },
    icon: { kind: "image", src: "/assets/rooms/F01.webp", alt: "Lobby room cutaway" },
    keywords: ["room", "rooms", "tower", "building", "draft", "floors"],
  },
  rider: {
    title: "Riders",
    shortTitle: "Riders",
    summary: "Hotel guests with distinct portraits, trait tags, gossip lines, and special fare or cab rules.",
    howAcquired: "6 free kinds drawn at run start; priced riders sold in The Office",
    runCap: "Up to 10 active rider kinds per run",
    overview: [
      "Rider items populate the hotel's waiting queues. Free founding riders (no price tag) are drawn into the run automatically (6 kinds per run), while priced riders such as Inspector (F18) and Lost Tourist (F19) are unlocked in The Office.",
      "Every rider carries one or more traits that determine base fare, clash behaviour, and tag icon, plus optional custom patience multipliers, give-up costs, and per-second scripts.",
    ],
    quickLink: { href: "/clash", label: "Open Clash Lab" },
    icon: { kind: "image", src: "/assets/riders/F14.webp", alt: "Film Star portrait" },
    keywords: ["guests", "passengers", "npc", "characters", "portraits"],
  },
  luggage: {
    title: "Luggage",
    shortTitle: "Luggage",
    summary: "Special items carried by randomly chosen guests that hatch for bonuses or calm the entire car.",
    howAcquired: "Bought in The Office (stays for the rest of the run)",
    runCap: "No hard slot cap; each luggage rolls independently on new riders",
    overview: [
      "Once unlocked in The Office (or via Front Desk), a luggage item has a fixed percentage chance (share) to spawn in a guest's hands whenever a new rider is planned. A rider can carry at most one luggage item.",
      "Luggage stays with its owner until delivery — Cat Basket (F21) calms the whole car while aboard, while Egg (F20) wobbles at 4 s and hatches at 7 s for +$12.",
    ],
    quickLink: { href: "/office", label: "Inspect in The Office" },
    icon: { kind: "strip", src: "/assets/made/strips/cat_basket.png", frame: [14, 14], first: 0, sheetWidth: 168, sheetHeight: 14 },
    keywords: ["bag", "bags", "cat", "miso", "egg", "carry", "lost property"],
  },
  part: {
    title: "Lift Parts",
    shortTitle: "Lift Parts",
    summary: "Permanent hardware upgrades bolted onto the elevator cab in The Office.",
    howAcquired: "Bought in The Office (stays for the rest of the run)",
    runCap: "Up to 3 active lift parts per run",
    overview: [
      "Lift parts change how the cab drives, holds passengers, or rewards skillful stops. Every part stays installed for the remainder of the 5-shift run.",
      "All numeric changes from parts stack multiplicatively (or additively for car capacity) and stay clamped within core/limits.json so even extreme combinations stay drivable.",
    ],
    quickLink: { href: "/office", label: "Compare Parts in The Office" },
    icon: { kind: "strip", src: "/assets/made/strips/turbo.png", frame: [29, 84], first: 2, sheetWidth: 174, sheetHeight: 84 },
    keywords: ["upgrade", "upgrades", "hardware", "turbo", "tip jar", "fifth place"],
  },
  event: {
    title: "Shift Events",
    shortTitle: "Events",
    summary: "One-shift twists that shake up visibility, controls, crowds, or payout multipliers.",
    howAcquired: "1 random event from Shift 2 onward, or buy an extra event in The Office (+15% fares!)",
    runCap: "1 random shift event + 1 optional Office-bought event (staggered automatically)",
    overview: [
      "Shift 1 runs cleanly without a random event (unless chosen at the Front Desk). From Shift 2 through Shift 5, the hotel draws one random event each shift without repeating the prior shift's event.",
      "Buying an Event in The Office schedules it for the next shift only AND automatically grants a hidden ×1.15 (+15%) fare multiplier on all positive fares during that shift (bought_event_pay).",
    ],
    quickLink: { href: "/wiki/shift-events", label: "Read Event Scheduling Rules" },
    icon: { kind: "strip", src: "/assets/made/strips/sign_power.png", frame: [58, 86], first: 3, sheetWidth: 406, sheetHeight: 86 },
    keywords: ["power cut", "upside down", "secret floors", "happy hour", "twist"],
  },
  rule: {
    title: "House Rules",
    shortTitle: "House Rules",
    summary: "Run-wide rule modifiers — easier rules toggle at the Title screen, harder rules are bought in The Office.",
    howAcquired: "Easier rules: Title -> House Rules (up to 2). Harder rules: The Office.",
    runCap: "Up to 2 active house rules per run",
    overview: [
      "House rules let opposing player wishes coexist cleanly: relaxing rules marked easier (like No Hurry F29) can be switched on before a run even starts, while risk-reward rules (like Night Shift F30) are purchased in The Office for higher pay.",
      "All rule multipliers obey core/limits.json clamps and apply across every remaining shift of the run.",
    ],
    quickLink: { href: "/wiki/house-rules", label: "House Rules System" },
    icon: { kind: "strip", src: "/assets/made/props/sign_no_hurry.png", frame: [52, 61], first: 0, sheetWidth: 52, sheetHeight: 61 },
    keywords: ["difficulty", "no hurry", "night shift", "modifier", "easy", "hard"],
  },
  look: {
    title: "Looks & Skins",
    shortTitle: "Looks",
    summary: "Cosmetic makeovers for the Lobby, the lift cab, and perfect-stop particle effects.",
    howAcquired: "50% chance for a random Look each run, or pin one at the Front Desk",
    runCap: "1 active Look per run",
    overview: [
      "Looks are purely visual and never alter fares, speeds, or targets. To keep the classic wooden hotel as the baseline, only half of all runs roll a Look automatically.",
      "Pinning a Look at the Front Desk guarantees it from Shift 1 and overrides the random roll.",
    ],
    quickLink: { href: "/office", label: "Preview Looks in The Office" },
    icon: { kind: "image", src: "/assets/made/car/christmas.png", alt: "Christmas lift car" },
    keywords: ["skin", "cosmetic", "christmas", "theme", "visual"],
  },
  sound: {
    title: "Sounds & Tunes",
    shortTitle: "Sounds",
    summary: "Alternative procedural lift soundtracks generated by script.",
    howAcquired: "50% chance for a random Tune each run, or pin one at the Front Desk",
    runCap: "1 active Sound tune per run",
    overview: [
      "Sound items swap the background hotel soundtrack for the whole run without touching gameplay numbers. Half of all normal runs play the default Lift Tune, and half roll an alternate Sound item.",
      "You can audition every tune on demand in The Office or on each item's Wiki dossier.",
    ],
    quickLink: { href: "/office", label: "Open Hotel Jukebox" },
    icon: { kind: "symbol", symbol: "music", color: "#ffcf65" },
    keywords: ["music", "jukebox", "night tune", "soundtrack", "audio"],
  },
  fix: {
    title: "Fixes & Crew",
    shortTitle: "Fixes",
    summary: "Player-reported bug fixes honoured permanently with a hard-hat crew member standing in the Lobby.",
    howAcquired: "Always active in every run",
    runCap: "All enabled Fixes stay active permanently",
    overview: [
      "When a player reports a real gameplay bug that gets repaired, the fix is recorded as a Fix item in the catalogue and commemorated by a crew member standing in the Lobby.",
      "Fix items are always included in every run automatically — no Front Desk code needed.",
    ],
    quickLink: { href: "/changelog", label: "Open Hotel Logbook" },
    icon: { kind: "image", src: "/assets/riders/F33.webp", alt: "Lobby crew member" },
    keywords: ["bug", "repair", "hard hat", "smooth boarding", "patch"],
  },
};

function buildSlotArticles(): WikiArticle[] {
  return SLOT_ORDER.map((slot) => {
    const info = SLOT_GUIDE_COPY[slot];
    const slotItems = wiki.items.filter((i) => i.slot === slot);

    const tableHeaders =
      slot === "rider"
        ? ["Code", "Name", "Trait", "Cost / Pool", "Rule"]
        : slot === "part" || slot === "event" || slot === "rule" || slot === "luggage"
          ? ["Code", "Name", "Office Price", "Rule"]
          : ["Code", "Name", "Version", "Rule"];

    const tableRows = slotItems.map((item) => {
      if (slot === "rider") {
        const t = item.traits[0] ?? "plain";
        return [
          { text: item.id, href: `/item/${item.id}`, tone: "accent" as const },
          { text: item.name, href: `/item/${item.id}` },
          { text: TRAIT_LABELS[t] ?? t, href: `/wiki/${traitArticleSlug(t)}` },
          { text: item.price !== null ? formatMoney(item.price) : "Free start pool" },
          { text: item.rule },
        ];
      }
      if (slot === "part" || slot === "event" || slot === "rule" || slot === "luggage") {
        return [
          { text: item.id, href: `/item/${item.id}`, tone: "accent" as const },
          { text: item.name, href: `/item/${item.id}` },
          {
            text: item.price !== null ? formatMoney(item.price) : "Free",
            tone: item.price !== null ? ("good" as const) : ("muted" as const),
          },
          { text: item.rule },
        ];
      }
      return [
        { text: item.id, href: `/item/${item.id}`, tone: "accent" as const },
        { text: item.name, href: `/item/${item.id}` },
        { text: `v${item.version}` },
        { text: item.rule },
      ];
    });

    return {
      slug: SLOT_ARTICLE_SLUGS[slot],
      title: info.title,
      shortTitle: info.shortTitle,
      category: "catalogue",
      badge: `${slotItems.length} live`,
      summary: info.summary,
      keywords: [slot, info.title.toLowerCase(), "slot", "catalogue", "items", ...info.keywords],
      icon: info.icon,
      infoboxTitle: `${SLOT_LABELS[slot]} Slot`,
      infoboxRows: [
        { label: "Live items", value: `${slotItems.length}`, href: `/wiki?slot=${slot}` },
        { label: "How obtained", value: info.howAcquired },
        { label: "Run cap", value: info.runCap, href: "/wiki/limits-and-caps" },
        { label: "Filter register", value: `View all ${slotItems.length} in Register`, href: `/wiki?slot=${slot}` },
      ],
      quickLink: info.quickLink,
      sections: [
        {
          id: "overview",
          heading: "How this slot works",
          paragraphs: info.overview,
        },
        {
          id: "entries",
          heading: `All ${info.title.toLowerCase()} (${slotItems.length})`,
          table: {
            headers: tableHeaders,
            rows: tableRows,
          },
        },
      ],
      relatedItems: slotItems.map((item) => ({ item, effect: item.rule })),
      relatedSlugs: [
        "shifts-and-runs",
        "the-office",
        "front-desk-guide",
        ...SLOT_ORDER.filter((s) => s !== slot).map((s) => SLOT_ARTICLE_SLUGS[s]),
      ],
      slotId: slot,
    };
  });
}

// ---------------------------------------------------------------- core mechanics & attribute articles

function buildCoreArticles(): WikiArticle[] {
  const stdGlide = glideFloors(tuning.lift.speed, tuning.lift.coast);
  const heavyGlide = glideFloors(tuning.lift.speed, presetVal("heavy", "coast"));
  const nimbleGlide = glideFloors(tuning.lift.speed, presetVal("nimble", "coast"));
  const turboSpeed = tuning.lift.speed * (itemsById.F22?.change["lift.speed"] ?? 1.4);
  const turboCoast = tuning.lift.coast * (itemsById.F22?.change["lift.coast"] ?? 0.9);
  const turboGlide = glideFloors(turboSpeed, turboCoast);

  const limitsRows = [
    ...Object.entries(limits.times).map(([key, [lo, hi]]) => {
      const info = formatChangeEntry(key, 1);
      const isCardOnly = limits.card_only.includes(key);
      return [
        { text: info.label, href: CHANGE_KEY_ARTICLES[key] ? `/wiki/${CHANGE_KEY_ARTICLES[key]}` : undefined },
        { text: key, tone: "muted" as const },
        { text: `×${lo} to ×${hi}`, tone: "accent" as const },
        { text: isCardOnly ? "Whole shift only" : "Whole shift or timed" },
      ];
    }),
    ...Object.entries(limits.plus).map(([key, [lo, hi]]) => {
      const info = formatChangeEntry(key, 0);
      const isCardOnly = limits.card_only.includes(key);
      return [
        { text: info.label, href: CHANGE_KEY_ARTICLES[key] ? `/wiki/${CHANGE_KEY_ARTICLES[key]}` : undefined },
        { text: key, tone: "muted" as const },
        { text: `${lo >= 0 ? "+" : ""}${lo} to +${hi} (flat)`, tone: "good" as const },
        { text: isCardOnly ? "Whole shift only" : "Whole shift or timed" },
      ];
    }),
  ];

  const mixEntries = Object.entries(tuning.riders.mix);
  const mixSum = mixEntries.reduce((acc, [, v]) => acc + v, 0);
  const plainRemainder = Math.max(0.1, 1 - mixSum);

  return [
    // ======================= BASICS =======================
    {
      slug: "controls",
      title: "Controls",
      shortTitle: "Controls",
      category: "basics",
      badge: "1-axis",
      summary: "Single-axis lift driving on keyboard and phone, pausing, and driving off to refuse guests.",
      keywords: ["controls", "keyboard", "touch", "mobile", "phone", "arrow", "wasd", "pause", "refuse", "input"],
      icon: { kind: "symbol", symbol: "controls", color: "#ffcf65" },
      infoboxTitle: "Controls Reference",
      infoboxRows: [
        { label: "Drive up", value: "Hold ↑ or W (Phone: upper half)" },
        { label: "Drive down", value: "Hold ↓ or S (Phone: lower half)" },
        { label: "Coast to stop", value: "Release early", href: "/wiki/coasting" },
        { label: "Pause / Inspect", value: "Esc or P" },
        { label: "Phone layout", value: "Landscape orientation" },
        { label: "Title doors", value: "Press any key (unlocks audio)" },
      ],
      quickLink: { href: "/training", label: "Practice in Training Shaft" },
      sections: [
        {
          id: "driving",
          heading: "One-control driving",
          paragraphs: [
            "Floor by Request uses a single vertical control. Holding Up or Down accelerates the cab; holding the opposite direction brakes aggressively; releasing lets the cab glide to a stop on its own momentum.",
            "Every stop within ±3 px of a floor line snaps the doors open fast and earns a perfect bonus. Stopping farther off makes the cab creep into alignment automatically — it never gets stuck between floors.",
          ],
          bullets: [
            { lead: "Desktop", text: "Hold ↑ / ↓ or W / S to drive. Press Esc or P to pause and inspect every floor, rider, and active rule in the tower." },
            { lead: "Phone", text: "Rotate to landscape for the full tower cutaway. Hold the upper half of the screen to go up, or the lower half to go down." },
            { lead: "Refusing riders", text: "Drive away while doors are opening or before the 0.35 s boarding step finishes to leave unwanted guests (like Robbers or Sweaty riders) on the landing.", href: "/wiki/doors-and-boarding", linkLabel: "Doors & Boarding" },
          ],
        },
        {
          id: "flipped",
          heading: "Control reversals",
          paragraphs: [
            "During the Upside Down (F26) event, Up and Down swap for 7 s every 22 s (counted down on the car roof sign). Holding Up drives downward and holding Down drives upward, while perfect stops pay 4× ($8 instead of $2).",
          ],
        },
      ],
      relatedItems: itemsByIdsWithNotes([
        ["F26", "Swaps Up and Down for 7 s every 22 s; perfect stops pay $8 while inverted."],
        ["F33", "Smooth Boarding ensures anyone already across the door stays aboard when you pull away."],
      ]),
      relatedSlugs: ["coasting", "perfect-stops", "doors-and-boarding", "handling-and-assists", "hud-and-tags"],
    },
    {
      slug: "hud-and-tags",
      title: "Rider Tags & HUD",
      shortTitle: "Tags & HUD",
      category: "basics",
      badge: "UI guide",
      summary: "How to read waiting tags, patience bars, trait icons, the left Call Panel, and floating stop popups.",
      keywords: ["hud", "ui", "tag", "tags", "number", "stripe", "bar", "popup", "inspector", "call panel", "screen"],
      icon: { kind: "symbol", symbol: "hud", color: "#4fb0dc" },
      infoboxTitle: "Interface Anatomy",
      infoboxRows: [
        { label: "Top HUD", value: "TIPS, SHIFT clock, SWEEP + direction" },
        { label: "Tag top stripe", value: "Trait colour + 9×9 icon", href: "/wiki/spoilt-and-clashes" },
        { label: "Tag number", value: "Target floor (1 to 11, or ? during F27)" },
        { label: "Tag bottom bar", value: "Remaining patience / Rush timer", href: "/wiki/patience" },
        { label: "Game resolution", value: "640×360 px (integer scaled)" },
      ],
      quickLink: { href: "/guide?section=controls", label: "See Annotated Screenshot" },
      sections: [
        {
          id: "tag",
          heading: "Reading a rider's tag",
          paragraphs: [
            "Every waiting guest displays a compact tag above their head showing everything you need at a glance before opening the doors:",
          ],
          bullets: [
            { lead: "Top colour bar & icon", text: "Identifies the guest's trait (orange bolt = Rush, green sweat = Sweaty, purple star = VIP, blue glass = Fragile, pink bubble = Chatty, dark mask = Robber, white = Plain). Special riders like Inspector (F18) and Lost Tourist (F19) show their own sign icons.", href: "/wiki/spoilt-and-clashes", linkLabel: "All Traits" },
            { lead: "Big number", text: "The floor number the guest wants to reach (counted from Floor 1 = Lobby). Turns into '?' during Secret Floors (F27)." },
            { lead: "Bottom bar", text: "Shows remaining queue patience (drains from 16 s down to 0). Once a Rush rider boards, watch their hurry share before the 14 s window closes.", href: "/wiki/patience", linkLabel: "Patience" },
          ],
        },
        {
          id: "popups",
          heading: "Floating popups & HUD counters",
          table: {
            headers: ["Indicator", "Meaning"],
            rows: [
              [{ text: "TIPS", tone: "good" }, { text: "Current shift earnings vs the shift target (e.g. $65 / $80)." }],
              [{ text: "SHIFT", tone: "accent" }, { text: "Countdown timer remaining in the 75 s shift." }],
              [{ text: "SWEEP ×N up/down", tone: "accent" }, { text: "Current same-direction delivery streak and active travel direction.", href: "/wiki/sweep" }],
              [{ text: "PERFECT", tone: "good" }, { text: "Landed within ±3 px (+$2 on service, 0.12 s fast doors).", href: "/wiki/perfect-stops" }],
              [{ text: "N.N px high / low", tone: "muted" }, { text: "Missed the perfect window; cab creeps level and opens in 0.60 s." }],
              [{ text: "spoilt!", tone: "bad" }, { text: "A trait clash occurred inside the car, cutting that rider's fare.", href: "/wiki/spoilt-and-clashes" }],
              [{ text: "sweep lost", tone: "bad" }, { text: "Doors opened in the opposite direction, resetting Sweep to 0.", href: "/wiki/sweep" }],
            ],
          },
        },
      ],
      relatedItems: itemsByIdsWithNotes([
        ["F27", "Hides destination numbers as '?' for 8 s every 22 s, paying +$3 per memory delivery."],
        ["F18", "Shows a custom Inspector sign icon on a Plain-trait tag."],
        ["F19", "Shows a custom Tourist sign icon and changes her floor number once the lift moves."],
      ]),
      relatedSlugs: ["controls", "patience", "sweep", "perfect-stops", "spoilt-and-clashes"],
    },
    {
      slug: "handling-and-assists",
      title: "Handling & Assists",
      shortTitle: "Handling",
      category: "basics",
      badge: "3 presets",
      summary: "Heavy, Standard, and Nimble lift presets plus the Stop Marker and Stop Assist toggles in Settings.",
      keywords: ["handling", "preset", "presets", "heavy", "standard", "nimble", "assist", "catch", "marker", "settings", "options"],
      icon: { kind: "symbol", symbol: "sliders", color: "#7be08a" },
      infoboxTitle: "Settings Switches",
      infoboxRows: [
        { label: "Default preset", value: "Standard" },
        { label: "Presets", value: "Heavy · Standard · Nimble" },
        { label: "Stop Marker", value: "Off by default (shows coast landing)" },
        { label: "Help with stopping", value: `Off by default (+${tuning.stop.catch_switch_px} px catch)`, href: "/wiki/perfect-stops" },
        { label: "Audio defaults", value: "Effects 75% · Music 50% (25% steps)" },
      ],
      quickLink: { href: "/training", label: "Test Presets in Training Shaft" },
      sections: [
        {
          id: "presets",
          heading: "The 3 handling presets",
          paragraphs: [
            `All three presets share the same top speed (${tuning.lift.speed} floors/s), overrun (${tuning.lift.overrun} fl), and perfect window (±${tuning.stop.perfect_px} px). Only acceleration, coast drag, and reverse braking change:`,
          ],
          table: {
            headers: ["Preset", "Accel", "Coast", "Brake", "Full-speed glide"],
            rows: [
              [
                { text: "Heavy", tone: "accent" },
                { text: `${presetVal("heavy", "accel")} fl/s²` },
                { text: `${presetVal("heavy", "coast")} fl/s²` },
                { text: `${presetVal("heavy", "brake")} fl/s²` },
                { text: `${heavyGlide.toFixed(2)} fl (${Math.round(heavyGlide * tuning.floor_px)} px)` },
              ],
              [
                { text: "Standard (default)", tone: "good" },
                { text: `${presetVal("standard", "accel")} fl/s²` },
                { text: `${presetVal("standard", "coast")} fl/s²` },
                { text: `${presetVal("standard", "brake")} fl/s²` },
                { text: `${stdGlide.toFixed(2)} fl (${Math.round(stdGlide * tuning.floor_px)} px)` },
              ],
              [
                { text: "Nimble", tone: "accent" },
                { text: `${presetVal("nimble", "accel")} fl/s²` },
                { text: `${presetVal("nimble", "coast")} fl/s²` },
                { text: `${presetVal("nimble", "brake")} fl/s²` },
                { text: `${nimbleGlide.toFixed(2)} fl (${Math.round(nimbleGlide * tuning.floor_px)} px)` },
              ],
            ],
          },
        },
        {
          id: "assists",
          heading: "Stopping assists",
          bullets: [
            { lead: "Show where the lift will stop (Stop Marker)", text: "Draws a live predicted landing indicator in the shaft showing lift.predicted_stop() — exactly where the car will settle if you release the key right now." },
            { lead: "Help with stopping (Catch)", text: `Adds +${tuning.stop.catch_switch_px} px to stop.catch_px (widening the accepted perfect window from ±${tuning.stop.perfect_px} px to ±${tuning.stop.perfect_px + tuning.stop.catch_switch_px} px) and smoothly adjusts coast deceleration within 0.5×–2.0× so near-miss glides land cleanly on the floor line.`, href: "/wiki/perfect-stops", linkLabel: "Perfect Stops" },
            { lead: "No score penalty", text: "Handling presets, Stop Marker, and Help with stopping are accessibility/feel options — none of them reduce fares or targets." },
          ],
        },
      ],
      relatedSlugs: ["coasting", "lift-speed", "perfect-stops", "controls", "save-codes"],
    },
    {
      slug: "save-codes",
      title: "Save Codes & Storage",
      shortTitle: "Save Codes",
      category: "basics",
      badge: "FBR1",
      summary: "How local browser saves work, what stats are stored, and how portable FBR1 save codes move progress across devices.",
      keywords: ["save", "saves", "save code", "fbr1", "export", "import", "safari", "browser", "storage", "backup"],
      icon: { kind: "symbol", symbol: "save", color: "#c5a3ff" },
      infoboxTitle: "Save Format",
      infoboxRows: [
        { label: "File / Folder", value: "user://save.json (FloorByRequest)" },
        { label: "Export prefix", value: "FBR1 + 6-char SHA-256 + Base64" },
        { label: "Tracked stats", value: "best, runs, wins, seen counts, settings" },
        { label: "Web export", value: "Downloads floor-by-request-save.txt" },
        { label: "Desktop export", value: "Copies code to clipboard" },
        { label: "Accounts / Servers", value: "None (100% local)" },
      ],
      quickLink: { href: "/guide?section=saves", label: "Shifts & Saves Quick Guide" },
      sections: [
        {
          id: "what-is-saved",
          heading: "What your save stores",
          paragraphs: [
            "Floor by Request has no accounts, logins, or remote servers. All progress stays on your own machine inside the FloorByRequest storage folder (with a .old backup kept alongside every write so a crash never wipes your save).",
            "Unknown keys from newer versions are preserved untouched if you ever load a save in an older build.",
          ],
          bullets: [
            { lead: "Records", text: "Best single-run total (best), total runs started (runs), total 5-shift victories (wins), and how many times you have seen each item ID (seen)." },
            { lead: "Settings", text: "Handling preset, sound effects volume, music volume, Stop Marker toggle, and Help with stopping toggle." },
          ],
        },
        {
          id: "portable-codes",
          heading: "Moving saves with FBR1 codes",
          paragraphs: [
            "Because Safari deletes embedded iframe storage when closed (and private browsing windows discard storage on exit), Settings includes built-in export and import:",
          ],
          bullets: [
            { lead: "Web build (itch.io)", text: "Export downloads floor-by-request-save.txt (since browser iframes often block clipboard access). Import opens a file picker for that .txt file." },
            { lead: "Desktop build", text: "Export copies the single-line FBR1 code straight to your clipboard; Import opens a text box where you paste it and press Enter." },
            { lead: "Integrity check", text: "Every code carries a 6-character SHA-256 checksum after FBR1. Whitespace, line breaks, and quotes are stripped automatically on import, and a damaged code leaves your existing save untouched." },
          ],
        },
      ],
      relatedSlugs: ["handling-and-assists", "shifts-and-runs", "front-desk-guide"],
    },

    // ======================= LIFT ATTRIBUTES & PHYSICS =======================
    {
      slug: "lift-speed",
      title: "Lift Speed, Acceleration & Braking",
      shortTitle: "Lift Speed",
      category: "attributes",
      badge: `${tuning.lift.speed} fl/s`,
      summary: "Top vertical speed, pull-away acceleration, reverse braking force, and hard clamping limits.",
      keywords: ["speed", "velocity", "acceleration", "accel", "brake", "braking", "lift.speed", "lift.accel", "lift.brake", "turbo", "fast", "slow"],
      icon: { kind: "strip", src: "/assets/made/strips/turbo.png", frame: [29, 84], first: 2, sheetWidth: 174, sheetHeight: 84 },
      infoboxTitle: "Movement Attributes",
      infoboxRows: [
        { label: "Top speed", value: `${tuning.lift.speed} fl/s (${Math.round(tuning.lift.speed * tuning.floor_px * 10) / 10} px/s)` },
        { label: "Acceleration", value: `${tuning.lift.accel} fl/s² (Standard)` },
        { label: "Reverse brake", value: `${tuning.lift.brake} fl/s² (Standard)` },
        { label: "Floor height", value: `${tuning.floor_px} px per floor` },
        { label: "Simulation tick", value: `${Math.round(1 / tuning.tick)} Hz (fixed)` },
        { label: "Speed limit", value: fmtLimit("lift.speed"), href: "/wiki/limits-and-caps" },
        { label: "Accel / Brake limit", value: fmtLimit("lift.accel"), href: "/wiki/limits-and-caps" },
      ],
      quickLink: { href: "/training", label: "Feel Speed in Training Shaft" },
      sections: [
        {
          id: "mechanics",
          heading: "How the cab accelerates & brakes",
          paragraphs: [
            `The simulation steps at a fixed ${Math.round(1 / tuning.tick)} Hz using trapezoidal integration: position advances by the average of velocity before and after each tick. That makes motion identical on 60 Hz, 120 Hz, and 144 Hz monitors.`,
            "When you hold the same direction as your travel, velocity ramps toward top speed at lift.accel. When you hold the opposite direction, velocity drops toward 0 at the stronger lift.brake rate before reversing.",
          ],
          table: {
            headers: ["Attribute key", "Default (Standard)", "Allowed multiplier range", "Role"],
            rows: [
              [{ text: "lift.speed", tone: "accent" }, { text: `${tuning.lift.speed} fl/s` }, { text: fmtLimit("lift.speed") }, { text: "Maximum cruise speed in floors per second." }],
              [{ text: "lift.accel", tone: "accent" }, { text: `${tuning.lift.accel} fl/s²` }, { text: fmtLimit("lift.accel") }, { text: "How fast the cab pulls away from rest or reaches top speed." }],
              [{ text: "lift.brake", tone: "accent" }, { text: `${tuning.lift.brake} fl/s²` }, { text: fmtLimit("lift.brake") }, { text: "Active counter-thrust when holding the opposite direction." }],
            ],
          },
        },
        {
          id: "turbo-math",
          heading: "Why speed changes your braking point",
          paragraphs: [
            "Because coasting distance scales with velocity SQUARED (v² / 2·coast), increasing speed by +40% (such as with Turbo F22) nearly doubles your stopping distance — and Turbo also lowers coast drag by 10%, pushing full-speed glide from 0.49 floors to 1.07 floors.",
          ],
        },
      ],
      relatedItems: itemsWithChangeKeys(["lift.speed", "lift.accel", "lift.brake"]),
      relatedSlugs: ["coasting", "handling-and-assists", "perfect-stops", "parts", "limits-and-caps"],
    },
    {
      slug: "coasting",
      title: "Coasting, Overrun & Creep",
      shortTitle: "Coasting",
      category: "attributes",
      badge: `${stdGlide.toFixed(2)} fl`,
      summary: "The glide physics when you let go, shaft end overruns, and automatic creeping after a missed stop.",
      keywords: ["coast", "coasting", "glide", "momentum", "inertia", "overrun", "creep", "bump", "lift.coast", "stopping distance"],
      icon: { kind: "symbol", symbol: "coast", color: "#7be08a" },
      infoboxTitle: "Glide & Creep Stats",
      infoboxRows: [
        { label: "Coast drag", value: `${tuning.lift.coast} fl/s² (Standard)` },
        { label: "Full-speed glide", value: `${stdGlide.toFixed(2)} fl (${Math.round(stdGlide * tuning.floor_px)} px)` },
        { label: "Shaft overrun", value: `±${tuning.lift.overrun} fl (${(tuning.lift.overrun * tuning.floor_px).toFixed(1)} px)` },
        { label: "Creep max speed", value: `${tuning.lift.creep} fl/s` },
        { label: "Creep accel", value: `${tuning.lift.creep_accel} fl/s²` },
        { label: "Coast limit", value: fmtLimit("lift.coast"), href: "/wiki/limits-and-caps" },
      ],
      quickLink: { href: "/training", label: "Practice Coasting Live" },
      sections: [
        {
          id: "formula",
          heading: "Exact coasting formula",
          paragraphs: [
            "Releasing Up/Down decelerates the cab at lift.coast until velocity reaches 0. The final sub-tick step uses the exact kinematic distance so the cab never overshoots zero velocity.",
          ],
          formula: {
            label: "Predicted rest floor (lift.gd:coast_stop)",
            expression: "rest_floor = pos + sign(vel) × vel² / (2 × coast)",
            note: "Lower coast values mean a LONGER glide. With Help with stopping on, drag flexes between 0.5× and 2.0× coast inside the catch band.",
          },
          table: {
            headers: ["Setup", "Top speed", "Coast drag", "Full-speed glide"],
            rows: [
              [{ text: "Nimble preset" }, { text: `${tuning.lift.speed} fl/s` }, { text: `${presetVal("nimble", "coast")} fl/s²` }, { text: `${nimbleGlide.toFixed(2)} fl (${Math.round(nimbleGlide * tuning.floor_px)} px)` }],
              [{ text: "Standard preset", tone: "good" }, { text: `${tuning.lift.speed} fl/s` }, { text: `${tuning.lift.coast} fl/s²` }, { text: `${stdGlide.toFixed(2)} fl (${Math.round(stdGlide * tuning.floor_px)} px)` }],
              [{ text: "Heavy preset" }, { text: `${tuning.lift.speed} fl/s` }, { text: `${presetVal("heavy", "coast")} fl/s²` }, { text: `${heavyGlide.toFixed(2)} fl (${Math.round(heavyGlide * tuning.floor_px)} px)` }],
              [{ text: "Standard + Turbo (F22)", tone: "accent", href: "/item/F22" }, { text: `${turboSpeed.toFixed(2)} fl/s` }, { text: `${turboCoast.toFixed(2)} fl/s²` }, { text: `${turboGlide.toFixed(2)} fl (${Math.round(turboGlide * tuning.floor_px)} px)` }],
            ],
          },
        },
        {
          id: "overrun-creep",
          heading: "Shaft overruns & post-miss creeping",
          bullets: [
            { lead: "Overrun buffers (±0.2 fl)", text: `The shaft extends ${(tuning.lift.overrun * tuning.floor_px).toFixed(1)} px below Floor 1 and above the top floor. Slamming into the ends emits a bump and stops the cab off-level — so the bottom and top floors never give free perfect stops.` },
            { lead: "Automatic creep", text: `Whenever a stop misses the perfect band, the cab enters CREEPING state and rolls smoothly toward the nearest floor line (up to ${tuning.lift.creep} fl/s). You can interrupt CREEPING immediately by pressing Up or Down.` },
            { lead: "Proportional time cost", text: "A tiny 4 px miss creeps level almost instantly, while a 28 px miss wastes noticeable shift seconds before the slow 0.60 s doors even begin to open." },
          ],
        },
      ],
      relatedItems: itemsWithChangeKeys(["lift.coast", "lift.speed"]),
      relatedSlugs: ["lift-speed", "perfect-stops", "handling-and-assists", "doors-and-boarding"],
    },
    {
      slug: "perfect-stops",
      title: "Perfect Stops",
      shortTitle: "Perfect Stops",
      category: "attributes",
      badge: `±${tuning.stop.perfect_px} px`,
      summary: "The ±3 px precision band, fast 0.12 s doors, +$2 service bonus, anti-nudge rule, and catch assist.",
      keywords: ["perfect", "perfect stop", "3px", "window", "catch", "miss", "again", "snap", "bonus", "tip jar", "stop.perfect_px", "pay.perfect"],
      icon: { kind: "symbol", symbol: "target", color: "#7be08a" },
      infoboxTitle: "Perfect Stop Specs",
      infoboxRows: [
        { label: "Perfect band", value: `±${tuning.stop.perfect_px.toFixed(1)} px` },
        { label: "With Catch assist", value: `±${(tuning.stop.perfect_px + tuning.stop.catch_switch_px).toFixed(1)} px`, href: "/wiki/handling-and-assists" },
        { label: "Door open time", value: `${tuning.doors.snap} s (vs ${tuning.doors.open} s miss)`, href: "/wiki/doors-and-boarding" },
        { label: "Cash bonus", value: `+${formatMoney(tuning.pay.perfect)} (when serving)`, href: "/wiki/fares-and-tips" },
        { label: "Window limit", value: fmtLimit("stop.perfect_px"), href: "/wiki/limits-and-caps" },
        { label: "Bonus limit", value: fmtLimit("pay.perfect"), href: "/wiki/limits-and-caps" },
      ],
      quickLink: { href: "/training", label: "Practice ±3 px Stops" },
      sections: [
        {
          id: "rules",
          heading: "Exact judgment rules",
          paragraphs: [
            `The moment the cab comes to rest (dir == 0 and vel == 0), the lift measures its distance to the nearest floor line in pixels: miss_px = (pos - line) × ${tuning.floor_px}.`,
          ],
          formula: {
            label: "Perfect stop condition (lift.gd:_rest)",
            expression: "perfect = (|miss_px| <= perfect_px + catch_px) AND (not again)",
            note: "On a perfect stop, the cab snaps cleanly to the line with zero creep and opens doors in 0.12 s.",
          },
          bullets: [
            { lead: "Judged once per visit (no nudging)", text: "Each visit to a floor line is graded only on its FIRST rest. If you miss by 6 px and tap the cab back onto the line without leaving that floor's nearest-line zone, the second stop is marked 'again' and can never be perfect." },
            { lead: "Must serve somebody for +$2", text: `The base +${formatMoney(tuning.pay.perfect)} perfect-stop bonus is stored as pending when you land and paid ONCE as soon as at least one rider gets out or boards. Empty perfect stops never print infinite money.` },
            { lead: "Massive time saving", text: `Besides the +${formatMoney(tuning.pay.perfect)} bonus, avoiding creep + saving ${(tuning.doors.open - tuning.doors.snap).toFixed(2)} s on every door opening adds up to 8–12 extra seconds of deliveries per 75 s shift.` },
          ],
        },
        {
          id: "synergies",
          heading: "Items that reward or punish stop accuracy",
          paragraphs: [
            "Several floors, riders, parts, and events hook directly into on_stop(at, perfect, miss) — multiplying the payoff of clean driving:",
          ],
        },
      ],
      relatedItems: itemsByIdsWithNotes([
        ["F03", "Museum: +$4 extra on a perfect stop if somebody boards or leaves."],
        ["F09", "TV Studio: +$5 applause on a perfect stop that boards or delivers a VIP."],
        ["F14", "Film Star: +$3 promised bonus on a perfect stop at her destination (when unspoilt)."],
        ["F18", "Inspector: marks each floor once aboard — +$5 on a perfect stop, -$2 on a miss."],
        ["F23", "Tip Jar: +$2 on every perfect stop; wobbles above 7 px miss and breaks for the shift above 12 px."],
        ["F26", "Upside Down: multiplies pay.perfect ×4 ($8 instead of $2) while controls are flipped."],
        ["F31", "Christmas Lift: replaces perfect-stop confetti with festive snow."],
      ]),
      relatedSlugs: ["coasting", "doors-and-boarding", "handling-and-assists", "fares-and-tips"],
    },
    {
      slug: "doors-and-boarding",
      title: "Doors, Boarding & Refusing Riders",
      shortTitle: "Doors & Boarding",
      category: "attributes",
      badge: `${tuning.riders.step} s / rider`,
      summary: "Lift state machine, door open/close timings, boarding cadence, and how to refuse unwanted guests.",
      keywords: ["doors", "door", "boarding", "board", "step", "refuse", "skip", "close", "open", "snap", "doors.open", "doors.snap", "doors.close", "riders.step"],
      icon: { kind: "symbol", symbol: "doors", color: "#ffcf65" },
      infoboxTitle: "Door & Boarding Timings",
      infoboxRows: [
        { label: "Perfect door open", value: `${tuning.doors.snap} s` },
        { label: "Missed door open", value: `${tuning.doors.open} s` },
        { label: "Door close time", value: `${tuning.doors.close} s` },
        { label: "Boarding per rider", value: `${tuning.riders.step} s` },
        { label: "Disembarkation", value: "Instant when doors hit OPEN" },
        { label: "Step limit", value: fmtLimit("riders.step"), href: "/wiki/limits-and-caps" },
        { label: "Door open limit", value: fmtLimit("doors.open"), href: "/wiki/limits-and-caps" },
      ],
      quickLink: { href: "/training", label: "Test Door Timing" },
      sections: [
        {
          id: "states",
          heading: "The 5 lift states & door cycle",
          table: {
            headers: ["State", "Duration / Rule", "Can you interrupt?"],
            rows: [
              [{ text: "MOVING", tone: "accent" }, { text: "Driving or coasting between floors." }, { text: "Hold Up/Down anytime." }],
              [{ text: "CREEPING", tone: "muted" }, { text: "Auto-leveling after a missed stop." }, { text: "Yes — pressing Up/Down resumes MOVING." }],
              [{ text: "OPENING", tone: "accent" }, { text: `${tuning.doors.snap} s (perfect) or ${tuning.doors.open} s (miss).` }, { text: "Yes — holding Up/Down shuts doors early." }],
              [{ text: "OPEN", tone: "good" }, { text: `Deliveries exit instantly; waiting riders board one every ${tuning.riders.step} s.` }, { text: "Yes — drive off anytime to refuse remaining queue." }],
              [{ text: "CLOSING", tone: "muted" }, { text: `${tuning.doors.close} s before departing.` }, { text: "Yes — releasing reopens the doors." }],
            ],
          },
        },
        {
          id: "refusing",
          heading: "How refusing riders works",
          bullets: [
            { lead: "Order of events on arrival", text: "As soon as doors reach fully OPEN, floor hooks run (e.g. Jail arrests Robbers, Hospital mends spoilt rides), then all passengers whose destination matches this floor exit immediately and pay their fares. Only AFTER exits does the front waiting rider start the 0.35 s boarding step." },
            { lead: "Clean refusal", text: "If you see a Robber, Sweaty Jogger, or VIP co-rider at the front of the queue, start holding Up or Down right after your deliveries exit (before 0.35 s passes). The boarding progress resets to 0 and the cab leaves without taking them." },
            { lead: "Patience pause while stepping in", text: "While the front rider is actively stepping into the open cab, their queue patience pauses so they never time out mid-step." },
            { lead: "Anti-cheese door rule", text: "Tapping Up/Down during a slow 0.60 s opening does NOT upgrade it into a fast 0.12 s snap — once a miss sets slow opening, releasing resumes slow opening." },
          ],
        },
      ],
      relatedItems: itemsByIdsWithNotes([
        ["F11", "Grocery: doubles riders.step (×2 -> 0.70 s/rider) while parked at Grocery; pays +$4 on board."],
        ["F12", "Courier: halves riders.step (×0.5 -> 0.175 s/rider) for everyone while riding aboard."],
        ["F25", "Power Cut: slows doors.open ×2.5 (1.50 s) during 8 s blackouts, paying ×1.5 fares."],
        ["F33", "Smooth Boarding: guarantees riders who crossed the threshold stay aboard when leaving."],
      ]),
      relatedSlugs: ["perfect-stops", "controls", "car-capacity", "patience"],
    },
    {
      slug: "car-capacity",
      title: "Car Capacity",
      shortTitle: "Car Capacity",
      category: "attributes",
      badge: `${tuning.riders.capacity} seats`,
      summary: "Maximum simultaneous passengers in the lift car, hard caps, and full-car boarding behaviour.",
      keywords: ["capacity", "seats", "places", "slots", "full", "riders.capacity", "fifth place", "4", "5"],
      icon: { kind: "strip", src: "/assets/made/strips/fifth_place.png", frame: [24, 74], first: 5, sheetWidth: 144, sheetHeight: 74 },
      infoboxTitle: "Car Capacity Specs",
      infoboxRows: [
        { label: "Default seats", value: `${tuning.riders.capacity} riders` },
        { label: "Allowed modifier", value: fmtLimit("riders.capacity"), href: "/wiki/limits-and-caps" },
        { label: "Hard seat range", value: `${tuning.riders.capacity + limits.plus["riders.capacity"][0]} to ${tuning.riders.capacity + limits.plus["riders.capacity"][1]} riders` },
        { label: "Change timing", value: "Whole shift only (card_only)" },
      ],
      quickLink: { href: "/clash", label: "Try 4 vs 5 Seats in Clash Lab" },
      sections: [
        {
          id: "how-it-works",
          heading: "How seats work",
          paragraphs: [
            `By default the wooden lift car holds ${tuning.riders.capacity} riders at once. When all seats are occupied, opening doors at a floor still lets matching passengers exit — freeing seats immediately for the waiting queue to board — but if nobody exits, waiting guests stay on the landing.`,
            "Capacity can only be modified for a whole shift (listed under card_only in core/limits.json) and is capped at -1 to +2 relative to default (3 to 6 seats total).",
          ],
          bullets: [
            { lead: "Bigger Sweep chains", text: "An extra seat lets you pick up one more rider heading the same way before turning around, extending your +$5 Sweep streak." },
            { lead: "Huge Chatty stacks", text: "With 4 seats, a full Chatty load earns 4 × ($3 + 3 × $5) = $72. With Fifth Place (F24), 5 Chatty riders earn 5 × ($3 + 4 × $5) = $115 before Sweep or Gossip bonuses!" },
            { lead: "Zero benefit for VIPs", text: "VIPs always require an empty lift regardless of capacity — unless Cat Basket (F21) is aboard." },
          ],
        },
      ],
      relatedItems: itemsWithChangeKeys(["riders.capacity"]),
      relatedSlugs: ["doors-and-boarding", "sweep", "trait-chatty", "parts", "limits-and-caps"],
    },

    // ======================= SCORING, PATIENCE & ECONOMY =======================
    {
      slug: "fares-and-tips",
      title: "Fares & Tips",
      shortTitle: "Fares & Tips",
      category: "economy",
      badge: "Formula",
      summary: "Exact delivery fare equation, promised tips vs instant tips, speed decay, and fare multipliers.",
      keywords: ["fare", "fares", "tip", "tips", "money", "pay", "gold", "cash", "score", "formula", "pay.factor", "speed bonus", "promised", "multiplier"],
      icon: { kind: "symbol", symbol: "coins", color: "#7be08a" },
      infoboxTitle: "Economy Defaults",
      infoboxRows: [
        { label: "Fare multiplier", value: `×${tuning.pay.factor.toFixed(2)} (pay.factor)` },
        { label: "Perfect stop", value: `+${formatMoney(tuning.pay.perfect)}`, href: "/wiki/perfect-stops" },
        { label: "Max Sweep bonus", value: `+${formatMoney(tuning.pay.sweep_max)} / delivery`, href: "/wiki/sweep" },
        { label: "Plain speed span", value: `${tuning.pay.speed_span} s` },
        { label: "Bought event bonus", value: `×${tuning.run.bought_event_pay} (+15% fares)`, href: "/wiki/the-office" },
        { label: "Multiplier limit", value: fmtLimit("pay.factor"), href: "/wiki/limits-and-caps" },
      ],
      quickLink: { href: "/guide?section=scoring", label: "See Worked Fare Example" },
      sections: [
        {
          id: "formula",
          heading: "Exact delivery payout formula",
          paragraphs: [
            "Every time a rider steps out at their destination floor, the simulation computes their fare in two steps (shift.gd:_leave):",
          ],
          formula: {
            label: "Delivery fare (shift.gd:_leave)",
            expression: "raw = trait_pay(rider, waited) + min(sweep - 1, sweep_max) + promised\npaid = round(raw × pay.factor)  if raw > 0  else  raw",
            note: "Notice the safety rule: pay.factor ONLY multiplies POSITIVE fares. Negative spoilt penalties (-$4) are never worsened by Night Shift or Power Cut!",
          },
          bullets: [
            { lead: "1. trait_pay(rider, waited)", text: "If spoilt, returns trait.spoilt. Else if Rush and waited >= 14 s, returns $0. Else returns base pay + melted speed bonus (for Plain: max(0, round(3 × (1 - waited / 40)))) + friend bonus (for Chatty: $5 × peak friends met)." },
            { lead: "2. Sweep bonus", text: "Sweep increments BEFORE paying the rider, so the 1st delivery gets +$0, 2nd +$1, 3rd +$2, up to +$5 (pay.sweep_max).", href: "/wiki/sweep", linkLabel: "Sweep Combo" },
            { lead: "3. Promised tips (r.promised)", text: "Attached to a rider by floors, luggage, or rider scripts (Gym +$3, Haunted Library +$3, Grocery +$4, Film Star +$3, Collector +$3, Gossip +$1/2s, Robber +$5, Lost Tourist +$9, Egg +$12). Clamped to ±$15 per rider." },
            { lead: "4. Instant tips (api.tip)", text: "Paid immediately outside delivery fares (Perfect stop +$2, Museum +$4, TV Studio +$5, Jail +$12, Hospital -$5, Robber -$3/2s, Inspector +$5/-$2, Tip Jar +$2, Secret Floors +$3). Instant tips are NOT multiplied by pay.factor and cap at ±$20/call and ±$80/item/shift." },
          ],
        },
        {
          id: "traits-summary",
          heading: "Base fare comparison by trait",
          table: {
            headers: ["Trait", "Base fare", "Special bonus", "If spoilt"],
            rows: Object.entries(traits.traits).map(([id, def]) => [
              { text: TRAIT_LABELS[id] ?? id, href: `/wiki/${traitArticleSlug(id)}` },
              { text: formatMoney(def.pay), tone: "good" },
              {
                text:
                  def.speed_bonus
                    ? `Up to +${formatMoney(def.speed_bonus)} (${tuning.pay.speed_span} s decay)`
                    : def.within
                      ? `Must arrive within ${def.within} s (else ${formatMoney(def.late ?? 0)})`
                      : def.per_friend
                        ? `+${formatMoney(def.per_friend)} per other Chatty`
                        : "—",
              },
              { text: formatMoney(def.spoilt), tone: def.spoilt < 0 ? "bad" : "muted" },
            ]),
          },
        },
      ],
      relatedItems: mergeRelatedItems(
        itemsWithChangeKeys(["pay.factor", "pay.perfect", "pay.sweep_max"]),
        itemsByIdsWithNotes([
          ["F03", "Museum: +$4 instant tip on a useful perfect stop."],
          ["F04", "Gym: +$3 promised on Sweaty riders from Gym."],
          ["F05", "Haunted Library: +$3 promised on anyone boarding here."],
          ["F06", "Jail: +$12 instant reward per arrested Robber."],
          ["F09", "TV Studio: +$5 applause on a perfect stop for a VIP."],
          ["F11", "Grocery: +$4 promised on anyone boarding here."],
          ["F20", "Egg: +$12 promised once carried for 7 s."],
          ["F23", "Tip Jar: +$2 instant tip on every perfect stop until broken."],
          ["F25", "Power Cut: pay.factor ×1.5 during blackouts."],
          ["F27", "Secret Floors: +$3 instant tip per delivery while hidden."],
        ]),
      ),
      relatedSlugs: ["sweep", "perfect-stops", "spoilt-and-clashes", "give-up-penalty", "the-office"],
    },
    {
      slug: "sweep",
      title: "Sweep Combo",
      shortTitle: "Sweep Combo",
      category: "economy",
      badge: `+$0 → +$${tuning.pay.sweep_max}`,
      summary: "Consecutive same-direction deliveries that add up to +$5 per rider — and how turnbacks are judged.",
      keywords: ["sweep", "combo", "streak", "direction", "turnback", "turn back", "overshoot", "music room", "pay.sweep_max"],
      icon: { kind: "image", src: "/assets/made/props/music_sweep.png", alt: "Sweep combo note" },
      infoboxTitle: "Sweep Specs",
      infoboxRows: [
        { label: "Bonus progression", value: "+$0, +$1, +$2, +$3, +$4, +$5" },
        { label: "Cap per delivery", value: `+${formatMoney(tuning.pay.sweep_max)} (pay.sweep_max)` },
        { label: "Reset condition", value: "Opening doors in the opposite direction" },
        { label: "Overshoot safe?", value: "Yes! Reversing before doors open keeps Sweep" },
        { label: "Cap limit", value: fmtLimit("pay.sweep_max"), href: "/wiki/limits-and-caps" },
      ],
      quickLink: { href: "/floors", label: "Inspect Music Room (F08)" },
      sections: [
        {
          id: "how-sweep-works",
          heading: "How Sweep builds and pays",
          paragraphs: [
            "Every time a rider is delivered at their floor, your Sweep counter increases by 1 and adds min(sweep - 1, 5) to that rider's fare BEFORE pay.factor is applied.",
            "Delivering 3 riders at the same floor increments Sweep three times in a row — e.g. from 0 they pay +$0, +$1, and +$2, leaving you at Sweep 3 for the next floor up!",
          ],
          table: {
            headers: ["Delivery # in streak", "Added to fare", "Cumulative Sweep bonus"],
            rows: [
              [{ text: "1st delivery" }, { text: "+$0" }, { text: "$0" }],
              [{ text: "2nd delivery" }, { text: "+$1", tone: "good" }, { text: "$1" }],
              [{ text: "3rd delivery" }, { text: "+$2", tone: "good" }, { text: "$3" }],
              [{ text: "4th delivery" }, { text: "+$3", tone: "good" }, { text: "$6" }],
              [{ text: "5th delivery" }, { text: "+$4", tone: "good" }, { text: "$10" }],
              [{ text: "6th+ delivery", tone: "accent" }, { text: `+$${tuning.pay.sweep_max} (cap)`, tone: "good" }, { text: `+$${tuning.pay.sweep_max} every rider` }],
            ],
          },
        },
        {
          id: "turnback-rule",
          heading: "What actually resets Sweep (and what doesn't)",
          bullets: [
            { lead: "Measured between open doors", text: "Shift._turned() compares only the last two floors where the doors OPENED. If you overshoot Floor 5 while going up, brake back down, and open doors at Floor 5, your opened-door direction is still UP — Sweep is preserved!" },
            { lead: "Empty stops count for direction", text: "Opening doors at a lower floor (even just to pick someone up, with no delivery) reverses your direction and resets Sweep to 0." },
            { lead: "Rising floor chimes", text: "Each floor plays the next note of a pentatonic scale, so sweeping cleanly from Lobby to the top plays a rising melody.", href: "/wiki/audio-and-chimes", linkLabel: "Chimes & Audio" },
          ],
        },
      ],
      relatedItems: itemsByIdsWithNotes([
        ["F08", "Music Room: every stop adds +1 to Sweep even if nobody exits."],
        ["F24", "Fifth Place: extra seat lets you carry more riders along one upward/downward sweep."],
      ]),
      relatedSlugs: ["fares-and-tips", "car-capacity", "audio-and-chimes", "doors-and-boarding"],
    },
    {
      slug: "patience",
      title: "Patience",
      shortTitle: "Patience",
      category: "economy",
      badge: `${tuning.riders.patience} s`,
      summary: "How long guests wait on a landing before walking out, when it pauses, and every item that adds or drains patience.",
      keywords: ["patience", "wait", "waiting", "timer", "bar", "drain", "clock", "riders.patience", "riders.patience_rate", "stamina", "ice cream", "haunted library"],
      icon: { kind: "symbol", symbol: "clock", color: "#ffc84a" },
      infoboxTitle: "Patience Attribute",
      infoboxRows: [
        { label: "Base patience", value: `${tuning.riders.patience.toFixed(1)} s` },
        { label: "Drain rate", value: `×${tuning.riders.patience_rate.toFixed(1)} / s (while waiting)` },
        { label: "Once aboard", value: "Never drains (only Rush hurry clock runs)" },
        { label: "While stepping in", value: "Paused for the front rider" },
        { label: "On timeout", value: `${formatMoney(-tuning.riders.give_up_cost)} default`, href: "/wiki/give-up-penalty" },
        { label: "Duration limit", value: fmtLimit("riders.patience"), href: "/wiki/limits-and-caps" },
        { label: "Drain rate limit", value: fmtLimit("riders.patience_rate"), href: "/wiki/limits-and-caps" },
      ],
      quickLink: { href: "/wiki/give-up-penalty", label: "See Give-Up Penalty" },
      sections: [
        {
          id: "rules",
          heading: "How Patience works",
          paragraphs: [
            `Every waiting guest starts with ${tuning.riders.patience} seconds of patience (modified by shift rules and individual rider multipliers such as Jogger's ×0.5 or Robber's ×0.7).`,
            "Patience ONLY drains while a rider stands in a floor queue. The instant they begin stepping into an open lift — and for their entire ride inside the car — their patience stops draining completely.",
          ],
          bullets: [
            { lead: "No overflow, 0.5 s floor on deltas", text: "Items that restore patience (like Ice Cream Parlour +2 s) cap at a rider's full patience bar. Items that drain patience (like Haunted Library -4 s) never drop a waiting rider below 0.5 s instantaneously." },
            { lead: "Per-rider patience multipliers", text: "Individual rider cards may scale base patience between 0.5× and 2.0× (Jogger = 0.5× -> 8.0 s; Robber = 0.7× -> 11.2 s)." },
            { lead: "Distinct from Rush timer", text: "A Rush rider's 14 s hurry window keeps ticking inside the car (from spawn to delivery), whereas Patience only governs whether they walk out of the queue.", href: "/wiki/trait-rush", linkLabel: "Rush Trait" },
          ],
        },
        {
          id: "effective-times",
          heading: "Effective wait times under House Rules & Events",
          table: {
            headers: ["Modifier", "Ordinary guest", "Robber (×0.7)", "Jogger (×0.5)"],
            rows: [
              [{ text: "Default", tone: "accent" }, { text: `${tuning.riders.patience.toFixed(1)} s` }, { text: `${(tuning.riders.patience * 0.7).toFixed(1)} s` }, { text: `${(tuning.riders.patience * 0.5).toFixed(1)} s` }],
              [{ text: "No Hurry (F29, ×2.0)", href: "/item/F29", tone: "good" }, { text: `${(tuning.riders.patience * 2).toFixed(1)} s` }, { text: `${(tuning.riders.patience * 2 * 0.7).toFixed(1)} s` }, { text: `${(tuning.riders.patience * 2 * 0.5).toFixed(1)} s` }],
              [{ text: "Happy Hour (F28, ×0.75)", href: "/item/F28" }, { text: `${(tuning.riders.patience * 0.75).toFixed(1)} s` }, { text: `${(tuning.riders.patience * 0.75 * 0.7).toFixed(1)} s` }, { text: `${(tuning.riders.patience * 0.75 * 0.5).toFixed(1)} s` }],
              [{ text: "Night Shift (F30, ×0.6)", href: "/item/F30", tone: "bad" }, { text: `${(tuning.riders.patience * 0.6).toFixed(1)} s` }, { text: `${(tuning.riders.patience * 0.6 * 0.7).toFixed(1)} s` }, { text: `${(tuning.riders.patience * 0.6 * 0.5).toFixed(1)} s` }],
            ],
          },
        },
      ],
      relatedItems: mergeRelatedItems(
        itemsWithChangeKeys(["riders.patience", "riders.patience_rate"]),
        itemsByIdsWithNotes([
          ["F02", "Ice Cream Parlour: stopping here restores +2 s patience to EVERY waiting guest on every floor."],
          ["F05", "Haunted Library: guests arriving here shiver and immediately lose 4 s of patience (compensated by +$3 fare)."],
          ["F13", "Jogger: 0.5× patience (8 s) — takes the stairs for free."],
          ["F17", "Robber: 0.7× patience (11.2 s) — walks away for free."],
        ]),
      ),
      relatedSlugs: ["give-up-penalty", "spawning-and-queues", "trait-rush", "house-rules", "doors-and-boarding"],
    },
    {
      slug: "give-up-penalty",
      title: "Give-Up Penalty",
      shortTitle: "Give-Up Cost",
      category: "economy",
      badge: formatMoney(-tuning.riders.give_up_cost),
      summary: "Tips lost when a waiting guest runs out of patience, which riders walk out for free, and how rules scale the fine.",
      keywords: ["give up", "walk out", "walkout", "penalty", "fine", "lost", "leave", "riders.give_up_cost", "free leave"],
      icon: { kind: "symbol", symbol: "walkout", color: "#eb5046" },
      infoboxTitle: "Walk-Out Specs",
      infoboxRows: [
        { label: "Standard penalty", value: formatMoney(-tuning.riders.give_up_cost) },
        { label: "Free walk-outs", value: "Jogger (F13), Robber (F17), Jail robbers" },
        { label: "No Hurry (F29)", value: "$0 for everybody", href: "/item/F29" },
        { label: "Night Shift (F30)", value: formatMoney(-Math.round(tuning.riders.give_up_cost * 1.5)), href: "/item/F30" },
        { label: "Penalty limit", value: fmtLimit("riders.give_up_cost"), href: "/wiki/limits-and-caps" },
      ],
      sections: [
        {
          id: "rules",
          heading: "How walk-out fines are calculated",
          paragraphs: [
            `When a waiting rider's patience hits 0, they leave the queue and deduct ${formatMoney(tuning.riders.give_up_cost)} from your shift tips by default.`,
            "If a house rule changes riders.give_up_cost, custom per-rider costs scale proportionally — and a rider whose give_up_cost is 0 (like Jogger or Robber) ALWAYS leaves for $0, even during Night Shift!",
          ],
          formula: {
            label: "Walk-out deduction (shift.gd:_cost_of)",
            expression: "cost = usual  if rider.give_up_cost < 0  else  round(rider.give_up_cost × usual / 6)",
            note: "Because 0 × anything = 0, Jogger and Robber always leave for free.",
          },
          bullets: [
            { lead: "Tactical ignoring", text: "Knowing who leaves for free is a major high-score skill: skip Joggers when you have Fragile/Rush guests aboard, and skip Robbers whenever Jail isn't in your tower." },
            { lead: "Jail-spawned plain robbers", text: "Even if F17 Robber isn't active in the run, Jail (F06) makes its own spawned robbers quietly sneak off right before their patience hits 0 so they never fine you." },
          ],
        },
      ],
      relatedItems: mergeRelatedItems(
        itemsWithChangeKeys(["riders.give_up_cost"]),
        itemsByIdsWithNotes([
          ["F13", "Jogger: give_up_cost = $0 — takes the stairs without penalty."],
          ["F17", "Robber: give_up_cost = $0 — leaving him behind is always free."],
          ["F06", "Jail: sneaks its own extra robbers away just before timeout so they never cost tips."],
        ]),
      ),
      relatedSlugs: ["patience", "fares-and-tips", "trait-sweaty", "trait-robber", "house-rules"],
    },
    {
      slug: "spawning-and-queues",
      title: "Guest Spawning & Queues",
      shortTitle: "Spawning",
      category: "economy",
      badge: `Every ${tuning.riders.every} s`,
      summary: "Arrival cadence, 45% Lobby weighting, queue caps, trait probabilities, crowding scaling, and luggage rolls.",
      keywords: ["spawn", "spawning", "queue", "queues", "lobby", "chance", "probability", "rng", "mix", "crowding", "riders.every", "lobby_share", "queue_max"],
      icon: { kind: "symbol", symbol: "queue", color: "#4fb0dc" },
      infoboxTitle: "Arrival Parameters",
      infoboxRows: [
        { label: "Mean interval", value: `${tuning.riders.every.toFixed(1)} s (40% fixed + 60% exp)` },
        { label: "Lobby origin share", value: `${fmtPct(tuning.riders.lobby_share)} start on Floor 1` },
        { label: "Queue cap per floor", value: `${tuning.riders.queue_max} waiting guests` },
        { label: "Plain guarantee", value: "At least 10% of all spawns" },
        { label: "Interval limit", value: fmtLimit("riders.every"), href: "/wiki/limits-and-caps" },
        { label: "Change timing", value: "Whole shift only (card_only)" },
      ],
      sections: [
        {
          id: "cadence",
          heading: "How arrivals are planned",
          paragraphs: [
            "Every shift pre-plans its rider schedule from the shift seed (so replaying the same seed and inputs reproduces the exact same shift!).",
            `The gap between consecutive spawns blends a fixed minimum rhythm with exponential randomness: gap = every × 0.4 - ln(1 - u) × every × 0.6. At default every = ${tuning.riders.every} s, arrivals never come closer than 1.2 s apart and never create huge dead droughts.`,
          ],
          bullets: [
            { lead: "45% start in the Lobby", text: `${fmtPct(tuning.riders.lobby_share)} of arrivals spawn on Floor 1 (Lobby F01), with the rest distributed evenly across all floors in the tower. Destinations are always a different floor.` },
            { lead: "Full queues drop spawns", text: `Each floor holds at most ${tuning.riders.queue_max} waiting guests. If a planned guest's floor is already full, that arrival is skipped — costing you potential fares.` },
            { lead: "Crowding protection", text: "If active rider items have combined spawn shares above 90%, all special shares scale down proportionally by 0.9 / total so ordinary Plain guests always stay at least 10% of traffic." },
            { lead: "Luggage roll", text: "After choosing a rider's kind, each active luggage item rolls its independent share chance (Egg 20%, Cat Basket 12%) until the guest receives at most one piece of luggage." },
          ],
        },
        {
          id: "mix-table",
          heading: "Default trait spawn weights",
          table: {
            headers: ["Trait / Kind", "Base share", "Notes"],
            rows: [
              ...mixEntries.map(([t, share]) => [
                { text: TRAIT_LABELS[t] ?? t, href: `/wiki/${traitArticleSlug(t)}` },
                { text: fmtPct(share), tone: "accent" as const },
                { text: "Drawn if that rider kind is active in the run." },
              ]),
              [
                { text: "Plain (ordinary)", href: "/wiki/trait-plain" },
                { text: fmtPct(plainRemainder), tone: "muted" as const },
                { text: "All remaining probability (minimum 10% after crowding)." },
              ],
            ],
          },
        },
      ],
      relatedItems: mergeRelatedItems(
        itemsWithChangeKeys(["riders.every"]),
        itemsByIdsWithNotes([
          ["F01", "Lobby: ~45% of all hotel riders start here."],
          ["F04", "Gym: turns 50% of non-VIP/non-Robber arrivals Sweaty."],
          ["F06", "Jail: spawns an extra Robber after 12 quiet seconds."],
          ["F09", "TV Studio: turns 70% of non-Robber arrivals into VIPs."],
          ["F18", "Inspector: 8% arrival share once bought in The Office."],
          ["F19", "Lost Tourist: 8% arrival share once bought in The Office."],
          ["F20", "Egg: 20% luggage roll on new riders once bought."],
          ["F21", "Cat Basket: 12% luggage roll on new riders once bought."],
        ]),
      ),
      relatedSlugs: ["patience", "floors", "riders", "luggage", "limits-and-caps"],
    },

    // ======================= RIDER TRAITS & MOOD (MASTER) =======================
    {
      slug: "spoilt-and-clashes",
      title: "Spoilt Rides & Clashes",
      shortTitle: "Clashes & Mood",
      category: "traits",
      badge: "7×7 matrix",
      summary: "Complete clash rules, why spoilt rides stay spoilt, Chatty friend stacking, and every way to calm or mend guests.",
      keywords: ["spoilt", "spoil", "clash", "clashes", "mood", "calm", "mend", "miso", "cat basket", "hospital", "bath", "matrix", "friends", "compatibility"],
      icon: { kind: "image", src: "/assets/made/traits/spoilt.png", alt: "Spoilt mood icon" },
      infoboxTitle: "Mood Mechanics",
      infoboxRows: [
        { label: "Total traits", value: `${Object.keys(traits.traits).length} traits` },
        { label: "Sweaty spoils", value: "Plain, Rush, Fragile, VIP" },
        { label: "Anybody spoils", value: "VIP (must ride alone)" },
        { label: "Friends boost", value: "Chatty +$5 per other Chatty" },
        { label: "Prevent clashes", value: "Cat Basket (F21)", href: "/item/F21" },
        { label: "Mend after clash", value: "Hospital (F07) · Bath (F10)" },
      ],
      quickLink: { href: "/clash", label: "Simulate in Clash Lab" },
      sections: [
        {
          id: "how-clashes-fire",
          heading: "When a ride gets spoilt",
          paragraphs: [
            "Every time a rider boards the lift (or an item changes someone's trait), Shift.company_changed() checks every pair of passengers in the car against core/traits.json.",
            "Once a rider's spoilt flag flips to true, it STAYS spoilt until delivery — even after the offending co-rider steps out — unless you mend them at Hospital (F07), Japanese Bath (F10), or by boarding Cat Basket (F21).",
          ],
          bullets: [
            { lead: "No special cases", text: "One shared clash table drives every founding and player-suggested rider. Sweaty spoils Plain, Rush, and Fragile; Anybody spoils VIP." },
            { lead: "Preventing clashes", text: "While Cat Basket (F21) is aboard, nobody can be spoilt AND anyone already spoilt is mended the instant Miso steps in." },
            { lead: "Mending immunity", text: "Hospital (F07) mends EVERY spoilt rider (including VIPs) for $5 each and grants 3 s of calm_until immunity so a co-rider boarding on that same floor cannot immediately re-spoil them." },
            { lead: "Free bath (no VIPs)", text: "Japanese Bath (F10) washes Sweaty riders into Plain guests and mends spoilt Plain/Rush/Fragile riders for FREE — but VIPs remain cross." },
          ],
        },
        {
          id: "matrix",
          heading: "Full 7×7 clash & friend table",
          paragraphs: [
            "Read left to right: how does the row rider affect the column rider when sharing the lift? Click any trait to open its full Wiki page.",
          ],
          table: {
            headers: ["Row affects Col →", ...Object.keys(traits.traits).map((t) => TRAIT_LABELS[t] ?? t)],
            rows: Object.keys(traits.traits).map((actor) => [
              { text: TRAIT_LABELS[actor] ?? actor, href: `/wiki/${traitArticleSlug(actor)}`, tone: "accent" as const },
              ...Object.keys(traits.traits).map((victim) => {
                const spoils =
                  (traits.spoils.anybody ?? []).includes(victim) ||
                  (traits.spoils[actor] ?? []).includes(victim);
                const friend = traits.traits[victim]?.friend === actor;
                if (spoils) return { text: "Spoils", tone: "bad" as const };
                if (friend) return { text: "+$5", tone: "good" as const };
                return { text: "—", tone: "muted" as const };
              }),
            ]),
          },
        },
      ],
      relatedItems: itemsByIdsWithNotes([
        ["F21", "Cat Basket: prevents all clashes while aboard and mends already-spoilt riders on boarding."],
        ["F07", "Hospital: mends ALL spoilt rides (including VIPs) for $5 each + 3 s immunity."],
        ["F10", "Japanese Bath: washes Sweaty -> Plain and mends non-VIP spoilt rides for free."],
      ]),
      relatedSlugs: [
        "trait-vip",
        "trait-sweaty",
        "trait-fragile",
        "trait-chatty",
        "trait-rush",
        "trait-plain",
        "trait-robber",
      ],
    },

    // ======================= RUN STRUCTURE & SYSTEMS =======================
    {
      slug: "shifts-and-runs",
      title: "Shifts & Run Progression",
      shortTitle: "Shifts & Runs",
      category: "systems",
      badge: `${tuning.run.shifts} shifts`,
      summary: "The 5-shift hotel run, 75 s shift clock, escalating tip targets ($80 to $170), banking surplus, and win/loss flow.",
      keywords: ["shift", "shifts", "run", "targets", "target", "goal", "75s", "progression", "win", "lose", "bank", "shift.length"],
      icon: { kind: "symbol", symbol: "shifts", color: "#c5a3ff" },
      infoboxTitle: "Run Structure",
      infoboxRows: [
        { label: "Shifts per run", value: `${tuning.run.shifts} shifts` },
        { label: "Shift duration", value: `${tuning.shift.length} s each` },
        { label: "Tip targets", value: tuning.run.targets.map(formatMoney).join(" → ") },
        { label: "Starting tower", value: `${tuning.run.start.length} floors (F01–F05)`, href: "/wiki/floors" },
        { label: "Starting riders", value: `${tuning.run.kinds} free rider kinds`, href: "/wiki/riders" },
        { label: "Length limit", value: fmtLimit("shift.length"), href: "/wiki/limits-and-caps" },
      ],
      quickLink: { href: "/guide?section=saves", label: "See 5-Shift Track" },
      sections: [
        {
          id: "loop",
          heading: "The 5-shift loop",
          paragraphs: [
            `A run consists of ${tuning.run.shifts} shifts lasting ${tuning.shift.length} seconds each. Reach or beat the shift's tip target before the clock hits zero to advance; miss the target and the run ends immediately.`,
            "Every dollar earned ABOVE the shift target is banked for The Office (bank += max(0, tips - target)). Reaching the target with $0 extra still passes the shift, but leaves $0 to spend on upgrades.",
          ],
          table: {
            headers: ["Shift", "Tip target", "Tower size", "Event", "Between shifts"],
            rows: tuning.run.targets.map((goal, idx) => [
              { text: `Shift ${idx + 1}`, tone: "accent" },
              { text: formatMoney(goal), tone: "good" },
              { text: `${tuning.run.start.length + idx} floors` },
              { text: idx === 0 ? "None (unless Front Desk)" : "1 random event" },
              { text: idx < tuning.run.targets.length - 1 ? "Draft 1 of 3 floors + 1 Office buy" : "Win! Blank rooftop plaque" },
            ]),
          },
        },
        {
          id: "starting-setup",
          heading: "What starts in every run",
          bullets: [
            { lead: "5 starting floors", text: "Lobby (F01), Ice Cream Parlour (F02), Museum (F03), Gym (F04), and Haunted Library (F05)." },
            { lead: "6 free rider kinds", text: "Drawn randomly from all enabled riders without a price tag (in v0.1, all 6 free founding riders F12–F17)." },
            { lead: "50% chance for Look & Sound", text: "Each run flips an independent coin for one Look and one Sound item, keeping the classic wooden hotel common while mixing in variety." },
            { lead: "Fixes always active", text: "Every Fix item (like F33 Smooth Boarding) is automatically included." },
          ],
        },
      ],
      relatedSlugs: ["floor-draft", "the-office", "shift-events", "front-desk-guide", "limits-and-caps"],
    },
    {
      slug: "floor-draft",
      title: "Floor Draft",
      shortTitle: "Floor Draft",
      category: "systems",
      badge: "1 of 3 free",
      summary: "How new floors are offered between shifts, stacked onto the tower roof, and capped at 11 floors.",
      keywords: ["draft", "floor draft", "pick", "choose", "tower height", "roof", "11 floors"],
      icon: { kind: "symbol", symbol: "draft", color: "#7be08a" },
      infoboxTitle: "Draft Rules",
      infoboxRows: [
        { label: "When", value: "After passing Shifts 1–4" },
        { label: "Choices", value: "Pick 1 of 3 unowned floors" },
        { label: "Cost", value: "Free ($0)" },
        { label: "Placement", value: "Added to the top of the tower" },
        { label: "Max tower height", value: "11 floors (Run.MOST_FLOORS)", href: "/wiki/limits-and-caps" },
      ],
      quickLink: { href: "/floors", label: "Browse All Floors" },
      sections: [
        {
          id: "mechanics",
          heading: "How drafting grows your tower",
          paragraphs: [
            "After passing each shift (before Shift 5), the hotel offers 3 floors not yet in your tower. Your choice is completely free and stacks on top of the building, increasing the tower height by 1 floor for all remaining shifts.",
            "Taller towers increase travel distance (making Lift Parts like Turbo F22 and Sweep combos much stronger) while introducing specialized rooms like Jail (F06), Hospital (F07), Music Room (F08), TV Studio (F09), Japanese Bath (F10), and Grocery (F11).",
          ],
          bullets: [
            { lead: "Lobby stays on Floor 1", text: "Floor 1 is always Lobby (F01). Drafted floors become Floors 6, 7, 8, and 9 across a standard 5-shift run." },
            { lead: "Height cap", text: "If a tower ever reaches 11 floors (MOST_FLOORS), no further floor drafts are offered." },
          ],
        },
      ],
      relatedSlugs: ["floors", "shifts-and-runs", "the-office", "front-desk-guide"],
    },
    {
      slug: "the-office",
      title: "The Office & Bank",
      shortTitle: "The Office",
      category: "systems",
      badge: "1 buy / shift",
      summary: "How surplus tips fill your Office bank, what items appear for sale, and the hidden +15% fare bonus on bought events.",
      keywords: ["office", "shop", "store", "buy", "bank", "surplus", "purchase", "price", "upgrade", "bought_event_pay"],
      icon: { kind: "symbol", symbol: "office", color: "#ffcf65" },
      infoboxTitle: "Office Rules",
      infoboxRows: [
        { label: "Currency", value: "Surplus tips above shift target" },
        { label: "Offers per visit", value: "3 unowned priced items" },
        { label: "Purchase limit", value: "At most 1 item per visit" },
        { label: "Unspent bank", value: "Carries over to later shifts" },
        { label: "Bought event bonus", value: `×${tuning.run.bought_event_pay} (+15% all fares!)`, href: "/wiki/shift-events" },
        { label: "Price range", value: "$30 – $150" },
      ],
      quickLink: { href: "/office", label: "Open The Office Bench" },
      sections: [
        {
          id: "mechanics",
          heading: "Banking surplus & shopping",
          paragraphs: [
            "Only tips EARNED ABOVE your shift target enter the Office bank. For example, finishing Shift 1 ($80 target) with $145 banks $65 to spend immediately — or save for a pricier upgrade like Cat Basket ($90) or Tip Jar ($130) after Shift 2.",
            "Each visit displays 3 randomly selected paid items you do not yet own and still have slot room for (priced Riders, Luggage, Lift Parts, Events, and House Rules). You may buy at most 1 item per visit, or buy nothing and keep your cash.",
          ],
          bullets: [
            { lead: "Permanent vs 1-shift purchases", text: "Riders, Luggage, Lift Parts, and House Rules stay active for the rest of the run. Bought Events last for the NEXT SHIFT ONLY." },
            { lead: "Hidden +15% Event bonus", text: `Buying an Event in The Office applies bought_event_pay (pay.factor ×${tuning.run.bought_event_pay}) on that next shift — boosting EVERY positive delivery fare by +15% on top of the event's own rewards!` },
          ],
        },
        {
          id: "price-list",
          heading: "All Office items by price",
          table: {
            headers: ["Price", "Code", "Item", "Slot", "Effect"],
            rows: wiki.items
              .filter((i) => i.price !== null)
              .sort((a, b) => (a.price ?? 0) - (b.price ?? 0))
              .map((item) => [
                { text: formatMoney(item.price!), tone: "good" as const },
                { text: item.id, href: `/item/${item.id}`, tone: "accent" as const },
                { text: item.name, href: `/item/${item.id}` },
                { text: SLOT_LABELS[item.slot], href: `/wiki/${SLOT_ARTICLE_SLUGS[item.slot]}` },
                { text: item.rule },
              ]),
          },
        },
      ],
      relatedSlugs: ["shifts-and-runs", "parts", "luggage", "shift-events", "limits-and-caps"],
    },
    {
      slug: "shift-events",
      title: "Shift Events & Staggering",
      shortTitle: "Shift Events",
      category: "systems",
      badge: "Shift 2+",
      summary: "When random events start, how Office-bought events stack with them, and how timed blackouts stagger automatically.",
      keywords: ["event", "events", "schedule", "stagger", "power cut", "upside down", "secret floors", "happy hour", "bought_event_pay", "overlap"],
      icon: { kind: "symbol", symbol: "event", color: "#f08a3c" },
      infoboxTitle: "Event Scheduling",
      infoboxRows: [
        { label: "Shift 1", value: "No random event (unless Front Desk)" },
        { label: "Shifts 2–5", value: "1 random event (no back-to-back repeat)" },
        { label: "Office-bought event", value: "Stacks on next shift + ×1.15 all fares" },
        { label: "Cycle cadence", value: "3 s warning → 7–8 s active every 22 s" },
        { label: "Overlap protection", value: "Late start (20 s vs 9 s) avoids collision" },
      ],
      quickLink: { href: "/wiki/events", label: "Compare All Events" },
      sections: [
        {
          id: "scheduling",
          heading: "How events are scheduled",
          paragraphs: [
            "Shift 1 lets you warm up with no random event. Starting on Shift 2, Run.next() automatically picks a random Event that differs from both the previous shift's random event and any Event you just bought in The Office.",
            "If you buy an Event in The Office, BOTH the bought event and the shift's random event run together — and the game grants ×1.15 (+15%) on all positive delivery fares for taking on the extra chaos!",
          ],
          bullets: [
            { lead: "Automatic stagger when overlapping", text: "Power Cut (F25), Upside Down (F26), and Secret Floors (F27) normally trigger at 9 s and repeat every 22 s. If two of them share a shift, Upside Down defers its first trigger to 20 s when Power Cut is active, and Secret Floors defers to 20 s when either Power Cut or Upside Down is active — so their 7–8 s windows take turns cleanly instead of piling on top of each other!" },
            { lead: "3-second roof countdown", text: "Every periodic event displays a 3-2-1 warning sign on the lift roof with audio ticks before activating, and counts down the final 3 seconds before ending." },
          ],
        },
      ],
      relatedItems: wiki.items
        .filter((i) => i.slot === "event")
        .map((item) => ({ item, effect: item.rule })),
      relatedSlugs: ["events", "the-office", "shifts-and-runs", "front-desk-guide"],
    },
    {
      slug: "front-desk-guide",
      title: "Front Desk",
      shortTitle: "Front Desk",
      category: "systems",
      badge: "Up to 3 codes",
      summary: "Summon up to 3 specific floors, riders, upgrades, events, looks, or tunes from Shift 1 using their catalogue codes.",
      keywords: ["front desk", "code", "codes", "keypad", "summon", "pin", "f06", "f17", "f21", "guaranteed"],
      icon: { kind: "symbol", symbol: "desk", color: "#ffcf65" },
      infoboxTitle: "Front Desk Specs",
      infoboxRows: [
        { label: "Max pinned codes", value: "3 items per run (FrontDeskScreen.MOST)" },
        { label: "Founding codes", value: "F01 through F33" },
        { label: "Player suggestion codes", value: "Numeric suggestion IDs (1, 2, ...)" },
        { label: "Active from", value: "Shift 1 (immediately!)" },
        { label: "Floor placement", value: "Replaces top starting floor (Lobby kept)" },
      ],
      quickLink: { href: "/front-desk", label: "Open Interactive Front Desk" },
      sections: [
        {
          id: "how-it-works",
          heading: "How Front Desk summoning works",
          paragraphs: [
            "Front Desk exists so any player who suggested an idea — or wants to try a specific combo right away — can meet that item within a minute without waiting for random drafts or Office rolls.",
            "From the Title screen, open Front Desk and enter up to 3 codes (entering a 4th drops the oldest pick). Every pinned item enters your next run from Shift 1:",
          ],
          bullets: [
            { lead: "Floors", text: "Replaces starting floors from the top down (Floor 5, then 4, then 3) so Floor 1 always remains Lobby (F01)." },
            { lead: "Events", text: "Sets Shift 1's active event immediately (normally Shift 1 has no event)." },
            { lead: "Looks & Sounds", text: "Overrides the 50% random roll so your chosen Look or Tune is guaranteed for the whole run." },
            { lead: "Riders, Luggage, Parts, Rules", text: "Added directly to your active run pool from Shift 1 (respecting standard run caps)." },
          ],
        },
      ],
      relatedSlugs: ["shifts-and-runs", "floor-draft", "the-office", "suggestions-and-credits"],
    },
    {
      slug: "house-rules",
      title: "House Rules",
      shortTitle: "House Rules",
      category: "systems",
      badge: "Max 2 active",
      summary: "How relaxing Title-screen rules and challenging Office rules work side by side.",
      keywords: ["house rules", "rules", "easier", "harder", "no hurry", "night shift", "accessibility", "difficulty"],
      icon: { kind: "symbol", symbol: "rule", color: "#4fb0dc" },
      infoboxTitle: "House Rules Specs",
      infoboxRows: [
        { label: "Title-screen picks", value: "Up to 2 easier rules (free)" },
        { label: "Run cap", value: "2 total active rules (Run.FULL.rule)", href: "/wiki/limits-and-caps" },
        { label: "Easier rule example", value: "No Hurry (F29)", href: "/item/F29" },
        { label: "Harder rule example", value: "Night Shift (F30 — Office only)", href: "/item/F30" },
      ],
      quickLink: { href: "/wiki/rules", label: "View All House Rules" },
      sections: [
        {
          id: "how-it-works",
          heading: "Two kinds of House Rules",
          paragraphs: [
            "Because players can suggest completely opposite pacing preferences, Floor by Request ships both as switchable House Rules:",
          ],
          bullets: [
            { lead: "Easier rules (easier: true)", text: "Shown directly on the Title screen under House Rules so anyone who wants a calmer pace can switch on up to 2 before starting (for instance, No Hurry F29 doubles patience and removes walk-out penalties in exchange for -15% pay)." },
            { lead: "Risk-reward rules (easier: false)", text: "Appear for sale in The Office during a run (such as Night Shift F30, cutting patience 40% and raising walk-outs to -$9 while paying +33% on all fares)." },
          ],
        },
      ],
      relatedItems: wiki.items
        .filter((i) => i.slot === "rule")
        .map((item) => ({ item, effect: item.rule })),
      relatedSlugs: ["rules", "patience", "give-up-penalty", "fares-and-tips", "limits-and-caps"],
    },
    {
      slug: "limits-and-caps",
      title: "Run Caps & Tuning Limits",
      shortTitle: "Caps & Limits",
      category: "systems",
      badge: "core/limits",
      summary: "Every hard cap on run size, stat stacking, and per-shift item script effects from core/limits.json and run.gd.",
      keywords: ["limits", "caps", "cap", "max", "minimum", "stacking", "balance", "clamps", "core/limits", "card_only", "run.full"],
      icon: { kind: "symbol", symbol: "limits", color: "#eb5046" },
      infoboxTitle: "Hard Run Caps",
      infoboxRows: [
        { label: "Max tower floors", value: "11 floors (MOST_FLOORS)" },
        { label: "Max rider kinds", value: "10 kinds (FULL.rider)" },
        { label: "Max lift parts", value: "3 parts (FULL.part)" },
        { label: "Max house rules", value: "2 rules (FULL.rule)" },
        { label: "Max Front Desk picks", value: "3 codes" },
        { label: "Instant tips / item", value: `±${formatMoney(limits.tip)}/call · ±${formatMoney(limits.tips_per_shift)}/shift` },
      ],
      sections: [
        {
          id: "stacking",
          heading: "How stacked modifiers are clamped",
          paragraphs: [
            "Because players can combine many community items in one run, core/sim/changes.gd combines every active multiplier (or flat offset) first and clamps the combined total against core/limits.json. Ten speed items can never push the lift past ×1.8 speed.",
          ],
          table: {
            headers: ["Attribute", "Key", "Combined clamp", "Scope"],
            rows: limitsRows,
          },
        },
        {
          id: "script-caps",
          heading: "Per-item script guardrails",
          table: {
            headers: ["Guardrail", "Hard limit", "Purpose"],
            rows: [
              [{ text: "Max instant tip per call" }, { text: `±${formatMoney(limits.tip)}` }, { text: "Caps single api.tip() bursts." }],
              [{ text: "Max instant tips per shift" }, { text: `±${formatMoney(limits.tips_per_shift)}` }, { text: "Total net api.tip() one item can pay or deduct in a shift." }],
              [{ text: "Max promised tip per rider" }, { text: `±${formatMoney(limits.promise)}` }, { text: "Caps cumulative r.promised bonus/penalty on a single rider." }],
              [{ text: "Max patience delta per call" }, { text: `±${limits.patience} s` }, { text: "Caps single api.patience() adjustments." }],
              [{ text: "Max timed duration" }, { text: `${limits.seconds} s` }, { text: "Longest single api.change / tint / swap / hide duration." }],
              [{ text: "Extra riders sent / removed" }, { text: `${limits.send} sent · ${limits.send_away} removed` }, { text: "Per-item shift cap on api.send() and api.send_away()." }],
              [{ text: "Speech bubbles / hook calls" }, { text: `${limits.say} texts/shift · ${limits.calls_per_hook} calls/hook` }, { text: "Keeps scripts fast and prevents runaway loops." }],
            ],
          },
        },
      ],
      relatedSlugs: ["lift-speed", "coasting", "patience", "fares-and-tips", "shifts-and-runs"],
    },

    // ======================= AUDIO, WORLD & COMMUNITY =======================
    {
      slug: "audio-and-chimes",
      title: "Chimes, Music & Audio",
      shortTitle: "Chimes & Audio",
      category: "world",
      badge: "11 chimes",
      summary: "Pentatonic floor chimes, procedural lift soundtracks, and meaningful gameplay sound cues.",
      keywords: ["audio", "sound", "sounds", "chime", "chimes", "music", "tune", "pentatonic", "sfx", "jukebox", "mute"],
      icon: { kind: "symbol", symbol: "music", color: "#f08a3c" },
      infoboxTitle: "Audio System",
      infoboxRows: [
        { label: "Floor chimes", value: "11 pentatonic notes (chime_00–10)" },
        { label: "Default tune", value: "Lift Tune (50% of runs)" },
        { label: "Alternate tunes", value: "Night Tune F32 (50% chance)", href: "/item/F32" },
        { label: "Volume steps", value: "0%, 25%, 50%, 75%, 100%" },
        { label: "Auto-pause", value: "Pauses cleanly when tab is hidden" },
      ],
      quickLink: { href: "/office", label: "Listen in The Office Jukebox" },
      sections: [
        {
          id: "chimes",
          heading: "Pentatonic floor chimes",
          paragraphs: [
            "Every floor in the tower has its own pitch on a rising pentatonic scale (chime_00 at Floor 1 up to chime_10 at Floor 11). Sweeping passengers cleanly upward or downward plays a natural melody that confirms your streak by ear.",
            "Every floor's Wiki dossier and the /floors cutaway let you ring that floor's chime directly once sound is enabled.",
          ],
        },
        {
          id: "cues",
          heading: "Key gameplay audio cues",
          table: {
            headers: ["Sound cue", "When you hear it"],
            rows: [
              [{ text: "Perfect chime + crisp door snap", tone: "good" }, { text: "Landed inside ±3 px — fast 0.12 s doors." }],
              [{ text: "Slow door slide", tone: "muted" }, { text: "Missed stop crept into alignment (0.60 s doors)." }],
              [{ text: "Spoilt buzz", tone: "bad" }, { text: "A trait clash just occurred inside the lift." }],
              [{ text: "Give-up sigh", tone: "bad" }, { text: "A waiting rider ran out of patience and left." }],
              [{ text: "Shaft bump", tone: "muted" }, { text: "Cab hit the top or bottom overrun buffer." }],
              [{ text: "Purr / Peep / Applause / Alarm", tone: "accent" }, { text: "Item feedback for Miso (F21), Egg hatching (F20), VIPs (F09/F14), and Jail arrests (F06)." }],
            ],
          },
        },
      ],
      relatedItems: wiki.items
        .filter((i) => i.slot === "sound")
        .map((item) => ({ item, effect: item.rule })),
      relatedSlugs: ["sounds", "sweep", "perfect-stops", "handling-and-assists"],
    },
    {
      slug: "suggestions-and-credits",
      title: "Suggestions, Pipeline & Credits",
      shortTitle: "Suggestions",
      category: "world",
      badge: "Discord",
      summary: "How Discord wishes turn into new floors, riders, or rules — plus built-small notes, credit rules, and privacy.",
      keywords: ["suggest", "suggestions", "discord", "credit", "credits", "plaque", "built small", "left out", "privacy", "pipeline"],
      icon: { kind: "symbol", symbol: "wish", color: "#ffcf65" },
      infoboxTitle: "Community Pipeline",
      infoboxRows: [
        { label: "Where to pitch", value: "Discord #suggestions", href: "/suggest" },
        { label: "Founding items", value: `F01–F${String(wiki.items.filter((i) => i.isFounding).length).padStart(2, "0")}` },
        { label: "Player items", value: "Numbered from No. 1 onward" },
        { label: "Credit opt-in", value: "Reply credit: your name" },
        { label: "Default credit", value: "idea by a guest" },
        { label: "Privacy notice", value: "Public policy page", href: "/privacy" },
      ],
      quickLink: { href: "/suggest", label: "Try the Rooftop Sign" },
      sections: [
        {
          id: "pipeline",
          heading: "From Discord post to shipped floor",
          bullets: [
            { lead: "1. Post in #suggestions", text: "One idea per post, in plain words (pictures are not read). Each idea is logged with a permanent suggestion number." },
            { lead: "2. Human review & slot choice", text: "A human approves each safe idea and chooses the simplest of the 9 item slots where the author immediately recognises their wish." },
            { lead: "3. Built small when huge", text: "If an idea is bigger than a lift game can hold, it ships in a lift-sized version and records what was left out right on its Wiki card (e.g. F26 Upside Down flips controls while keeping the tower upright)." },
            { lead: "4. Tested & played by a human", text: "Every item passes automated balance & sandbox checks and is played by a human before release. New items appear in the Hotel Logbook (/changelog) and become summonable at the Front Desk.", href: "/changelog", linkLabel: "Hotel Logbook" },
          ],
        },
        {
          id: "credits",
          heading: "Credits & removal",
          paragraphs: [
            "Names appear on brass plaques ONLY when the author explicitly opts in with 'credit: your name'. Without it, the plaque reads 'idea by a guest'. Duplicate suggestions share one item and credit the first author 'and N more'. You can opt out or request removal at any time.",
          ],
        },
      ],
      relatedSlugs: ["front-desk-guide", "floors", "riders", "fixes"],
    },
  ];
}

// Assemble full encyclopedia in clean category display order.
const coreArticles = buildCoreArticles();
export const WIKI_ARTICLES: WikiArticle[] = [
  ...coreArticles.filter((a) => a.category === "basics"),
  ...coreArticles.filter((a) => a.category === "attributes"),
  ...coreArticles.filter((a) => a.category === "economy"),
  ...coreArticles.filter((a) => a.category === "traits"),
  ...buildTraitArticles(),
  ...buildSlotArticles(),
  ...coreArticles.filter((a) => a.category === "systems"),
  ...coreArticles.filter((a) => a.category === "world"),
];

export const ARTICLES_BY_SLUG: Record<string, WikiArticle> = Object.fromEntries(
  WIKI_ARTICLES.map((a) => [a.slug, a]),
);

export function getArticlesByCategory(categoryId: WikiCategoryId): WikiArticle[] {
  return WIKI_ARTICLES.filter((a) => a.category === categoryId);
}

/** Search across all encyclopedia articles (mechanics, attributes, traits, slots). */
export function searchEncyclopedia(query: string, limit = 8): EncyclopediaSearchHit[] {
  const clean = query.trim().toLowerCase();
  if (!clean) return [];
  const terms = clean.split(/\s+/).filter(Boolean);

  const hits: EncyclopediaSearchHit[] = [];
  for (const article of WIKI_ARTICLES) {
    const titleL = article.title.toLowerCase();
    const shortL = article.shortTitle.toLowerCase();
    const slugL = article.slug.toLowerCase();
    const kwL = article.keywords.join(" ").toLowerCase();
    const summaryL = article.summary.toLowerCase();
    const bodyL = article.sections
      .flatMap((s) => [
        s.heading,
        ...(s.paragraphs ?? []),
        ...(s.bullets ?? []).map((b) => `${b.lead ?? ""} ${b.text}`),
        s.formula?.expression ?? "",
      ])
      .join(" ")
      .toLowerCase();
    const combined = `${titleL} ${shortL} ${slugL} ${kwL} ${summaryL} ${bodyL}`;

    if (!terms.every((t) => combined.includes(t))) continue;

    let score = 0;
    if (shortL === clean || titleL === clean || slugL === clean) score += 100;
    else if (shortL.startsWith(clean) || titleL.startsWith(clean)) score += 60;
    else if (titleL.includes(clean)) score += 45;

    if (article.keywords.some((k) => k.toLowerCase() === clean)) score += 50;
    else if (kwL.includes(clean)) score += 25;

    if (summaryL.includes(clean)) score += 15;
    if (score === 0) score = 5;

    hits.push({ article, score });
  }

  hits.sort((a, b) => b.score - a.score || a.article.title.localeCompare(b.article.title));
  return hits.slice(0, limit);
}

// ---------------------------------------------------------------- item page enrichment helpers

const ITEM_NUMBER_LABELS: Record<string, { label: string; fmt: (v: number) => string; slug?: string }> = {
  "F02:seconds": { label: "Patience added (all floors)", fmt: (v) => `+${v} s`, slug: "patience" },
  "F03:extra": { label: "Perfect stop bonus", fmt: (v) => `+${formatMoney(v)}`, slug: "perfect-stops" },
  "F04:share": { label: "Chance to turn Sweaty", fmt: fmtPct, slug: "trait-sweaty" },
  "F04:extra": { label: "Extra fare promised", fmt: (v) => `+${formatMoney(v)}`, slug: "fares-and-tips" },
  "F05:extra": { label: "Extra fare on boarding", fmt: (v) => `+${formatMoney(v)}`, slug: "fares-and-tips" },
  "F05:shiver": { label: "Patience lost on arrival", fmt: (v) => `-${v} s`, slug: "patience" },
  "F06:reward": { label: "Arrest reward per Robber", fmt: (v) => `+${formatMoney(v)}`, slug: "trait-robber" },
  "F06:quiet": { label: "Quiet seconds before spawn", fmt: (v) => `${v} s`, slug: "spawning-and-queues" },
  "F07:bill": { label: "Mending fee per rider", fmt: (v) => `-${formatMoney(v)}`, slug: "spoilt-and-clashes" },
  "F07:well": { label: "Calm immunity after mend", fmt: (v) => `${v} s`, slug: "spoilt-and-clashes" },
  "F09:share": { label: "Chance to turn VIP", fmt: fmtPct, slug: "trait-vip" },
  "F09:applause": { label: "Perfect stop VIP applause", fmt: (v) => `+${formatMoney(v)}`, slug: "perfect-stops" },
  "F11:extra": { label: "Extra fare on boarding", fmt: (v) => `+${formatMoney(v)}`, slug: "fares-and-tips" },
  "F11:slow": { label: "Boarding time multiplier", fmt: (v) => `×${v} (${(tuning.riders.step * v).toFixed(2)} s)`, slug: "doors-and-boarding" },
  "F12:within": { label: "Rush delivery deadline", fmt: (v) => `${v} s`, slug: "trait-rush" },
  "F12:step": { label: "Boarding time while aboard", fmt: (v) => `×${v} (${(tuning.riders.step * v).toFixed(3)} s)`, slug: "doors-and-boarding" },
  "F14:extra": { label: "Perfect arrival bonus", fmt: (v) => `+${formatMoney(v)}`, slug: "perfect-stops" },
  "F15:extra": { label: "Nonstop ride bonus", fmt: (v) => `+${formatMoney(v)}`, slug: "trait-fragile" },
  "F16:every": { label: "Gossip story interval", fmt: (v) => `Every ${v} s`, slug: "trait-chatty" },
  "F16:extra": { label: "Bonus per neighbour", fmt: (v) => `+${formatMoney(v)}`, slug: "fares-and-tips" },
  "F17:every": { label: "Theft interval aboard", fmt: (v) => `Every ${v} s`, slug: "trait-robber" },
  "F17:loot": { label: "Tips stolen per tick", fmt: (v) => `-${formatMoney(v)}`, slug: "trait-robber" },
  "F17:extra": { label: "Promised arrival bonus", fmt: (v) => `+${formatMoney(v)} ($8 total)`, slug: "fares-and-tips" },
  "F18:perfect": { label: "Reward per perfect floor", fmt: (v) => `+${formatMoney(v)}`, slug: "perfect-stops" },
  "F18:bad": { label: "Penalty per missed floor", fmt: (v) => `-${formatMoney(v)}`, slug: "perfect-stops" },
  "F19:extra": { label: "Redirect arrival bonus", fmt: (v) => `+${formatMoney(v)}`, slug: "fares-and-tips" },
  "F20:wobble": { label: "Starts wobbling after", fmt: (v) => `${v} s aboard`, slug: "luggage" },
  "F20:hatch": { label: "Hatches after", fmt: (v) => `${v} s aboard`, slug: "luggage" },
  "F20:extra": { label: "Hatched delivery bonus", fmt: (v) => `+${formatMoney(v)}`, slug: "fares-and-tips" },
  "F23:extra": { label: "Bonus per perfect stop", fmt: (v) => `+${formatMoney(v)}`, slug: "perfect-stops" },
  "F23:wobbles": { label: "Jar wobbles above miss", fmt: (v) => `> ${v} px`, slug: "perfect-stops" },
  "F23:breaks": { label: "Jar breaks above miss", fmt: (v) => `> ${v} px`, slug: "perfect-stops" },
  "F25:first": { label: "First blackout at", fmt: (v) => `${v} s`, slug: "shift-events" },
  "F25:every": { label: "Repeats every", fmt: (v) => `${v} s`, slug: "shift-events" },
  "F25:seconds": { label: "Blackout duration", fmt: (v) => `${v} s`, slug: "shift-events" },
  "F25:doors": { label: "Door open multiplier", fmt: (v) => `×${v} (${(tuning.doors.open * v).toFixed(2)} s)`, slug: "doors-and-boarding" },
  "F25:pay": { label: "Fare multiplier in dark", fmt: (v) => `×${v} (+${Math.round((v - 1) * 100)}%)`, slug: "fares-and-tips" },
  "F26:first": { label: "First flip at", fmt: (v) => `${v} s`, slug: "shift-events" },
  "F26:late": { label: "Staggered start (with F25)", fmt: (v) => `${v} s`, slug: "shift-events" },
  "F26:every": { label: "Repeats every", fmt: (v) => `${v} s`, slug: "shift-events" },
  "F26:seconds": { label: "Flip duration", fmt: (v) => `${v} s`, slug: "controls" },
  "F26:perfect": { label: "Perfect bonus multiplier", fmt: (v) => `×${v} (${formatMoney(tuning.pay.perfect * v)})`, slug: "perfect-stops" },
  "F27:first": { label: "First hide at", fmt: (v) => `${v} s`, slug: "shift-events" },
  "F27:late": { label: "Staggered start (with F25/F26)", fmt: (v) => `${v} s`, slug: "shift-events" },
  "F27:every": { label: "Repeats every", fmt: (v) => `${v} s`, slug: "shift-events" },
  "F27:seconds": { label: "Hidden duration", fmt: (v) => `${v} s`, slug: "hud-and-tags" },
  "F27:extra": { label: "Memory delivery bonus", fmt: (v) => `+${formatMoney(v)}`, slug: "fares-and-tips" },
};

/** Resolve a human-readable label, unit, and optional encyclopedia link for item.numbers[key]. */
export function getItemNumberMeta(itemId: string, key: string, value: number): ItemNumberMeta {
  const custom = ITEM_NUMBER_LABELS[`${itemId}:${key}`];
  if (custom) {
    return {
      label: custom.label,
      formatted: custom.fmt(value),
      articleSlug: custom.slug,
    };
  }
  return {
    label: key.replaceAll("_", " "),
    formatted: String(value),
  };
}

/** Return the list of Encyclopedia articles directly tied to a given catalogue item. */
export function getItemMechanics(item: WikiItem): WikiArticle[] {
  const slugs = new Set<string>();
  slugs.add(SLOT_ARTICLE_SLUGS[item.slot]);

  for (const t of item.traits) {
    slugs.add(traitArticleSlug(t));
  }
  for (const key of Object.keys(item.change)) {
    const slug = CHANGE_KEY_ARTICLES[key];
    if (slug) slugs.add(slug);
  }
  for (const key of Object.keys(item.numbers)) {
    const metaInfo = ITEM_NUMBER_LABELS[`${item.id}:${key}`];
    if (metaInfo?.slug) slugs.add(metaInfo.slug);
  }

  if (item.calms) slugs.add("spoilt-and-clashes");
  if (item.patience !== null) slugs.add("patience");
  if (item.giveUpCost !== null) slugs.add("give-up-penalty");
  if (item.share !== null) slugs.add("spawning-and-queues");
  if (item.price !== null) slugs.add("the-office");
  if (item.slot === "floor") slugs.add("floor-draft");
  if (item.slot === "event") slugs.add("shift-events");
  if (item.slot === "rule") slugs.add("house-rules");
  if (item.slot === "sound") slugs.add("audio-and-chimes");

  // Extra semantic mechanics not solely encoded in numeric keys
  const extraByItem: Record<string, string[]> = {
    F01: ["spawning-and-queues", "shifts-and-runs"],
    F08: ["sweep"],
    F10: ["trait-sweaty", "spoilt-and-clashes"],
    F21: ["trait-vip"],
    F22: ["coasting"],
    F31: ["perfect-stops"],
    F33: ["doors-and-boarding", "controls"],
  };
  for (const s of extraByItem[item.id] ?? []) {
    slugs.add(s);
  }

  return [...slugs]
    .map((s) => ARTICLES_BY_SLUG[s])
    .filter((a): a is WikiArticle => Boolean(a));
}
