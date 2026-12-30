import { describe, expect, it } from "vitest";
import {
  NAV_ITEMS,
  getAdjacentNavItems,
  getActiveNavItem,
  getGroupedNav,
  isNavItemActive,
  normalizePath,
} from "./navigation";
import { paginateItems } from "./pagination";

describe("Navigation directory & route matching", () => {
  it("normalizes trailing slashes consistently", () => {
    expect(normalizePath("/")).toBe("/");
    expect(normalizePath("/wiki/")).toBe("/wiki");
    expect(normalizePath("/front-desk///")).toBe("/front-desk");
  });

  it("matches exact routes and maps /item/* under Full Wiki", () => {
    expect(isNavItemActive("/", "/")).toBe(true);
    expect(isNavItemActive("/training", "/")).toBe(false);
    expect(isNavItemActive("/item/F06", "/wiki")).toBe(true);
    expect(isNavItemActive("/item/F06/", "/wiki")).toBe(true);
    expect(getActiveNavItem("/item/F21")?.href).toBe("/wiki");
    expect(getActiveNavItem("/404")).toBeNull();
  });

  it("groups every navigation item without loss or duplication", () => {
    const grouped = getGroupedNav();
    const flattened = grouped.flatMap((g) => g.items);
    expect(flattened.length).toBe(NAV_ITEMS.length);
    const uniqueHrefs = new Set(flattened.map((i) => i.href));
    expect(uniqueHrefs.size).toBe(NAV_ITEMS.length);
  });

  it("computes sequential prev/next floor pagination cleanly", () => {
    const first = getAdjacentNavItems("/");
    expect(first.prev).toBeNull();
    expect(first.next?.href).toBe("/training");

    const middle = getAdjacentNavItems("/floors");
    expect(middle.prev?.href).toBe("/front-desk");
    expect(middle.next?.href).toBe("/office");

    const last = getAdjacentNavItems("/privacy");
    expect(last.prev?.href).toBe("/changelog");
    expect(last.next).toBeNull();
  });
});

describe("Pagination slicing helper", () => {
  const sample = Array.from({ length: 20 }, (_, i) => i + 1);

  it("slices bounded pages and clamps out-of-range page numbers", () => {
    const p1 = paginateItems(sample, 1, 8);
    expect(p1.items).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(p1.totalPages).toBe(3);
    expect(p1.startIndex).toBe(1);
    expect(p1.endIndex).toBe(8);

    const pLast = paginateItems(sample, 99, 8);
    expect(pLast.page).toBe(3);
    expect(pLast.items).toEqual([17, 18, 19, 20]);
    expect(pLast.startIndex).toBe(17);
    expect(pLast.endIndex).toBe(20);

    const pLow = paginateItems(sample, 0, 8);
    expect(pLow.page).toBe(1);
  });

  it("returns all items cleanly when showAll is true or list is empty", () => {
    const all = paginateItems(sample, 2, 8, true);
    expect(all.items.length).toBe(20);
    expect(all.startIndex).toBe(1);
    expect(all.endIndex).toBe(20);

    const empty = paginateItems([], 1, 8);
    expect(empty.items).toEqual([]);
    expect(empty.totalPages).toBe(1);
    expect(empty.startIndex).toBe(0);
    expect(empty.endIndex).toBe(0);
  });
});
