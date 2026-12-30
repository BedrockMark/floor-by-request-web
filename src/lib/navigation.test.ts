import { describe, expect, it } from "vitest";
import {
  NAV_ITEMS,
  getActiveNavItem,
  isNavItemActive,
  normalizePath,
} from "./navigation";
import { paginateItems } from "./pagination";

describe("Navigation directory & route matching", () => {
  it("defines exactly 5 distinct top-level navigation items", () => {
    expect(NAV_ITEMS.length).toBe(5);
    const hrefs = NAV_ITEMS.map((item) => item.href);
    expect(hrefs).toEqual(["/", "/training", "/guide", "/wiki", "/suggest"]);
    expect(new Set(hrefs).size).toBe(5);
  });

  it("normalizes trailing slashes consistently", () => {
    expect(normalizePath("/")).toBe("/");
    expect(normalizePath("/wiki/")).toBe("/wiki");
    expect(normalizePath("/front-desk///")).toBe("/front-desk");
  });

  it("matches exact routes and groups related sub-routes under single entries", () => {
    expect(isNavItemActive("/", "/")).toBe(true);
    expect(isNavItemActive("/training", "/")).toBe(false);

    expect(getActiveNavItem("/")?.label).toBe("Lobby");
    expect(getActiveNavItem("/training")?.label).toBe("Practice");
    expect(getActiveNavItem("/clash")?.label).toBe("Practice");
    expect(getActiveNavItem("/guide")?.label).toBe("Guide");

    expect(getActiveNavItem("/wiki")?.label).toBe("Wiki");
    expect(getActiveNavItem("/wiki/patience")?.label).toBe("Wiki");
    expect(getActiveNavItem("/wiki/trait-vip")?.label).toBe("Wiki");
    expect(getActiveNavItem("/wiki/floors")?.label).toBe("Wiki");
    expect(getActiveNavItem("/item/F06")?.label).toBe("Wiki");
    expect(getActiveNavItem("/item/F06/")?.label).toBe("Wiki");
    expect(getActiveNavItem("/floors")?.label).toBe("Wiki");
    expect(getActiveNavItem("/office")?.label).toBe("Wiki");
    expect(getActiveNavItem("/front-desk")?.label).toBe("Wiki");

    expect(getActiveNavItem("/suggest")?.label).toBe("Suggest");

    expect(getActiveNavItem("/changelog")).toBeNull();
    expect(getActiveNavItem("/privacy")).toBeNull();
    expect(getActiveNavItem("/404")).toBeNull();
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
