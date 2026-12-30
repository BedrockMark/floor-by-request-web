import { useEffect, useRef, useState } from "preact/hooks";
import type { TargetedMouseEvent } from "preact";
import { audio } from "../lib/audio";
import { linkedItems, wiki } from "../lib/wikiData";

// Stack floors bottom-to-top visually so F01 Lobby stays on ground stop 1.
const FLOORS_TOP_DOWN = [...wiki.items.filter((i) => i.slot === "floor")].reverse();

export default function TowerDirectory() {
  const [openId, setOpenId] = useState<string | null>(null);
  const [activeStop, setActiveStop] = useState<number>(FLOORS_TOP_DOWN.length);
  const rowRefs = useRef<Record<string, HTMLElement | null>>({});
  const triggerRefs = useRef<Record<string, HTMLAnchorElement | null>>({});

  useEffect(() => {
    let raf = 0;
    const updateActive = () => {
      raf = 0;
      const mid = window.innerHeight * 0.45;
      let bestDist = Infinity;
      let bestStop = 1;
      FLOORS_TOP_DOWN.forEach((floor, idx) => {
        const el = rowRefs.current[floor.id];
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const center = rect.top + rect.height / 2;
        const dist = Math.abs(center - mid);
        if (dist < bestDist) {
          bestDist = dist;
          bestStop = FLOORS_TOP_DOWN.length - idx;
        }
      });
      setActiveStop(bestStop);
    };

    const schedule = () => {
      if (!raf) raf = window.requestAnimationFrame(updateActive);
    };

    updateActive();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  const closeRoom = (id: string) => {
    setOpenId(null);
    triggerRefs.current[id]?.focus({ preventScroll: true });
  };

  const selectRoom = (
    event: TargetedMouseEvent<HTMLAnchorElement>,
    id: string,
    chimeIndex: number | null,
  ) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.button !== 0) {
      return;
    }
    event.preventDefault();
    if (openId === id) {
      setOpenId(null);
      return;
    }
    if (chimeIndex !== null) {
      audio.playChime(chimeIndex);
    }
    setOpenId(id);
    // Keep the selected strip visible above its note on narrow screens.
    requestAnimationFrame(() => {
      rowRefs.current[id]?.scrollIntoView({ behavior: "auto", block: "nearest" });
    });
  };

  return (
    <div
      class="cutaway"
      onKeyDown={(event) => {
        if (event.key === "Escape" && openId) {
          event.preventDefault();
          closeRoom(openId);
        }
      }}
    >
      <div class="cutaway-roof" aria-hidden="true">
        <div class="cutaway-motor" />
      </div>

      <div class="cutaway-body">
        <div class="cutaway-shaft" aria-hidden="true">
          <div class="cutaway-car">
            <img src="/assets/made/car/wood.png" alt="" width={64} height={61} />
            <span class="cutaway-car-num">{activeStop}</span>
          </div>
        </div>

        <div class="cutaway-stack">
          {FLOORS_TOP_DOWN.map((floor, idx) => {
            const stopNumber = FLOORS_TOP_DOWN.length - idx;
            const isOpen = openId === floor.id;
            const roomSrc = floor.media?.kind === "room" ? floor.media.src : "";
            const related = linkedItems(floor.id);
            const gossipLine = floor.gossip[0] ?? floor.summary;

            return (
              <section
                key={floor.id}
                class="cutaway-floor"
                ref={(el) => {
                  rowRefs.current[floor.id] = el;
                }}
              >
                <a
                  href={"/item/" + floor.id}
                  class="cutaway-strip"
                  ref={(el) => {
                    triggerRefs.current[floor.id] = el;
                  }}
                  aria-expanded={isOpen}
                  aria-controls={"note-" + floor.id}
                  aria-label={`${floor.name} (stop ${stopNumber}, code ${floor.id})`}
                  onClick={(event) => selectRoom(event, floor.id, floor.chimeIndex)}
                >
                  {roomSrc && (
                    <img
                      src={roomSrc}
                      alt={`${floor.name} cutaway`}
                      width={768}
                      height={128}
                      loading={stopNumber <= 4 ? "eager" : "lazy"}
                    />
                  )}
                  <span class="cutaway-sign">{floor.name}</span>
                </a>

                {isOpen && (
                  <div class="cutaway-note" id={"note-" + floor.id} role="region" aria-label={floor.name + " details"}>
                    <div class="cutaway-note-head">
                      <h2>{floor.name}</h2>
                      <span class="cutaway-note-code">
                        Front Desk code<strong>{floor.id}</strong>
                      </span>
                    </div>
                    <p class="cutaway-gossip">“{gossipLine}”</p>
                    <p class="cutaway-rule">{floor.rule}</p>
                    <div class="cutaway-actions">
                      <a class="brass-action" href={"/item/" + floor.id}>Open in Wiki</a>
                      <a class="text-link" href={"/front-desk?code=" + floor.id}>Front Desk</a>
                      {related.map((other) => (
                        <a key={other.id} class="text-link" href={"/item/" + other.id}>
                          {other.name} ({other.id})
                        </a>
                      ))}
                      <button
                        type="button"
                        class="cutaway-close"
                        onClick={() => closeRoom(floor.id)}
                      >
                        Close
                      </button>
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      </div>

      <div class="cutaway-ground" aria-hidden="true" />
    </div>
  );
}
