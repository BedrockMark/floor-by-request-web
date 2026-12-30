import { useMemo, useRef, useState } from "preact/hooks";
import { audio } from "../lib/audio";
import { publishInspect } from "../lib/inspectBus";
import { paginateItems } from "../lib/pagination";
import { getSynergyItems, wiki } from "../lib/wikiData";
import BrassPlaqueCard from "./BrassPlaqueCard";
import PaginationBar from "./PaginationBar";

const FLOORS = wiki.items.filter((i) => i.slot === "floor");
const PAGE_SIZE = 6;

export default function TowerDirectory() {
  const [openId, setOpenId] = useState<string | null>(null);
  const [gossipIndex, setGossipIndex] = useState<Record<string, number>>({});
  const [page, setPage] = useState<number>(1);
  const [showAll, setShowAll] = useState<boolean>(false);
  const topRef = useRef<HTMLDivElement | null>(null);

  const slice = useMemo(
    () => paginateItems(FLOORS, page, PAGE_SIZE, showAll),
    [page, showAll],
  );

  const toggleFloor = (id: string, chimeIndex: number | null, name: string, rule: string) => {
    if (chimeIndex !== null) {
      audio.playChime(chimeIndex);
    }
    publishInspect({ id, name, rule, slot: "floor" });
    setOpenId((prev) => (prev === id ? null : id));
  };

  const nextGossip = (id: string, total: number) => {
    audio.play("chat");
    setGossipIndex((prev) => ({ ...prev, [id]: ((prev[id] ?? 0) + 1) % total }));
  };

  const changePage = (nextPage: number, scrollTop = false) => {
    setPage(nextPage);
    setOpenId(null);
    if (scrollTop) {
      topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div ref={topRef} style={{ display: "flex", flexDirection: "column", gap: "12px", scrollMarginTop: "96px" }}>
      <p class="body-dim" style={{ margin: 0, fontSize: "13px" }}>
        Click any floor cutaway to ring its pentatonic elevator chime and inspect its brass plaque, rule, and rider gossip.
      </p>

      <PaginationBar
        page={slice.page}
        totalPages={slice.totalPages}
        totalItems={slice.totalItems}
        startIndex={slice.startIndex}
        endIndex={slice.endIndex}
        showAll={slice.showAll}
        itemLabel="floors"
        onPageChange={(p) => changePage(p, false)}
        onToggleShowAll={() => {
          setShowAll((v) => !v);
          setPage(1);
        }}
      />

      <div style={{ display: "flex", flexDirection: "column", border: "2px solid var(--edge)", background: "var(--ink-deep)" }}>
        {slice.items.map((floor, idx) => {
          const floorNumber = (slice.startIndex - 1) + idx + 1;
          const isOpen = openId === floor.id;
          const roomSrc = floor.media?.kind === "room" ? floor.media.src : "";
          const { outgoing, incoming } = getSynergyItems(floor.id);
          const links = [...outgoing, ...incoming.filter((x) => !outgoing.some((o) => o.id === x.id))];
          const gIdx = gossipIndex[floor.id] ?? 0;
          const quote = floor.gossip[gIdx] ?? "";

          return (
            <div
              key={floor.id}
              style={{
                borderBottom: idx < slice.items.length - 1 ? "4px solid var(--edge)" : "none",
              }}
            >
              <button
                type="button"
                onClick={() => toggleFloor(floor.id, floor.chimeIndex, floor.name, floor.rule)}
                onMouseEnter={() =>
                  publishInspect({ id: floor.id, name: floor.name, rule: floor.rule, slot: "floor" })
                }
                onFocus={() =>
                  publishInspect({ id: floor.id, name: floor.name, rule: floor.rule, slot: "floor" })
                }
                aria-expanded={isOpen}
                style={{
                  position: "relative",
                  display: "block",
                  width: "100%",
                  padding: 0,
                  border: "none",
                  background: "var(--ink)",
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                {roomSrc && (
                  <img
                    src={roomSrc}
                    alt={`${floor.name} hotel floor cutaway`}
                    width={768}
                    height={128}
                    loading="lazy"
                    class="pixel-art"
                    style={{
                      width: "100%",
                      height: "auto",
                      aspectRatio: "6 / 1",
                      outline: isOpen ? "2px solid var(--brass)" : "none",
                      outlineOffset: "-2px",
                    }}
                  />
                )}
                <span
                  class="brass-sign brass-sign--room"
                  style={{ position: "absolute", top: "6px", right: "6px", fontSize: "18px" }}
                >
                  <span class="brass-sign__num">{floorNumber}</span>
                  <span>{floor.name}</span>
                </span>
                <span
                  class="slot-pill"
                  style={{
                    position: "absolute",
                    bottom: "6px",
                    left: "6px",
                    background: "rgba(44, 42, 66, 0.9)",
                    color: isOpen ? "var(--good)" : "var(--paper)",
                  }}
                >
                  {floor.id} · {isOpen ? "OPEN ▲" : "INSPECT ▼"}
                </span>
              </button>

              {isOpen && (
                <div
                  style={{
                    padding: "14px",
                    background: "var(--ink)",
                    borderTop: "2px solid var(--brass)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                  }}
                >
                  <BrassPlaqueCard
                    id={floor.id}
                    name={floor.name}
                    summary={floor.summary}
                    credit={floor.credit}
                    slot="Floor"
                    compact
                  />

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px", alignItems: "start" }}>
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                      <div class="px-label" style={{ color: "var(--brass)" }}>FLOOR RULE</div>
                      <p class="body-copy" style={{ margin: 0, fontWeight: 600 }}>
                        {floor.rule}
                      </p>
                      {links.length > 0 && (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }}>
                          <span class="px-label">SYNERGY:</span>
                          {links.map((l) => (
                            <a key={l.id} href={`/item/${l.id}`} class="slot-pill" style={{ color: "var(--good)", borderColor: "var(--good)" }}>
                              No. {l.id} {l.name}
                            </a>
                          ))}
                        </div>
                      )}
                    </div>

                    {quote && (
                      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                        <blockquote class="speech-bubble" style={{ margin: 0 }}>
                          “{quote}”
                        </blockquote>
                        {floor.gossip.length > 1 && (
                          <div>
                            <button
                              type="button"
                              class="px-btn px-btn--sm"
                              onClick={() => nextGossip(floor.id, floor.gossip.length)}
                            >
                              NEXT GOSSIP ({gIdx + 1}/{floor.gossip.length})
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid var(--edge)", paddingTop: "10px" }}>
                    <span class="body-dim" style={{ fontSize: "12px" }}>
                      Front Desk code: <strong style={{ color: "var(--brass)" }}>{floor.id}</strong>
                    </span>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                      <a class="px-btn px-btn--sm" href={`/front-desk?code=${floor.id}`}>
                        KEYPAD LOOKUP
                      </a>
                      <a class="px-btn px-btn--sm px-btn--brass" href={`/item/${floor.id}`}>
                        OPEN FULL DOSSIER →
                      </a>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <PaginationBar
        page={slice.page}
        totalPages={slice.totalPages}
        totalItems={slice.totalItems}
        startIndex={slice.startIndex}
        endIndex={slice.endIndex}
        showAll={slice.showAll}
        itemLabel="floors"
        onPageChange={(p) => changePage(p, true)}
        onToggleShowAll={() => {
          setShowAll((v) => !v);
          setPage(1);
        }}
      />

      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <a class="px-btn px-btn--sm" href="/wiki?slot=floor">
          FILTER FLOORS IN FULL WIKI →
        </a>
      </div>
    </div>
  );
}
