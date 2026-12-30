import { useEffect, useRef, useState } from "preact/hooks";
import { audio, type AudioState } from "../lib/audio";
import { subscribeInspect, type InspectPayload } from "../lib/inspectBus";
import {
  NAV_ITEMS,
  getActiveNavItem,
  getGroupedNav,
  isNavItemActive,
} from "../lib/navigation";
import { inkOnHex, wiki } from "../lib/wikiData";

interface Props {
  currentPath: string;
}

const GROUPED_NAV = getGroupedNav();

export default function CallPanel({ currentPath }: Props) {
  const activeItem = getActiveNavItem(currentPath);
  const defaultInspect: InspectPayload = activeItem
    ? {
        name: `${activeItem.code} · ${activeItem.label}`,
        rule: activeItem.summary,
      }
    : {
        name: "Hotel Directory",
        rule: "Select any floor or hover items to inspect rules here.",
      };

  const [audioState, setAudioState] = useState<AudioState>({ enabled: false, playingTune: null });
  const [inspect, setInspect] = useState<InspectPayload>(defaultInspect);
  const [inspectOpen, setInspectOpen] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const activeTabRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => audio.subscribe(setAudioState), []);
  useEffect(() => subscribeInspect((payload) => setInspect(payload)), []);

  // Keep the active quick-tab centered inside the always-visible narrow/mobile menu bar
  useEffect(() => {
    if (activeTabRef.current) {
      activeTabRef.current.scrollIntoView({ inline: "center", block: "nearest", behavior: "auto" });
    }
  }, [currentPath]);

  // Close the mobile directory drawer on Escape
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  const activeBadge = activeItem
    ? `${activeItem.code} · ${activeItem.shortLabel.toUpperCase()}`
    : "HOTEL";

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
            class={`px-btn px-btn--sm ${audioState.enabled ? "px-btn--active" : ""}`}
            onClick={() => audio.toggleEnabled()}
            aria-pressed={audioState.enabled}
            title="Toggle elevator sound effects"
          >
            <span>SFX</span>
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

      <nav aria-label="Hotel directory" class="call-panel__nav">
        {GROUPED_NAV.map(({ group, items }) => (
          <div key={group.id} class="nav-group">
            <div class="nav-group__label">
              <span>{group.label}</span>
            </div>
            <div class="nav-group__list">
              {items.map((item) => {
                const active = isNavItemActive(currentPath, item.href);
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    class={`floor-rail__btn ${active ? "floor-rail__btn--active" : ""}`}
                    aria-current={active ? "page" : undefined}
                    onMouseEnter={() =>
                      setInspect({ name: `${item.code} · ${item.label}`, rule: item.summary })
                    }
                    onClick={() => {
                      audio.playChime(item.chime);
                      setDrawerOpen(false);
                    }}
                  >
                    <span class="floor-rail__code">{item.code}</span>
                    <span class="floor-rail__text">{item.label}</span>
                  </a>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div class="call-panel__inspector" aria-live="polite">
        <div class="call-panel__inspector-top">
          <div class="call-panel__inspector-head">
            {inspect.signIcon && (
              <span
                class="call-panel__inspector-icon"
                style={{ background: inspect.traitColor ?? "var(--brass)" }}
              >
                <span
                  class="trait-chip__icon"
                  style={{
                    width: "11px",
                    height: "11px",
                    backgroundColor: inkOnHex(inspect.traitColor ?? "#ecc860"),
                    maskImage: `url('${inspect.signIcon}')`,
                    WebkitMaskImage: `url('${inspect.signIcon}')`,
                  }}
                />
              </span>
            )}
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {inspect.id ? `${inspect.id} · ${inspect.name}` : inspect.name}
            </span>
          </div>
          <button
            type="button"
            class="call-panel__inspector-toggle"
            onClick={() => setInspectOpen((v) => !v)}
            aria-expanded={inspectOpen}
            title={inspectOpen ? "Collapse inspector readout" : "Expand inspector readout"}
          >
            {inspectOpen ? "−" : "+"}
          </button>
        </div>
        {inspectOpen && <p class="call-panel__inspector-rule">{inspect.rule}</p>}
      </div>
    </div>
  );

  return (
    <>
      {/* Fixed two-tier console dock for narrow screens & mobile (< 960px) */}
      <header class="mobile-dock">
        <div class="mobile-dock__top">
          <div class="mobile-dock__brand">
            <button
              type="button"
              class="px-btn px-btn--sm"
              onClick={() => setDrawerOpen(true)}
              aria-expanded={drawerOpen}
              aria-label="Open full hotel directory menu"
            >
              MENU
            </button>
            <a href="/" class="mobile-dock__title">
              FLOOR BY REQUEST
            </a>
            <span class="mobile-dock__floor">{activeBadge}</span>
          </div>
          <div class="mobile-dock__actions">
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
        </div>

        <nav class="mobile-dock__strip" aria-label="Quick floor menu">
          {NAV_ITEMS.map((item) => {
            const active = isNavItemActive(currentPath, item.href);
            return (
              <a
                key={item.href}
                ref={active ? activeTabRef : undefined}
                href={item.href}
                class={`mobile-dock__tab ${active ? "mobile-dock__tab--active" : ""}`}
                aria-current={active ? "page" : undefined}
              >
                <span class="mobile-dock__tab-code">{item.code}</span>
                <span>{item.shortLabel}</span>
              </a>
            );
          })}
        </nav>
      </header>

      {/* Full grouped directory slide-over drawer (< 960px) */}
      {drawerOpen && (
        <div
          class="mobile-drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Full Hotel Directory"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <div class="mobile-drawer-panel">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
              <span class="px-label" style={{ color: "var(--brass)" }}>HOTEL DIRECTORY</span>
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

      {/* Always-visible sticky left CallPanel (>= 960px) */}
      <aside class="call-panel-slot" aria-label="Elevator Call Panel Navigation">
        {renderPanelBody()}
      </aside>
    </>
  );
}
