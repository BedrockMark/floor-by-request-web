import { useMemo, useRef, useState } from "preact/hooks";
import { audio } from "../lib/audio";
import { publishInspect } from "../lib/inspectBus";
import { paginateItems } from "../lib/pagination";
import type { ItemSlot } from "../lib/types";
import { SLOT_LABELS, wiki } from "../lib/wikiData";
import JukeboxPlayer from "./JukeboxPlayer";
import PaginationBar from "./PaginationBar";
import SpriteStrip from "./SpriteStrip";

type OfficeTab = "all" | "part" | "event" | "rule" | "special";

const OFFICE_SLOTS: ItemSlot[] = ["luggage", "part", "event", "rule", "look", "sound", "fix"];
const OFFICE_ITEMS = wiki.items.filter((i) => OFFICE_SLOTS.includes(i.slot));
const PAGE_SIZE = 6;

const TABS: Array<{ key: OfficeTab; label: string }> = [
  { key: "all", label: "All Office & Extras" },
  { key: "part", label: "Parts & Luggage" },
  { key: "event", label: "Shift Events" },
  { key: "rule", label: "House Rules" },
  { key: "special", label: "Looks / Sound / Fix" },
];

export default function OfficeShowcase() {
  const [tab, setTab] = useState<OfficeTab>("all");
  const [page, setPage] = useState<number>(1);
  const [showAll, setShowAll] = useState<boolean>(false);
  const topRef = useRef<HTMLDivElement | null>(null);

  const visible = useMemo(
    () =>
      OFFICE_ITEMS.filter((item) => {
        if (tab === "all") return true;
        if (tab === "part") return item.slot === "part" || item.slot === "luggage";
        if (tab === "event") return item.slot === "event";
        if (tab === "rule") return item.slot === "rule";
        return item.slot === "look" || item.slot === "sound" || item.slot === "fix";
      }),
    [tab],
  );

  const slice = useMemo(
    () => paginateItems(visible, page, PAGE_SIZE, showAll),
    [visible, page, showAll],
  );

  const changePage = (nextPage: number, scrollTop = false) => {
    setPage(nextPage);
    if (scrollTop) {
      topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div ref={topRef} style={{ display: "flex", flexDirection: "column", gap: "14px", scrollMarginTop: "96px" }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            class={`px-btn px-btn--sm ${tab === t.key ? "px-btn--brass" : ""}`}
            onClick={() => {
              audio.play("choose");
              setTab(t.key);
              setPage(1);
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <PaginationBar
        page={slice.page}
        totalPages={slice.totalPages}
        totalItems={slice.totalItems}
        startIndex={slice.startIndex}
        endIndex={slice.endIndex}
        showAll={slice.showAll}
        itemLabel="entries"
        onPageChange={(p) => changePage(p, false)}
        onToggleShowAll={() => {
          setShowAll((v) => !v);
          setPage(1);
        }}
      />

      {/* Office Ledger Rows styled directly from docs/page/office.png */}
      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
        {slice.items.map((item) => (
          <a
            key={item.id}
            href={`/item/${item.id}`}
            class="px-panel"
            style={{
              padding: "12px 14px",
              display: "grid",
              gridTemplateColumns: "auto minmax(0, 1fr) auto",
              alignItems: "center",
              gap: "14px",
              borderColor: "var(--edge-light)",
              textDecoration: "none",
            }}
            onMouseEnter={() =>
              publishInspect({ id: item.id, name: item.name, rule: item.rule, slot: item.slot })
            }
            onFocus={() =>
              publishInspect({ id: item.id, name: item.name, rule: item.rule, slot: item.slot })
            }
          >
            {/* Sprite / Visual Preview Box */}
            <div
              style={{
                width: "76px",
                height: "68px",
                background: "var(--ink-deep)",
                border: "2px solid var(--edge)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
                flexShrink: 0,
              }}
            >
              {item.media?.kind === "strip" && (
                <SpriteStrip
                  src={item.media.src}
                  frame={item.media.frame}
                  ms={item.media.ms}
                  first={item.media.first}
                  count={item.media.count}
                  sheetWidth={item.media.sheetWidth}
                  sheetHeight={item.media.sheetHeight}
                  scale={item.media.frame[1] <= 20 ? 3 : item.media.frame[1] <= 62 ? 1 : 0.75}
                  alt={item.name}
                />
              )}
              {item.media?.kind === "look" && item.media.carSrc && (
                <img
                  src={item.media.carSrc}
                  alt={item.name}
                  class="pixel-art"
                  style={{ height: "58px", width: "auto" }}
                />
              )}
              {item.media?.kind === "sound" && (
                <span class="px-font" style={{ fontSize: "24px", color: "var(--brass)" }}>
                  ♪ WAV
                </span>
              )}
              {item.media?.kind === "portrait" && (
                <img
                  src={item.media.src}
                  alt={item.name}
                  width={96}
                  height={128}
                  class="pixel-art"
                  style={{ height: "62px", width: "auto" }}
                />
              )}
            </div>

            {/* Slot + Title + Rule */}
            <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: "3px" }}>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "10px" }}>
                <span class="px-font" style={{ fontSize: "18px", color: "var(--brass)", minWidth: "74px" }}>
                  {SLOT_LABELS[item.slot].toUpperCase()}
                </span>
                <span class="px-font" style={{ fontSize: "24px", color: "var(--paper)" }}>
                  No. {item.id} {item.name}
                </span>
              </div>
              <p style={{ margin: 0, fontSize: "13px", color: "var(--white)" }}>{item.rule}</p>
            </div>

            {/* Right Price / Tag */}
            <div style={{ textAlign: "right", flexShrink: 0 }}>
              {item.price !== null ? (
                <span class="price-tag" style={{ fontSize: "30px" }}>
                  ${item.price}
                </span>
              ) : (
                <span class="slot-pill" style={{ color: "var(--paper)" }}>
                  FREE
                </span>
              )}
            </div>
          </a>
        ))}
      </div>

      <PaginationBar
        page={slice.page}
        totalPages={slice.totalPages}
        totalItems={slice.totalItems}
        startIndex={slice.startIndex}
        endIndex={slice.endIndex}
        showAll={slice.showAll}
        itemLabel="entries"
        onPageChange={(p) => changePage(p, true)}
        onToggleShowAll={() => {
          setShowAll((v) => !v);
          setPage(1);
        }}
      />

      {/* Jukebox Audio Player */}
      <JukeboxPlayer />
    </div>
  );
}
