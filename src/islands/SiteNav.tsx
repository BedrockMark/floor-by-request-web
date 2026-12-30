import { useEffect, useState } from "preact/hooks";
import { audio, type AudioState } from "../lib/audio";
import { NAV_ITEMS, isNavItemActive } from "../lib/navigation";
import { wiki } from "../lib/wikiData";

interface Props {
  currentPath: string;
}

export default function SiteNav({ currentPath }: Props) {
  const [audioState, setAudioState] = useState<AudioState>({ enabled: false, playingTune: null });
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => audio.subscribe(setAudioState), []);

  // Close mobile dropdown on Escape
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <header class="site-header">
      <div class="site-header__inner">
        <div class="site-header__brand-group">
          <a
            href="/"
            class="site-brand"
            onClick={() => {
              audio.playChime(0);
              setMenuOpen(false);
            }}
          >
            <span class="site-brand__mark" aria-hidden="true">F</span>
            <span>Floor by Request</span>
          </a>
          <a
            href="/changelog"
            class="site-ver"
            title="View release changelog"
          >
            v{wiki.meta.latestVersion}
          </a>
        </div>

        <nav class="site-nav" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const active = isNavItemActive(currentPath, item.href);
            return (
              <a
                key={item.href}
                href={item.href}
                class={`site-nav__link ${active ? "site-nav__link--active" : ""}`}
                aria-current={active ? "page" : undefined}
                onClick={() => audio.playChime(item.chime)}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div class="site-header__actions">
          <button
            type="button"
            class={`px-btn px-btn--sm site-sfx-btn ${audioState.enabled ? "px-btn--active" : ""}`}
            onClick={() => audio.toggleEnabled()}
            aria-pressed={audioState.enabled}
            title="Toggle elevator sound effects"
          >
            <span class={`sfx-dot ${audioState.enabled ? "sfx-dot--on" : ""}`} aria-hidden="true" />
            <span>SFX</span>
          </button>
          <a
            class="px-btn px-btn--sm px-btn--brass"
            href={wiki.meta.gameUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Play
          </a>
          <button
            type="button"
            class="px-btn px-btn--sm site-menu-btn"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
          >
            {menuOpen ? "Close" : "Menu"}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav id="mobile-nav-drawer" class="mobile-nav-panel" aria-label="Mobile navigation">
          <div class="mobile-nav-panel__list">
            {NAV_ITEMS.map((item) => {
              const active = isNavItemActive(currentPath, item.href);
              return (
                <a
                  key={item.href}
                  href={item.href}
                  class={`mobile-nav-panel__item ${active ? "mobile-nav-panel__item--active" : ""}`}
                  aria-current={active ? "page" : undefined}
                  onClick={() => {
                    audio.playChime(item.chime);
                    setMenuOpen(false);
                  }}
                >
                  <span class="mobile-nav-panel__title">{item.label}</span>
                  <span class="mobile-nav-panel__desc">{item.summary}</span>
                </a>
              );
            })}
          </div>
          <div class="mobile-nav-panel__actions">
            <button
              type="button"
              class={`px-btn px-btn--sm ${audioState.enabled ? "px-btn--active" : ""}`}
              onClick={() => audio.toggleEnabled()}
              aria-pressed={audioState.enabled}
            >
              <span class={`sfx-dot ${audioState.enabled ? "sfx-dot--on" : ""}`} aria-hidden="true" />
              <span>SFX {audioState.enabled ? "On" : "Off"}</span>
            </button>
            <a
              class="px-btn px-btn--sm"
              href={wiki.meta.discordUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Discord
            </a>
            <a
              class="px-btn px-btn--sm"
              href="/changelog"
              onClick={() => setMenuOpen(false)}
            >
              v{wiki.meta.latestVersion} Log
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
