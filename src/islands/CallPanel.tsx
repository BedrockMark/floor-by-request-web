import { useEffect, useState } from "preact/hooks";
import { audio, type AudioState } from "../lib/audio";
import { subscribeInspect, type InspectPayload } from "../lib/inspectBus";
import { inkOnHex, wiki } from "../lib/wikiData";

interface Props {
  currentPath: string;
  isHome: boolean;
}

const HOME_FLOORS = [
  { code: "R", id: "suggest", label: "Rooftop / Suggest", chime: 6 },
  { code: "6", id: "desk", label: "Front Desk", chime: 5 },
  { code: "5", id: "office", label: "The Office", chime: 4 },
  { code: "4", id: "guests", label: "Guest Roster", chime: 3 },
  { code: "3", id: "floors", label: "Floor Directory", chime: 2 },
  { code: "2", id: "shaft", label: "Training Shaft", chime: 1 },
  { code: "1", id: "lobby", label: "Lobby", chime: 0 },
];

const SITE_LINKS = [
  { code: "1", href: "/", label: "Lobby" },
  { code: "W", href: "/wiki", label: "Wiki" },
  { code: "G", href: "/guide", label: "Guide" },
  { code: "S", href: "/suggest", label: "Suggest" },
  { code: "L", href: "/changelog", label: "Changelog" },
  { code: "P", href: "/privacy", label: "Privacy" },
];

const DEFAULT_INSPECT: InspectPayload = {
  name: "Lobby",
  rule: "Hover or select any floor, rider, or Office item to read its rule here.",
};

