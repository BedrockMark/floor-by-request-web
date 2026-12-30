/**
 * Single source of truth for the simplified 5-item top navigation,
 * Practice lab switcher, Wiki sub-view shortcuts, footer links,
 * and legacy single-page hash redirects.
 */

export interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  summary: string;
  matchPrefixes: string[];
  chime: number;
}

export interface PracticeTab {
  href: string;
  label: string;
  description: string;
}

export interface SubViewLink {
  href: string;
  label: string;
}

export const NAV_ITEMS: NavItem[] = [
  {
    href: "/",
    label: "Lobby",
    shortLabel: "Lobby",
    summary: "Game overview, live screenshots, and quick play.",
    matchPrefixes: [],
    chime: 0,
  },
  {
    href: "/training",
    label: "Practice",
    shortLabel: "Practice",
    summary: "Interactive Lift Training Shaft and Rider Clash Lab in your browser.",
    matchPrefixes: ["/training", "/clash"],
    chime: 1,
  },
  {
    href: "/guide",
    label: "Guide",
    shortLabel: "Guide",
    summary: "Controls, physics presets, scoring rules, 7×7 trait matrix, and save codes.",
    matchPrefixes: ["/guide"],
    chime: 2,
  },
  {
    href: "/wiki",
    label: "Wiki",
    shortLabel: "Wiki",
    summary: "Living catalogue of every floor, guest, upgrade, rule, and Front Desk code.",
    matchPrefixes: ["/wiki", "/item", "/floors", "/office", "/front-desk"],
    chime: 3,
  },
  {
    href: "/suggest",
    label: "Suggest",
    shortLabel: "Suggest",
    summary: "Pitch new floors on Discord #suggestions and review the build pipeline.",
    matchPrefixes: ["/suggest"],
    chime: 4,
  },
];

export const PRACTICE_TABS: PracticeTab[] = [
  {
    href: "/training",
    label: "Lift Training Shaft",
    description: "Master +/-3 px coasting stops",
  },
  {
    href: "/clash",
    label: "Rider Clash Lab",
    description: "Simulate car combinations & tips",
  },
];

/** Temporary compact links inside /wiki pointing to legacy catalogue sub-views. */
export const WIKI_SUBVIEWS: SubViewLink[] = [
  { href: "/floors", label: "Floor Cutaways" },
  { href: "/office", label: "The Office & Jukebox" },
  { href: "/front-desk", label: "Front Desk Keypad" },
];

export const FOOTER_LINKS: SubViewLink[] = [
  { href: "/wiki", label: "Wiki" },
  { href: "/front-desk", label: "Front Desk" },
  { href: "/changelog", label: "Changelog" },
  { href: "/privacy", label: "Privacy Notice" },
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

/** Check whether a top-level navigation item matches the current route. */
export function isNavItemActive(currentPath: string, itemHref: string): boolean {
  const path = normalizePath(currentPath);
  const href = normalizePath(itemHref);
  if (href === "/") return path === "/";

  const item = NAV_ITEMS.find((entry) => normalizePath(entry.href) === href);
  const prefixes = item && item.matchPrefixes.length > 0 ? item.matchPrefixes : [href];

  return prefixes.some((rawPrefix) => {
    const prefix = normalizePath(rawPrefix);
    return path === prefix || path.startsWith(`${prefix}/`);
  });
}

/** Resolve the active navigation item for a route (or null on utility/unknown routes). */
export function getActiveNavItem(currentPath: string): NavItem | null {
  return NAV_ITEMS.find((item) => isNavItemActive(currentPath, item.href)) ?? null;
}
