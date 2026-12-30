import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { audio } from "../lib/audio";
import { publishInspect } from "../lib/inspectBus";
import { paginateItems } from "../lib/pagination";
import type { ItemSlot, WikiItem } from "../lib/types";
import { SLOT_LABELS, SLOT_ORDER, TRAIT_LABELS, formatCredit, inkOnHex, wiki } from "../lib/wikiData";
import PaginationBar from "./PaginationBar";
import SpriteStrip from "./SpriteStrip";

type SortMode = "order" | "price-asc" | "price-desc" | "name";

const ALL_TRAITS = Object.keys(wiki.traits.traits);
const ALL_VERSIONS = Array.from(new Set(wiki.items.map((i) => i.version)));
const PAGE_SIZE = 8;

export default function WikiCatalogue() {
  const [query, setQuery] = useState("");
  const [slot, setSlot] = useState<"all" | ItemSlot>("all");
  const [trait, setTrait] = useState<string>("all");
  const [version, setVersion] = useState<string>("all");
  const [sort, setSort] = useState<SortMode>("order");
  const [page, setPage] = useState<number>(1);
  const [showAll, setShowAll] = useState<boolean>(false);
  const [hydrated, setHydrated] = useState<boolean>(false);
  const topRef = useRef<HTMLDivElement | null>(null);

  // Sync initial filters and page state from URL query params (?slot=floor&trait=vip&q=jail&page=2)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const pSlot = params.get("slot");
    const pTrait = params.get("trait");
    const pQ = params.get("q");
    const pVer = params.get("version");
    const pPage = Number.parseInt(params.get("page") ?? "", 10);
    const pView = params.get("view");

    if (pSlot && (pSlot === "all" || SLOT_ORDER.includes(pSlot as ItemSlot))) {
      setSlot(pSlot as "all" | ItemSlot);
    }
    if (pTrait && (pTrait === "all" || ALL_TRAITS.includes(pTrait))) {
      setTrait(pTrait);
    }
    if (pQ) setQuery(pQ);
    if (pVer && (pVer === "all" || ALL_VERSIONS.includes(pVer))) {
      setVersion(pVer);
    }
    if (pView === "all") {
      setShowAll(true);
    } else if (Number.isFinite(pPage) && pPage > 1) {
      setPage(pPage);
    }
    setHydrated(true);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = wiki.items.filter((item) => {
      if (slot !== "all" && item.slot !== slot) return false;
      if (trait !== "all" && !item.traits.includes(trait)) return false;
      if (version !== "all" && item.version !== version) return false;
      if (q) {
        const hay = [
          item.id,
          item.name,
          item.rule,
          item.summary,
          item.want,
          item.slot,
          ...item.gossip,
          ...item.traits,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sort === "name") {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sort === "price-asc") {
      return [...list].sort((a, b) => (a.price ?? 9999) - (b.price ?? 9999));
    }
    if (sort === "price-desc") {
      return [...list].sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    }
    return list;
  }, [query, slot, trait, version, sort]);

  const slice = useMemo(
    () => paginateItems(filtered, page, PAGE_SIZE, showAll),
    [filtered, page, showAll],
  );

  // Push active filters & page state back to URL cleanly
  useEffect(() => {
    if (!hydrated) return;
    const params = new URLSearchParams();
    if (slot !== "all") params.set("slot", slot);
    if (trait !== "all") params.set("trait", trait);
    if (version !== "all") params.set("version", version);
    if (query.trim()) params.set("q", query.trim());
    if (showAll) {
      params.set("view", "all");
    } else if (slice.page > 1) {
      params.set("page", String(slice.page));
    }
    const qs = params.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    window.history.replaceState(null, "", nextUrl);
  }, [hydrated, slot, trait, version, query, showAll, slice.page]);

  const inspectItem = (item: WikiItem) => {
    const firstTrait = item.traits[0];
    const traitColor = firstTrait ? `#${wiki.traits.traits[firstTrait]?.color ?? "ecc860"}` : undefined;
    const signIcon = item.media?.kind === "portrait" ? item.media.signIcon : null;
    publishInspect({
      id: item.id,
      name: item.name,
      rule: item.rule,
      slot: item.slot,
      trait: firstTrait,
      traitColor,
      signIcon,
    });
  };

  const resetFilters = () => {
    audio.play("choose");
    setQuery("");
    setSlot("all");
    setTrait("all");
    setVersion("all");
    setSort("order");
    setPage(1);
    setShowAll(false);
  };

  const goToPage = (nextPage: number, scrollTop = false) => {
    setPage(nextPage);
    if (scrollTop) {
      topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div ref={topRef} style={{ display: "flex", flexDirection: "column", gap: "16px", scrollMarginTop: "96px" }}>
      {/* Search & Controls */}
      <div class="px-panel--deep" style={{ padding: "14px", display: "flex", flexDirection: "column", gap: "12px" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "10px" }}>
          <label style={{ display: "flex", flexDirection: "column", gap: "4px", gridColumn: "span 2" }}>
            <span class="px-label">SEARCH CATALOGUE (ID, NAME, RULE, GOSSIP)</span>
            <input
              type="search"
              class="px-input"
              value={query}
              onInput={(e) => {
                setQuery((e.target as HTMLInputElement).value);
                setPage(1);
              }}
              placeholder="Try F06, Jail, VIP, Miso, Turbo..."
            />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <span class="px-label">VERSION</span>
            <select
              class="px-select"
              value={version}
              onChange={(e) => {
                setVersion((e.target as HTMLSelectElement).value);
                setPage(1);
              }}
            >
              <option value="all">All versions</option>
              {ALL_VERSIONS.map((v) => (
                <option key={v} value={v}>
                  v{v}
                </option>
              ))}
            </select>
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <span class="px-label">SORT BY</span>
            <select
              class="px-select"
              value={sort}
              onChange={(e) => {
                setSort((e.target as HTMLSelectElement).value as SortMode);
                setPage(1);
              }}
            >
              <option value="order">Catalogue Order</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="name">Name (A-Z)</option>
            </select>
          </label>
        </div>

        {/* Slot Tabs */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }} role="tablist" aria-label="Filter by item slot">
          <button
            type="button"
            class={`px-btn px-btn--sm ${slot === "all" ? "px-btn--brass" : ""}`}
            onClick={() => {
              audio.play("choose");
              setSlot("all");
              setPage(1);
            }}
          >
            All ({wiki.items.length})
          </button>
          {SLOT_ORDER.map((s) => {
            const count = wiki.meta.slotCounts[s] ?? 0;
            return (
              <button
                key={s}
                type="button"
                class={`px-btn px-btn--sm ${slot === s ? "px-btn--brass" : ""}`}
                onClick={() => {
                  audio.play("choose");
                  setSlot(s);
                  setPage(1);
                }}
              >
                {SLOT_LABELS[s]} ({count})
              </button>
            );
          })}
        </div>

        {/* Trait Chips */}
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px" }}>
          <span class="px-label" style={{ marginRight: "4px" }}>TRAIT:</span>
          <button
            type="button"
            class={`px-btn px-btn--sm ${trait === "all" ? "px-btn--active" : ""}`}
            onClick={() => {
              setTrait("all");
              setPage(1);
            }}
          >
            Any
          </button>
          {ALL_TRAITS.map((t) => {
            const def = wiki.traits.traits[t];
            const hex = `#${def.color}`;
            const active = trait === t;
            const ink = inkOnHex(hex);
            const inactiveColor = t === "robber" ? "#c8cde3" : hex;
            return (
              <button
                key={t}
                type="button"
                class="trait-chip"
                style={{
                  background: active ? hex : "var(--ink)",
                  color: active ? ink : inactiveColor,
                  borderColor: active ? "var(--brass)" : inactiveColor,
                  cursor: "pointer",
                }}
                onClick={() => {
                  audio.play("choose");
                  setTrait(active ? "all" : t);
                  setPage(1);
                }}
              >
                {t !== "plain" && (
                  <span
                    class="trait-chip__icon"
                    style={{
                      backgroundColor: active ? ink : inactiveColor,
                      maskImage: `url('/assets/made/traits/${t}.png')`,
                      WebkitMaskImage: `url('/assets/made/traits/${t}.png')`,
                    }}
                  />
                )}
                <span>{TRAIT_LABELS[t] ?? t}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Header + Top Pagination */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
        <span class="px-font" style={{ fontSize: "15px", color: "var(--paper)" }}>
          Matched {filtered.length} of {wiki.items.length} items
        </span>
        {(query || slot !== "all" || trait !== "all" || version !== "all") && (
          <button type="button" class="px-btn px-btn--sm" onClick={resetFilters}>
            CLEAR FILTERS
          </button>
        )}
      </div>

      <PaginationBar
        page={slice.page}
        totalPages={slice.totalPages}
        totalItems={slice.totalItems}
        startIndex={slice.startIndex}
        endIndex={slice.endIndex}
        showAll={slice.showAll}
        itemLabel="items"
        onPageChange={(p) => goToPage(p, false)}
        onToggleShowAll={() => {
          setShowAll((v) => !v);
          setPage(1);
        }}
      />

      {/* Results Grid */}
      {slice.items.length === 0 ? (
        <div class="px-panel--deep" style={{ padding: "24px", textAlign: "center" }}>
          <p class="px-headline px-headline--sm" style={{ marginBottom: "8px" }}>
            No hotel items match those filters.
          </p>
          <p class="body-dim" style={{ margin: "0 0 14px" }}>
            Try clearing your search or switching slot tabs.
          </p>
          <button type="button" class="px-btn px-btn--sm px-btn--brass" onClick={resetFilters}>
            SHOW ALL ITEMS
          </button>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "12px" }}>
          {slice.items.map((item) => {
            const isFloor = item.slot === "floor" && item.media?.kind === "room";
            const isPortrait = item.media?.kind === "portrait";
            const isStrip = item.media?.kind === "strip";
            const isLook = item.media?.kind === "look";
            const isSound = item.media?.kind === "sound";

            return (
              <a
                key={item.id}
                href={`/item/${item.id}`}
                class="px-panel"
                style={{
                  gridColumn: isFloor ? "1 / -1" : undefined,
                  padding: "12px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                  textDecoration: "none",
                  borderColor: "var(--edge-light)",
                }}
                onMouseEnter={() => inspectItem(item)}
                onFocus={() => inspectItem(item)}
              >
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <span class="slot-pill">{SLOT_LABELS[item.slot]}</span>
                    <span class="px-font" style={{ fontSize: "16px", color: "var(--paper)" }}>
                      No. {item.id} {item.name}
                    </span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    {item.price !== null && <span class="price-tag">${item.price}</span>}
                    <span class="px-label">v{item.version}</span>
                  </div>
                </div>

                {/* Media showcase tailored by slot */}
                {isFloor && item.media?.kind === "room" && (
                  <div style={{ position: "relative", border: "2px solid var(--edge)", background: "var(--ink-deep)" }}>
                    <img
                      src={item.media.src}
                      alt={`${item.name} floor cutaway`}
                      width={item.media.width}
                      height={item.media.height}
                      loading="lazy"
                      class="pixel-art"
                      style={{ width: "100%", height: "auto", aspectRatio: "6 / 1" }}
                    />
                    <span
                      class="brass-sign brass-sign--room"
                      style={{ position: "absolute", top: "6px", right: "6px" }}
                    >
                      <span class="brass-sign__num">{(item.chimeIndex ?? 0) + 1}</span>
                      <span>{item.name}</span>
                    </span>
                  </div>
                )}

                {isPortrait && item.media?.kind === "portrait" && (
                  <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
                    <img
                      src={item.media.src}
                      alt={`${item.name} portrait card`}
                      width={item.media.width}
                      height={item.media.height}
                      loading="lazy"
                      class="pixel-art"
                      style={{ width: "72px", height: "96px", flexShrink: 0, border: "2px solid var(--edge)" }}
                    />
                    <div style={{ display: "flex", flexDirection: "column", gap: "6px", minWidth: 0 }}>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}>
                        {item.traits.map((t) => {
                          const def = wiki.traits.traits[t];
                          const bg = def ? `#${def.color}` : "#a9a5c4";
                          const ink = inkOnHex(bg);
                          const icon = item.media?.kind === "portrait" ? item.media.signIcon : null;
                          return (
                            <span key={t} class="trait-chip" style={{ background: bg, color: ink }}>
                              {icon && (
                                <span
                                  class="trait-chip__icon"
                                  style={{
                                    backgroundColor: ink,
                                    maskImage: `url('${icon}')`,
                                    WebkitMaskImage: `url('${icon}')`,
                                  }}
                                />
                              )}
                              <span>{TRAIT_LABELS[t] ?? t}</span>
                            </span>
                          );
                        })}
                      </div>
                      <p style={{ margin: 0, fontSize: "13.5px", color: "var(--white)" }}>{item.rule}</p>
                    </div>
                  </div>
                )}

                {isStrip && item.media?.kind === "strip" && (
                  <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                    <div
                      style={{
                        minWidth: "74px",
                        minHeight: "74px",
                        padding: "8px",
                        background: "var(--ink-deep)",
                        border: "1px solid var(--edge)",
                        borderRadius: "var(--radius-sm)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <SpriteStrip
                        src={item.media.src}
                        frame={item.media.frame}
                        ms={item.media.ms}
                        first={item.media.first}
                        count={item.media.count}
                        sheetWidth={item.media.sheetWidth}
                        sheetHeight={item.media.sheetHeight}
                        scale={item.media.frame[1] <= 24 ? 3 : 1}
                        alt={item.name}
                      />
                    </div>
                    <p style={{ margin: 0, fontSize: "13.5px", color: "var(--white)" }}>{item.rule}</p>
                  </div>
                )}

                {isLook && item.media?.kind === "look" && (
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {item.media.roomSrc && (
                      <img
                        src={item.media.roomSrc}
                        alt={`${item.name} lobby preview`}
                        width={768}
                        height={128}
                        loading="lazy"
                        class="pixel-art"
                        style={{ width: "100%", height: "auto", border: "1px solid var(--edge)" }}
                      />
                    )}
                    <p style={{ margin: 0, fontSize: "13.5px", color: "var(--white)" }}>{item.rule}</p>
                  </div>
                )}

                {isSound && (
                  <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                    <span class="px-panel--deep code-font" style={{ padding: "8px 12px", fontSize: "15px", fontWeight: 700, color: "var(--brass)" }}>
                      ♪ WAV
                    </span>
                    <p style={{ margin: 0, fontSize: "13.5px", color: "var(--white)" }}>{item.rule}</p>
                  </div>
                )}

                {isFloor && (
                  <p style={{ margin: 0, fontSize: "13.5px", color: "var(--white)" }}>{item.rule}</p>
                )}

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", borderTop: "1px solid var(--edge)", paddingTop: "8px", marginTop: "auto" }}>
                  <span class="body-dim" style={{ fontSize: "13px" }}>{item.summary}</span>
                  <span class="px-label" style={{ color: "var(--brass)", flexShrink: 0 }}>
                    {formatCredit(item.credit)}
                  </span>
                </div>
              </a>
            );
          })}
        </div>
      )}

      <PaginationBar
        page={slice.page}
        totalPages={slice.totalPages}
        totalItems={slice.totalItems}
        startIndex={slice.startIndex}
        endIndex={slice.endIndex}
        showAll={slice.showAll}
        itemLabel="items"
        onPageChange={(p) => goToPage(p, true)}
        onToggleShowAll={() => {
          setShowAll((v) => !v);
          setPage(1);
        }}
      />
    </div>
  );
}
