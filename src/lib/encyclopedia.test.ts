import { describe, expect, it } from "vitest";
import {
  ARTICLES_BY_SLUG,
  CHANGE_KEY_ARTICLES,
  SLOT_ARTICLE_SLUGS,
  WIKI_ARTICLES,
  WIKI_CATEGORIES,
  getArticlesByCategory,
  getItemMechanics,
  getItemNumberMeta,
  searchEncyclopedia,
  traitArticleSlug,
} from "./encyclopedia";
import { SLOT_ORDER, itemsById, wiki } from "./wikiData";

describe("Hotel Encyclopedia taxonomy & data integrity", () => {
  it("gives every category at least two articles and unique slugs across the whole wiki", () => {
    const slugs = WIKI_ARTICLES.map((a) => a.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(WIKI_ARTICLES.length).toBeGreaterThanOrEqual(35);

    for (const cat of WIKI_CATEGORIES) {
      expect(getArticlesByCategory(cat.id).length).toBeGreaterThanOrEqual(2);
    }
  });

  it("provides a dedicated article for every trait and every item slot in wiki.json", () => {
    for (const traitId of Object.keys(wiki.traits.traits)) {
      const slug = traitArticleSlug(traitId);
      const article = ARTICLES_BY_SLUG[slug];
      expect(article, `missing trait article ${slug}`).toBeDefined();
      expect(article.category).toBe("traits");
      expect(article.traitId).toBe(traitId);
    }

    for (const slot of SLOT_ORDER) {
      const slug = SLOT_ARTICLE_SLUGS[slot];
      const article = ARTICLES_BY_SLUG[slug];
      expect(article, `missing slot article ${slug}`).toBeDefined();
      expect(article.category).toBe("catalogue");
      expect(article.slotId).toBe(slot);
    }
  });

  it("resolves every relatedSlug and CHANGE_KEY_ARTICLES target to a real article", () => {
    for (const article of WIKI_ARTICLES) {
      for (const rel of article.relatedSlugs) {
        expect(ARTICLES_BY_SLUG[rel], `${article.slug} links to missing ${rel}`).toBeDefined();
      }
    }
    for (const [key, slug] of Object.entries(CHANGE_KEY_ARTICLES)) {
      expect(ARTICLES_BY_SLUG[slug], `change key ${key} maps to missing ${slug}`).toBeDefined();
    }
    // Every key in core/limits.json should be mapped to an attribute article
    for (const key of [...Object.keys(wiki.limits.times), ...Object.keys(wiki.limits.plus)]) {
      expect(CHANGE_KEY_ARTICLES[key], `limit key ${key} missing article mapping`).toBeDefined();
    }
  });

  it("ranks exact attribute, trait, and mechanic searches accurately", () => {
    expect(searchEncyclopedia("patience")[0]?.article.slug).toBe("patience");
    expect(searchEncyclopedia("sweep")[0]?.article.slug).toBe("sweep");
    expect(searchEncyclopedia("vip")[0]?.article.slug).toBe("trait-vip");
    expect(searchEncyclopedia("coasting")[0]?.article.slug).toBe("coasting");
    expect(searchEncyclopedia("perfect stop")[0]?.article.slug).toBe("perfect-stops");
    expect(searchEncyclopedia("save code")[0]?.article.slug).toBe("save-codes");
    expect(searchEncyclopedia("")).toEqual([]);
  });

  it("formats item numbers with readable labels and resolves item mechanics cleanly", () => {
    const jailQuiet = getItemNumberMeta("F06", "quiet", 12);
    expect(jailQuiet.label).toContain("Quiet");
    expect(jailQuiet.formatted).toBe("12 s");
    expect(jailQuiet.articleSlug).toBe("spawning-and-queues");

    const jailMechs = getItemMechanics(itemsById.F06).map((a) => a.slug);
    expect(jailMechs).toContain("floors");
    expect(jailMechs).toContain("trait-robber");

    const turboMechs = getItemMechanics(itemsById.F22).map((a) => a.slug);
    expect(turboMechs).toContain("parts");
    expect(turboMechs).toContain("lift-speed");
    expect(turboMechs).toContain("coasting");
    expect(turboMechs).toContain("the-office");
  });
});
