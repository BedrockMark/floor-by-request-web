import { useEffect, useState } from "preact/hooks";
import { audio } from "../lib/audio";
import { NAV_ITEMS, isNavItemActive } from "../lib/navigation";
import { wiki } from "../lib/wikiData";

interface Props {
  currentPath: string;
}

export function HotelLinks({ currentPath }: Props) {
  return (
    <nav aria-label="Main navigation">
      {NAV_ITEMS.map((item) => (
        <a key={item.href} href={item.href} aria-label={item.label}
          aria-current={isNavItemActive(currentPath, item.href) ? "page" : undefined}
          onClick={() => {
            if (currentPath !== "/") audio.playChime(item.chime);
          }}>
          {item.href === "/" && (
            <svg viewBox="0 0 23 19" width="25" height="22" fill="currentColor" aria-hidden="true">
              <path d="M9 0h5v2h-2v2h3v1h2v2h2v2h1v4H3V9h1V7h2V5h2V4h2V2H9zM1 14h21v2H1zM0 17h23v2H0z" />
              <path fill="#9b572e" d="M6 8h2v3H6zM8 6h2v2H8z" />
            </svg>
          )}
          <span>{item.label}</span>
        </a>
      ))}
    </nav>
  );
}

export function SoundSwitch() {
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

export default function SiteNav({ currentPath }: Props) {
  return (
    <header class="site-header">
      <HotelLinks currentPath={currentPath} />
      <SoundSwitch />
      <a class="nav-play" href={wiki.meta.gameUrl} target="_blank" rel="noopener noreferrer">Play free</a>
    </header>
  );
}
