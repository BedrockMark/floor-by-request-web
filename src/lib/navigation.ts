/**
 * Single source of truth for the hotel website directory, groups, route matching,
 * legacy hash redirects, and sequential floor-to-floor pagination.
 */

export type NavGroupId = "start" | "catalogue" | "handbook";

export interface NavGroup {
  id: NavGroupId;
  label: string;
  description: string;
}

export interface NavItem {
  code: string;
  href: string;
  label: string;
  shortLabel: string;
  group: NavGroupId;
  summary: string;
  chime: number;
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: "start",
    label: "Start & Labs",
    description: "Check in, practice lift physics, test guest clashes, and look up Front Desk codes.",
  },
  {
    id: "catalogue",
    label: "Hotel Catalogue",
    description: "Inspect room cutaways, browse Office upgrades and music, or search every item.",
  },
  {
    id: "handbook",
    label: "Manual & Community",
    description: "Read exact rules and formulas, pitch your own floor, and track hotel releases.",
  },
];

export const NAV_ITEMS: NavItem[] = [
  {
    code: "1",
    href: "/",
    label: "Lobby",
    shortLabel: "Lobby",
    group: "start",
    summary: "Welcome desk, live gameplay footage, and the hotel floor map.",
    chime: 0,
  },
  {
    code: "2",
    href: "/training",
    label: "Training Shaft",
    shortLabel: "Training",
    group: "start",
    summary: "Master +/-3 px lift coasting physics and read rider tags in 30 seconds.",
    chime: 1,
  },
  {
    code: "3",
    href: "/clash",
    label: "Clash Lab",
    shortLabel: "Clash Lab",
    group: "start",
    summary: "Board riders into the wooden lift car to test who spoils whom and calculate tips.",
    chime: 2,
  },
  {
    code: "4",
    href: "/front-desk",
    label: "Front Desk",
    shortLabel: "Front Desk",
    group: "start",
    summary: "Type any code (F01-F33) on the 3x4 keypad to inspect plaques and summon items.",
    chime: 3,
  },
  {
    code: "5",
    href: "/floors",
    label: "Floors",
    shortLabel: "Floors",
    group: "catalogue",
    summary: "Explore every hotel room cutaway, ring its pentatonic chime, and read rider gossip.",
    chime: 4,
  },
  {
    code: "6",
    href: "/office",
    label: "The Office",
    shortLabel: "Office",
    group: "catalogue",
    summary: "Browse lift parts, luggage, shift events, house rules, looks, and play the Jukebox.",
    chime: 5,
  },
  {
    code: "W",
    href: "/wiki",
    label: "Full Wiki",
    shortLabel: "Wiki",
    group: "catalogue",
    summary: "Search, filter, sort, and page through every enabled item and riveted brass dossier.",
    chime: 6,
  },
  {
    code: "G",
    href: "/guide",
    label: "Field Manual",
    shortLabel: "Guide",
    group: "handbook",
    summary: "Controls, handling presets, Sweep combos, 7x7 trait clash matrix, and save codes.",
    chime: 7,
  },
  {
    code: "S",
    href: "/suggest",
    label: "Suggest a Floor",
    shortLabel: "Suggest",
    group: "handbook",
    summary: "How Discord #suggestions turn into real hotel content, plus guidelines and the 9 slots.",
    chime: 8,
  },
  {
    code: "L",
    href: "/changelog",
    label: "Changelog",
    shortLabel: "Log",
    group: "handbook",
    summary: "Version logbook listing every floor, rider, part, and rule shipped in each release.",
    chime: 9,
  },
  {
    code: "P",
    href: "/privacy",
    label: "Privacy Notice",
    shortLabel: "Privacy",
    group: "handbook",
    summary: "Official plain-English privacy policy for the game and Discord suggestions.",
    chime: 10,
  },
];

/** Redirect map for legacy single-page hash anchors (e.g. /#shaft -> /training). */
export const LEGACY_HASH_ROUTES: Record<string, string> = {
  "#shaft": "/training",
  "#floors": "/floors",
  "#guests": "/clash",
  "#office": "/office",
  "#desk": "/front-desk",
  "#suggest": "/suggest",
};

/** Normalize pathname by stripping trailing slashes (except root "/"). */
export function normalizePath(pathname: string): string {
  if (!pathname) return "/";
  const trimmed = pathname.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
}

/** Check whether a navigation item matches the current route. */
export function isNavItemActive(currentPath: string, itemHref: string): boolean {
  const path = normalizePath(currentPath);
  const href = normalizePath(itemHref);
  if (href === "/") return path === "/";
  if (href === "/wiki" && path.startsWith("/item/")) return true;
  return path === href || path.startsWith(`${href}/`);
}

/** Resolve the active navigation item for a route (or null on unknown routes like /404). */
export function getActiveNavItem(currentPath: string): NavItem | null {
  return NAV_ITEMS.find((item) => isNavItemActive(currentPath, item.href)) ?? null;
}

/** Group navigation items while preserving declared group and item order. */
export function getGroupedNav(): Array<{ group: NavGroup; items: NavItem[] }> {
  return NAV_GROUPS.map((group) => ({
    group,
    items: NAV_ITEMS.filter((item) => item.group === group.id),
  }));
}

/** Return sequential previous and next pages for the bottom floor pager. */
export function getAdjacentNavItems(currentPath: string): {
  current: NavItem | null;
  index: number;
  total: number;
  prev: NavItem | null;
  next: NavItem | null;
} {
  const index = NAV_ITEMS.findIndex((item) => isNavItemActive(currentPath, item.href));
  if (index === -1) {
    return {
      current: null,
      index: -1,
      total: NAV_ITEMS.length,
      prev: null,
      next: NAV_ITEMS[0] ?? null,
    };
  }
  return {
    current: NAV_ITEMS[index],
    index,
    total: NAV_ITEMS.length,
    prev: index > 0 ? NAV_ITEMS[index - 1] : null,
    next: index < NAV_ITEMS.length - 1 ? NAV_ITEMS[index + 1] : null,
  };
}
