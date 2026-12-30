import { useEffect, useState } from "preact/hooks";
import { audio } from "../lib/audio";
import { wiki } from "../lib/wikiData";

const SESSION_KEY = "fbr_lobby_doors_opened";

const SHOTS = [
  { key: "lobby", label: "Lobby & Call Panel", src: "/assets/screenshots/lobby.webp" },
  { key: "play", label: "Hospital & Jail", src: "/assets/screenshots/play.webp" },
  { key: "draft", label: "Floor Draft", src: "/assets/screenshots/draft.webp" },
  { key: "office", label: "The Office", src: "/assets/screenshots/office.webp" },
];

export default function LobbyDoors() {
  // Start open in SSR HTML so crawlers and no-JS visitors immediately see full hero content
  const [closed, setClosed] = useState(false);
  const [opening, setOpening] = useState(false);
  const [activeShot, setActiveShot] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hasDeepHash = Boolean(window.location.hash && window.location.hash !== "#lobby");
    let seenBefore = false;
    try {
      seenBefore = window.sessionStorage.getItem(SESSION_KEY) === "1";
    } catch {
      seenBefore = false;
    }
    if (!reduced && !hasDeepHash && !seenBefore) {
      setClosed(true);
    }
  }, []);

  const openDoors = () => {
    if (!closed || opening) return;
    audio.play("door_snap");
    audio.play("start");
    setOpening(true);
    try {
      window.sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // Ignore storage errors
    }
    window.setTimeout(() => {
      setClosed(false);
      setOpening(false);
    }, 680);
  };

  useEffect(() => {
    if (!closed) return;
    const onKey = (e: KeyboardEvent) => {
      if (["Enter", " ", "ArrowUp", "ArrowDown", "Escape"].includes(e.key)) {
        openDoors();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closed, opening]);

  const replayDoors = () => {
    audio.play("door_close");
    setOpening(false);
    setClosed(true);
  };

  const shot = SHOTS[activeShot];

  return (
    <div style={{ position: "relative", overflow: "hidden", border: "1px solid var(--edge)", borderRadius: "var(--radius-md)", background: "var(--ink)" }}>
      {/* Hero Content behind the brushed-steel doors */}
      <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "18px" }}>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", justifyContent: "space-between", gap: "12px" }}>
          <div style={{ maxWidth: "560px" }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "10px" }}>
              <span class="slot-pill" style={{ color: "var(--good)", borderColor: "var(--good)" }}>
                FREE IN BROWSER
              </span>
              <span class="slot-pill">v{wiki.meta.latestVersion}</span>
              <span class="slot-pill">{wiki.meta.totalItems} ITEMS LIVE</span>
            </div>
            <h1 class="px-headline px-headline--xl" style={{ marginBottom: "10px" }}>
              Floor by Request
            </h1>
            <p class="body-copy" style={{ margin: 0, fontSize: "16px", color: "var(--paper)" }}>
              Drive the only lift in a hotel where every floor is somebody’s idea.
            </p>
          </div>
          <button
            type="button"
            class="px-btn px-btn--sm"
            onClick={replayDoors}
            title="Shut and replay the lobby lift doors"
          >
            Close doors
          </button>
        </div>

        {/* Live Gameplay Screenshot Switcher */}
        <div style={{ border: "1px solid var(--edge)", borderRadius: "var(--radius-sm)", overflow: "hidden", background: "var(--ink-deep)" }}>
          <img
            src={shot.src}
            alt={`Floor by Request gameplay — ${shot.label}`}
            width={640}
            height={360}
            class="pixel-art"
            style={{ width: "100%", height: "auto", aspectRatio: "16 / 9" }}
          />
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "8px",
              padding: "10px 12px",
              borderTop: "1px solid var(--edge)",
              background: "var(--ink-deep)",
            }}
          >
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
              {SHOTS.map((s, idx) => (
                <button
                  key={s.key}
                  type="button"
                  class={`px-btn px-btn--sm ${idx === activeShot ? "px-btn--brass" : ""}`}
                  onClick={() => {
                    audio.play("choose");
                    setActiveShot(idx);
                  }}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <span class="px-label">ACTUAL GAME FOOTAGE</span>
          </div>
        </div>

        {/* Primary Action Bar */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
          <a
            class="px-btn px-btn--brass"
            href={wiki.meta.gameUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            PLAY FREE ON ITCH.IO
          </a>
          <a
            class="px-btn px-btn--good"
            href="/training"
            onClick={() => audio.playChime(1)}
          >
            TRY 30s TRAINING SHAFT
          </a>
          <a
            class="px-btn"
            href={wiki.meta.discordUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            SUGGEST A FLOOR ON DISCORD
          </a>
        </div>

        {/* 3-Badge Hotel Facts Strip */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "10px" }}>
          <div class="px-panel--deep" style={{ padding: "12px 14px" }}>
            <div class="px-font" style={{ fontSize: "16px", color: "var(--brass)" }}>
              {wiki.meta.totalItems} Founding Items
            </div>
            <div class="body-dim" style={{ fontSize: "13px", marginTop: "2px" }}>
              11 floors, 8 riders, luggage, parts &amp; shift twists
            </div>
          </div>
          <div class="px-panel--deep" style={{ padding: "12px 14px" }}>
            <div class="px-font" style={{ fontSize: "16px", color: "var(--good)" }}>
              5-Shift Runs ($80 → $170)
            </div>
            <div class="body-dim" style={{ fontSize: "13px", marginTop: "2px" }}>
              75 s shifts, floor drafting, Office upgrades
            </div>
          </div>
          <div class="px-panel--deep" style={{ padding: "12px 14px" }}>
            <div class="px-font" style={{ fontSize: "16px", color: "var(--paper)" }}>
              Built from Discord Wishes
            </div>
            <div class="body-dim" style={{ fontSize: "13px", marginTop: "2px" }}>
              Every safe post gets a brass plaque &amp; code
            </div>
          </div>
        </div>
      </div>

      {/* Brushed-steel double lift doors overlay matching core/ui/title.gd */}
      {closed && (
        <div
          role="dialog"
          aria-label="Hotel elevator doors"
          onClick={openDoors}
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 10,
            cursor: "pointer",
            display: "flex",
            flexDirection: "column",
            background: "rgba(44, 42, 66, 0.2)",
          }}
        >
          {/* Top brass-trimmed marquee header matching TitleScreen._draw() */}
          <div
            style={{
              background: "var(--edge)",
              borderBottom: "4px solid var(--brass)",
              padding: "14px 16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
              zIndex: 2,
            }}
          >
            <span class="px-label">ELEVATOR LOBBY</span>
            <span class="px-headline px-headline--md" style={{ textAlign: "center" }}>
              Floor by Request
            </span>
            <span class="px-label">v{wiki.meta.latestVersion}</span>
          </div>

          {/* Left & Right Steel Door Leaves */}
          <div style={{ position: "relative", flex: 1, overflow: "hidden", display: "flex" }}>
            <div
              class="pixel-art"
              style={{
                width: "50%",
                height: "100%",
                backgroundImage: "url('/assets/made/title/door.png')",
                backgroundSize: "100% 100%",
                borderRight: "2px solid var(--edge)",
                transform: opening ? "translateX(-105%)" : "translateX(0)",
                transition: "transform 0.65s cubic-bezier(0.25, 0.85, 0.35, 1)",
              }}
            />
            <div
              class="pixel-art"
              style={{
                width: "50%",
                height: "100%",
                backgroundImage: "url('/assets/made/title/door.png')",
                backgroundSize: "100% 100%",
                borderRight: "2px solid var(--edge)",
                transform: opening ? "translateX(105%) scaleX(-1)" : "scaleX(-1)",
                transition: "transform 0.65s cubic-bezier(0.25, 0.85, 0.35, 1)",
              }}
            />

            {!opening && (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "12px",
                  padding: "16px",
                }}
              >
                <div
                  class="px-panel"
                  style={{
                    padding: "16px 22px",
                    textAlign: "center",
                    borderColor: "var(--brass)",
                  }}
                >
                  <div class="px-font" style={{ fontSize: "18px", color: "var(--paper)", marginBottom: "6px" }}>
                    Doors closed — step inside
                  </div>
                  <div class="body-dim" style={{ fontSize: "13px", marginBottom: "12px" }}>
                    Click anywhere or press Enter to part the doors
                  </div>
                  <button
                    type="button"
                    class="px-btn px-btn--brass"
                    onClick={(e) => {
                      e.stopPropagation();
                      openDoors();
                    }}
                  >
                    ENTER LOBBY
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