export default function CallPanel({ currentPath, isHome }: Props) {
  const [audioState, setAudioState] = useState<AudioState>({ enabled: false, playingTune: null });
  const [activeFloor, setActiveFloor] = useState<string>("lobby");
  const [inspect, setInspect] = useState<InspectPayload>(DEFAULT_INSPECT);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => audio.subscribe(setAudioState), []);
  useEffect(() => subscribeInspect((payload) => setInspect(payload)), []);

  useEffect(() => {
    if (!isHome) return;
    const ids = HOME_FLOORS.map((f) => f.id);
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0) return;

    const visibleRatios = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          visibleRatios.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
        }
        let bestId = "";
        let bestScore = 0;
        for (const el of elements) {
          const score = visibleRatios.get(el.id) ?? 0;
          if (score > bestScore) {
            bestScore = score;
            bestId = el.id;
          }
        }
        if (bestId) {
          setActiveFloor(bestId);
        }
      },
      { rootMargin: "-15% 0px -45% 0px", threshold: [0, 0.15, 0.4, 0.7] },
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [isHome]);

  const isLinkActive = (href: string) => {
    if (href === "/") return currentPath === "/";
    if (href === "/wiki" && currentPath.startsWith("/item/")) return true;
    return currentPath.startsWith(href);
  };

  const activeIdx = isHome
    ? Math.max(0, HOME_FLOORS.findIndex((f) => f.id === activeFloor))
    : Math.max(0, SITE_LINKS.findIndex((l) => isLinkActive(l.href)));

  const activeLabel = isHome
    ? HOME_FLOORS[activeIdx]?.code ?? "1"
    : SITE_LINKS[activeIdx]?.label.toUpperCase() ?? "WIKI";

  const jumpToFloor = (id: string, chime: number) => {
    audio.playChime(chime);
    setActiveFloor(id);
    setDrawerOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      window.history.replaceState(null, "", `#${id}`);
    }
  };

  const renderPanelBody = () => (
    <div class="call-panel">
      <div class="call-panel__hud">
        <div class="call-panel__brand-row">
          <a href="/" class="call-panel__brand" onClick={() => setDrawerOpen(false)}>
            FLOOR BY REQUEST
          </a>
          <span class="call-panel__ver">v{wiki.meta.latestVersion}</span>
        </div>
        <div class="call-panel__controls">
          <button
            type="button"
            class={`px-btn px-btn--sm call-panel__sound-btn ${audioState.enabled ? "px-btn--active" : ""}`}
            onClick={() => audio.toggleEnabled()}
            aria-pressed={audioState.enabled}
          >
            <span>SOUND</span>
            <span style={{ color: audioState.enabled ? "var(--good)" : "var(--dim)" }}>
              {audioState.enabled ? "ON" : "OFF"}
            </span>
          </button>
          <a
            class="px-btn px-btn--sm px-btn--brass"
            href={wiki.meta.gameUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            PLAY
          </a>
          <a
            class="px-btn px-btn--sm"
            href={wiki.meta.discordUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            DISCORD
          </a>
        </div>
      </div>

      {isHome ? (
        <nav aria-label="Hotel floors" class="floor-rail">
          <div class="floor-rail__track" aria-hidden="true">
            <div
              class="floor-rail__car"
              style={{ transform: `translateY(${activeIdx * 34}px)` }}
            />
          </div>
          {HOME_FLOORS.map((floor) => {
            const active = floor.id === activeFloor;
            return (
              <button
                key={floor.id}
                type="button"
                class={`floor-rail__btn ${active ? "floor-rail__btn--active" : ""}`}
                onClick={() => jumpToFloor(floor.id, floor.chime)}
              >
                <span class="floor-rail__code">{floor.code}</span>
                <span>{floor.label}</span>
              </button>
            );
          })}
        </nav>
      ) : (
        <nav aria-label="Hotel directory" class="floor-rail">
          <div class="floor-rail__track" aria-hidden="true">
            <div
              class="floor-rail__car"
              style={{ transform: `translateY(${activeIdx * 34}px)` }}
            />
          </div>
          {SITE_LINKS.map((link) => {
            const active = isLinkActive(link.href);
            return (
              <a
                key={link.href}
                href={link.href}
                class={`floor-rail__btn ${active ? "floor-rail__btn--active" : ""}`}
                onClick={() => setDrawerOpen(false)}
              >
                <span class="floor-rail__code">{link.code}</span>
                <span>{link.label}</span>
              </a>
            );
          })}
        </nav>
      )}

      {isHome && (
        <div class="call-panel__subnav" aria-label="Pages">
          {SITE_LINKS.filter((l) => l.href !== "/").map((link) => (
            <a
              key={link.href}
              href={link.href}
              class="call-panel__sublink"
              onClick={() => setDrawerOpen(false)}
            >
              {link.label}
            </a>
          ))}
        </div>
      )}

      <div class="call-panel__inspector" aria-live="polite">
        <div class="call-panel__inspector-head">
          {inspect.signIcon && (
            <span
              class="call-panel__inspector-icon"
              style={{ background: inspect.traitColor ?? "var(--brass)" }}
            >
              <span
                class="trait-chip__icon"
                style={{
                  width: "12px",
                  height: "12px",
                  backgroundColor: inkOnHex(inspect.traitColor ?? "#ecc860"),
                  maskImage: `url('${inspect.signIcon}')`,
                  WebkitMaskImage: `url('${inspect.signIcon}')`,
                }}
              />
            </span>
          )}
          <span>{inspect.id ? `${inspect.id} · ${inspect.name}` : inspect.name}</span>
        </div>
        <p class="call-panel__inspector-rule">{inspect.rule}</p>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile sticky top bar (< 1024px) */}
      <header class="mobile-console">
        <div class="mobile-console__brand">
          <button
            type="button"
            class="px-btn px-btn--sm"
            onClick={() => setDrawerOpen(true)}
            aria-expanded={drawerOpen}
            aria-label="Open elevator panel menu"
          >
            MENU
          </button>
          <a href="/" class="mobile-console__title">
            FLOOR BY REQUEST
          </a>
          <span class="mobile-console__floor">
            {isHome ? `FL ${activeLabel}` : activeLabel}
          </span>
        </div>
        <div class="mobile-console__actions">
          <button
            type="button"
            class={`px-btn px-btn--sm ${audioState.enabled ? "px-btn--active" : ""}`}
            onClick={() => audio.toggleEnabled()}
            aria-label="Toggle sound effects"
          >
            {audioState.enabled ? "SFX ON" : "SFX"}
          </button>
          <a
            class="px-btn px-btn--sm px-btn--brass"
            href={wiki.meta.gameUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            PLAY
          </a>
        </div>
      </header>

      {/* Mobile slide-over drawer */}
      {drawerOpen && (
        <div
          class="mobile-drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Elevator Call Panel"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <div class="mobile-drawer-panel">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
              <span class="px-label" style={{ color: "var(--brass)" }}>CALL PANEL</span>
              <button
                type="button"
                class="px-btn px-btn--sm"
                onClick={() => setDrawerOpen(false)}
              >
                CLOSE
              </button>
            </div>
            {renderPanelBody()}
          </div>
        </div>
      )}

      {/* Desktop sticky left CallPanel (>= 1024px) */}
      <aside class="call-panel-slot" aria-label="Elevator Call Panel">
        {renderPanelBody()}
      </aside>
    </>
  );
}
