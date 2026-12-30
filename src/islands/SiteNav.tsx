import type { ComponentChildren } from "preact";
import { useEffect, useState } from "preact/hooks";
import { audio } from "../lib/audio";
import { NAV_ITEMS, isNavItemActive } from "../lib/navigation";
import { wiki } from "../lib/wikiData";

function SoundSwitch() {
  const [sound, setSound] = useState(false);
  useEffect(() => audio.subscribe((state) => setSound(state.enabled)), []);
  return (
    <button type="button" class="sound-switch" onClick={() => audio.toggleEnabled()} aria-label="Sound effects" aria-pressed={sound} title={sound ? "Mute sounds" : "Enable sounds"}>
      <svg width="22" height="20" viewBox="0 0 22 20" fill="currentColor" aria-hidden="true">
        <path d="M1 7H5V5H7V3H9V1H11V19H9V17H7V15H5V13H1Z" />
        {sound
          ? <path d="M13 6h2v2h1v4h-1v2h-2v-2h1V8h-1zm3-4h2v2h2v3h1v6h-1v3h-2v2h-2v-2h1v-2h1V6h-1V4h-1z" />
          : <path d="M14 7l6 6m0-6-6 6" stroke="currentColor" stroke-width="2" />}
      </svg>
    </button>
  );
}

export default function SiteNav({ currentPath, children }: { currentPath: string; children?: ComponentChildren }) {
  return (
    <header class="site-header">
      <nav aria-label="Main navigation">
        {NAV_ITEMS.map((item) => (
          <a key={item.href} href={item.href} aria-label={item.label}
            aria-current={isNavItemActive(currentPath, item.href) ? "page" : undefined}
            onClick={() => audio.playChime(item.chime)}>
            {item.href === "/" && (
              <svg viewBox="0 0 24 20" width="36" height="30" shape-rendering="crispEdges" aria-hidden="true">
                <path fill="#291c38" d="M8 0h8v4h2v2h2v2h2v6h2v6H0v-6h2V8h2V6h2V4h2z"/>
                <path fill="#ffcd57" d="M9 0h6v2h-2v2h3v1h2v2h2v2h1v4H3V9h1V7h2V5h2V4h3V2H9zM1 15h22v2H1z"/>
                <path fill="#e5803a" d="M17 7h2v2h2v4H3v-2h14zM1 17h22v2H1z"/>
                <path fill="#fff6bd" d="M6 8h2v3H6zM8 6h3v2H8zM2 15h10v1H2zM9 0h4v1H9z"/>
              </svg>
            )}
            <span>{item.label}</span>
          </a>
        ))}
      </nav>
      <div class="site-actions">
        <SoundSwitch />
        {children}
        {currentPath !== "/" && (
          <a class="nav-play" href={wiki.meta.gameUrl} target="_blank" rel="noopener noreferrer">Play free</a>
        )}
      </div>
    </header>
  );
}
