import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { audio } from "../lib/audio";
import {
  ARTICLES_BY_SLUG,
  CATEGORIES_BY_ID,
  SLOT_ARTICLE_SLUGS,
  getArticlesByCategory,
  searchEncyclopedia,
  traitArticleSlug,
} from "../lib/encyclopedia";
import type { WikiCategoryId } from "../lib/encyclopedia";
import { readRegister, sorts, traits, versions } from "../lib/register";
import type { ItemSlot, WikiItem } from "../lib/types";
import { SLOT_LABELS, SLOT_ORDER, TRAIT_LABELS, formatMoney, wiki } from "../lib/wikiData";
import SpriteStrip from "./SpriteStrip";
import WikiIconView from "./WikiIconView";

/** Display order for the 7 Stardew-style portal boxes (pairs half-width boxes cleanly on desktop). */
const PORTAL_ORDER: Array<{ id: WikiCategoryId; wide?: boolean }> = [
  { id: "basics" },
  { id: "attributes" },
  { id: "economy" },
  { id: "systems" },
  { id: "traits", wide: true },
  { id: "catalogue", wide: true },
  { id: "world", wide: true },
];

function RegisterEntry({ item }: { item: WikiItem }) {
  const media = item.media;
  const room = media?.kind === "room" ? media.src : media?.kind === "look" ? media.roomSrc : null;
  return (
    <a href={"/item/" + item.id} class={"register-entry" + (room ? " with-room" : "")}>
      {room && <img class="register-room" src={room} width="768" height="128" loading="lazy" alt="" />}
      {!room && (
        <span class={"register-object " + item.slot} aria-hidden="true">
          {media?.kind === "portrait" && <img src={media.src} width="72" height="96" loading="lazy" alt="" />}
          {media?.kind === "strip" && <SpriteStrip {...media} scale={media.frame[1] <= 24 ? 3 : 1} alt={item.name} />}
          {media?.kind === "sound" && "♫"}
        </span>
      )}
      <span class="register-name">
        <strong>{item.name}</strong>
        <span>
          {SLOT_LABELS[item.slot]}
          {item.traits.map((t) => " · " + (TRAIT_LABELS[t] ?? t))}
          {item.price !== null && " · " + formatMoney(item.price)}
        </span>
      </span>
      <span class="register-code">{item.id}</span>
      <span class="register-rule">{item.rule}</span>
    </a>
  );
}

function EncyclopediaPortal() {
  return (
    <section class="wiki-portal" aria-label="Encyclopedia categories">
      <div class="wiki-portal__header">
        <div>
          <h2>Encyclopedia by category</h2>
          <p>Every lift attribute, scoring rule, trait, item slot, and run system — click any entry for exact numbers.</p>
        </div>
        <a class="wiki-portal__jump" href="#register-items">
          Jump to {wiki.meta.totalItems}-item register ↓
        </a>
      </div>
      <div class="wiki-portal__grid">
        {PORTAL_ORDER.map(({ id, wide }) => {
          const cat = CATEGORIES_BY_ID[id];
          if (!cat) return null;
          const articles = getArticlesByCategory(id);
          return (
            <section
              key={cat.id}
              class={"portal-box" + (wide ? " portal-box--wide" : "")}
              style={{ "--cat-accent": cat.accent } as Record<string, string>}
              aria-labelledby={`cat-${cat.id}`}
            >
              <header class="portal-box__head">
                <WikiIconView icon={cat.icon} size="md" />
                <div class="portal-box__title">
                  <h3 id={`cat-${cat.id}`}>{cat.title}</h3>
                  <span>{cat.subtitle}</span>
                </div>
              </header>
              <div class="portal-entries">
                {articles.map((article) => (
                  <a key={article.slug} href={`/wiki/${article.slug}`} class="portal-entry">
                    <WikiIconView icon={article.icon} size="sm" />
                    <span class="portal-entry__body">
                      <span class="portal-entry__name">{article.shortTitle}</span>
                      {article.badge && <span class="portal-entry__badge">{article.badge}</span>}
                    </span>
                  </a>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </section>
  );
}

export default function WikiCatalogue() {
  // Static HTML renders both the category portal and all items. Apply browser URL after hydration.
  const [result, setResult] = useState(() => readRegister("?view=all"));
  const [hydrated, setHydrated] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const editing = useRef(false);
  const { q, slot, trait, version, sort, page, totalItems, totalPages, showAll } = result;
  const active = [slot, trait, version, sort].filter(Boolean).length;

  const isFiltered = hydrated && Boolean(q || active > 0 || showAll || page > 1);
  const showPortal = !isFiltered;
  const cleanQ = q.trim().toLowerCase();
  const articleHits = cleanQ ? searchEncyclopedia(cleanQ, 6) : [];
  const exactItemMatch =
    Boolean(cleanQ) &&
    result.items.some((item) => item.id.toLowerCase() === cleanQ || item.name.toLowerCase() === cleanQ);
  const primaryArticleMatch =
    articleHits.length > 0 &&
    (totalItems === 0 || (!exactItemMatch && articleHits[0].score >= 60));

  const contextArticle =
    !q.trim() && slot && slot in SLOT_ARTICLE_SLUGS
      ? ARTICLES_BY_SLUG[SLOT_ARTICLE_SLUGS[slot as ItemSlot]]
      : !q.trim() && trait
        ? ARTICLES_BY_SLUG[traitArticleSlug(trait)]
        : undefined;

  useLayoutEffect(() => {
    function restore() {
      editing.current = false;
      setResult(readRegister(location.search));
      setHydrated(true);
    }
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  function update(key: string, value: string) {
    const params = new URLSearchParams(result.search);
    params.delete("page");
    params.set(key, value);
    const next = readRegister(params.toString());
    // One Back step per search, not per keystroke.
    const url = location.pathname + next.search;
    if (key === "q" && editing.current) history.replaceState(null, "", url);
    else history.pushState(null, "", url);
    editing.current = key === "q";
    setResult(next);
    if (key !== "q") audio.play("choose");
  }

  function clear() {
    editing.current = false;
    setExpanded(false);
    setResult(readRegister(""));
    history.pushState(null, "", location.pathname);
    field.current?.focus();
  }

  function turnPage(target: number) {
    update("page", String(target));
    field.current?.focus({ preventScroll: true });
    field.current?.scrollIntoView({ block: "start" });
  }

  const countLabel =
    q.trim() && articleHits.length > 0
      ? `${articleHits.length} ${articleHits.length === 1 ? "guide" : "guides"} · ${totalItems} ${totalItems === 1 ? "item" : "items"}`
      : `${totalItems} ${totalItems === 1 ? "entry" : "entries"}`;

  return (
    <div class="register">
      <div
        class="register-tools needs-js"
        role="search"
        onKeyDown={(event) => {
          if (event.key === "Escape" && expanded) {
            event.preventDefault();
            setExpanded(false);
            toggle.current?.focus();
          }
        }}
      >
        <div class="register-query">
          <label>
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="8" cy="8" r="6" /><path d="m12 12 6 6" />
            </svg>
            <input
              ref={field}
              type="search"
              aria-label="Search the register"
              value={q}
              autoComplete="off"
              placeholder="Patience, VIP, Sweep, Jail, F06…"
              onInput={(event) => update("q", event.currentTarget.value)}
              onBlur={() => { editing.current = false; }}
            />
          </label>
          <button
            type="button"
            ref={toggle}
            class="register-toggle"
            aria-expanded={expanded}
            aria-controls="filters"
            onClick={() => setExpanded(!expanded)}
          >
            Filters{active ? " (" + active + ")" : ""}
          </button>
        </div>
        <div class="register-filters" id="filters" data-open={expanded}>
          <label>
            Type
            <select value={slot} onChange={(event) => update("slot", event.currentTarget.value)}>
              <option value="">All types</option>
              {SLOT_ORDER.map((s) => (
                <option key={s} value={s}>{SLOT_LABELS[s]} ({wiki.meta.slotCounts[s] ?? 0})</option>
              ))}
            </select>
          </label>
          <label>
            Trait
            <select value={trait} onChange={(event) => update("trait", event.currentTarget.value)}>
              <option value="">Any trait</option>
              {traits.map((t) => (
                <option key={t} value={t}>{TRAIT_LABELS[t] ?? t}</option>
              ))}
            </select>
          </label>
          <label>
            Version
            <select value={version} onChange={(event) => update("version", event.currentTarget.value)}>
              <option value="">All versions</option>
              {versions.map((v) => <option key={v} value={v}>v{v}</option>)}
            </select>
          </label>
          <label>
            Sort by
            <select value={sort} onChange={(event) => update("sort", event.currentTarget.value)}>
              <option value="">Code</option>
              {sorts.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
        </div>
        <div class="register-count">
          <span role="status">{countLabel}</span>
          {(q || active > 0) && <button type="button" onClick={clear}>Clear all</button>}
          {(totalPages > 1 || showAll) && (
            <button type="button" class="register-view" onClick={() => update("view", showAll ? "" : "all")}>
              {showAll ? "Show pages" : "Show all items"}
            </button>
          )}
        </div>
        {contextArticle && (
          <div class="register-context-banner">
            <span>Want exact rules &amp; comparisons for <strong>{contextArticle.title}</strong>?</span>
            <a href={`/wiki/${contextArticle.slug}`}>Read the {contextArticle.shortTitle} guide →</a>
          </div>
        )}
      </div>

      {showPortal && <EncyclopediaPortal />}

      {primaryArticleMatch && (
        <section class="wiki-hits" aria-label="Matching mechanics and traits">
          <div class="wiki-hits__label">Mechanics, attributes &amp; traits</div>
          <div class="wiki-hits__grid">
            {articleHits.slice(0, totalItems > 0 ? 3 : 6).map(({ article }) => {
              const cat = CATEGORIES_BY_ID[article.category];
              return (
                <a key={article.slug} href={`/wiki/${article.slug}`} class="wiki-hit">
                  <WikiIconView icon={article.icon} size="sm" />
                  <span class="wiki-hit__text">
                    <span class="wiki-hit__head">
                      <strong>{article.title}</strong>
                      <span>{cat?.title}{article.badge ? " · " + article.badge : ""}</span>
                    </span>
                    <span class="wiki-hit__summary">{article.summary}</span>
                  </span>
                </a>
              );
            })}
          </div>
        </section>
      )}

      {showPortal && (
        <div class="register-section-head" id="register-items">
          <h2>Hotel register ({wiki.meta.totalItems} items)</h2>
          <span>Every floor, rider, upgrade, event, and code</span>
        </div>
      )}

      <div class="register-paper">
        {result.items.map((item) => <RegisterEntry key={item.id} item={item} />)}
        {totalItems === 0 && articleHits.length === 0 && (
          <div class="register-empty">
            <strong>No matching entries.</strong>
            <p>Try searching a mechanic (Patience, Sweep, Coasting), a trait (VIP, Sweaty), or a code (F06).</p>
            <button type="button" onClick={clear}>Reset search</button>
          </div>
        )}
      </div>

      {!primaryArticleMatch && articleHits.length > 0 && (
        <section class="wiki-hits wiki-hits--compact" aria-label="Related mechanics and traits">
          <div class="wiki-hits__label">Related guides</div>
          <div class="wiki-hits__chips">
            {articleHits.slice(0, 5).map(({ article }) => (
              <a key={article.slug} href={`/wiki/${article.slug}`} class="wiki-hit-chip">
                <WikiIconView icon={article.icon} size="sm" />
                <span>{article.shortTitle}</span>
              </a>
            ))}
          </div>
        </section>
      )}

      {!showAll && totalPages > 1 && (
        <nav class="register-pages" aria-label="Register pages">
          <button type="button" disabled={page === 1} onClick={() => turnPage(page - 1)}>Previous</button>
          <select aria-label="Page" value={page} onChange={(event) => turnPage(Number(event.currentTarget.value))}>
            {Array.from({ length: totalPages }, (_, i) => (
              <option value={i + 1} key={i}>{i + 1} of {totalPages}</option>
            ))}
          </select>
          <button type="button" disabled={page === totalPages} onClick={() => turnPage(page + 1)}>Next</button>
        </nav>
      )}
    </div>
  );
}
