import { useEffect, useRef, useState } from "preact/hooks";
import type { TargetedMouseEvent } from "preact";
import { audio } from "../lib/audio";
import { LobbyRide, stops } from "../lib/lobbyRide";
import { animateRide, createPainter } from "../lib/lobbyScene";
import { drawSky } from "../lib/lobbySky";
import { NAV_ITEMS } from "../lib/navigation";
import { wiki } from "../lib/wikiData";

type View = "roof" | number | null;

function Sky() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const sky = canvas.current!;
    const observer = new ResizeObserver(() => drawSky(sky));
    observer.observe(sky);
    return () => observer.disconnect();
  }, []);

  return (
    <div class="lobby-sky" aria-hidden="true">
      <canvas ref={canvas} />
      <img src="/assets/made/sky/cloud_1.png" alt="" />
      <img src="/assets/made/sky/cloud_3.png" alt="" />
      <svg viewBox="0 0 22 22" shape-rendering="crispEdges">
        <path fill="#ffecae" d="M8 1H5V3H3V5H1V8H0V14H2V17H5V20H8V21H15V20H18V18H20V16H22V13H20V14H18V15H13V14H10V12H8V10H7V7H6V4H8Z" />
      </svg>
    </div>
  );
}

function useShowcase(paused: boolean) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const ride = useRef<LobbyRide | null>(null);
  const painter = useRef<Awaited<ReturnType<typeof createPainter>> | null>(null);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(false);
  const [caption, setCaption] = useState({ target: 2, at: 0, text: "Museum, please!" });

  function syncCaption() {
    const { phase, passenger, from, lift } = ride.current!;
    const target = passenger.to;
    const request = stops[target].label + ", please!";
    const thanks = lift.lastPerfect ? "Perfect! +$" + wiki.tuning.pay.perfect : "Thank you!";
    setCaption({
      target,
      at: phase === "arrival" ? target : from,
      text: phase === "request" || phase === "boarding" ? request : phase === "arrival" ? thanks : "",
    });
  }

  useEffect(() => {
    const element = canvas.current!;
    let disposed = false;
    let onscreen = false;
    const update = () => setVisible(onscreen && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      onscreen = entry.isIntersecting;
      update();
    });
    observer.observe(element);
    document.addEventListener("visibilitychange", update);
    Promise.all([createPainter(element), document.fonts.load("16px Monogram").catch(() => null)]).then(([paint]) => {
      if (disposed) return;
      ride.current = new LobbyRide();
      painter.current = paint;
      paint(ride.current);
      syncCaption();
      setReady(true);
    }).catch(() => {
      // Keep the static wood car and the links usable if artwork cannot be decoded.
    });
    return () => {
      disposed = true;
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  useEffect(() => {
    if (ready && visible && !paused) return animateRide(ride.current!, painter.current!, syncCaption);
  }, [ready, visible, paused]);
  return { canvas, ready, caption };
}

export default function Lobby() {
  const [view, setView] = useState<View>(null);
  const [draft, setDraft] = useState("");
  const [paused, setPaused] = useState(false);
  const [sound, setSound] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLAnchorElement | null>(null);
  const { canvas, ready, caption } = useShowcase(paused);
  const room = typeof view === "number" ? stops[view] : null;

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPaused(media.matches);
    update();
    media.addEventListener("change", update);
    const unsubscribe = audio.subscribe((state) => setSound(state.enabled));
    return () => {
      media.removeEventListener("change", update);
      unsubscribe();
    };
  }, []);

  function close() {
    setView(null);
    opener.current?.focus({ preventScroll: true });
  }

  function inspect(event: TargetedMouseEvent<HTMLAnchorElement>, next: View) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    if (view === next) return close();
    opener.current = event.currentTarget;
    setView(next);
    if (typeof next === "number") audio.playChime(stops[next].chimeIndex ?? next);
    requestAnimationFrame(() => {
      panel.current?.focus({ preventScroll: true });
      panel.current?.scrollIntoView({ block: "nearest" });
    });
  }

  return (
    <div class="lobby-stage" onKeyDown={(event) => {
      if (event.key === "Escape" && view !== null) close();
    }}>
      <Sky />
      <div class="lobby-inner">
        <header class="lobby-header">
          <nav aria-label="Main navigation">
            {NAV_ITEMS.map((item) => (
              <a href={item.href} key={item.href} aria-label={item.label} aria-current={item.href === "/" ? "page" : undefined}>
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
          <div class="lobby-switches">
            <button type="button" onClick={() => audio.toggleEnabled()} aria-label="Sound effects" aria-pressed={sound} title={sound ? "Mute sounds" : "Enable sounds"}>
              <svg width="22" height="20" viewBox="0 0 22 20" fill="currentColor" aria-hidden="true">
                <path d="M1 7H5V5H7V3H9V1H11V19H9V17H7V15H5V13H1Z" />
                {sound
                  ? <path d="M13 6h2v2h1v4h-1v2h-2v-2h1V8h-1zm3-4h2v2h2v3h1v6h-1v3h-2v2h-2v-2h1v-2h1V6h-1V4h-1z" />
                  : <path d="M14 7l6 6m0-6-6 6" stroke="currentColor" stroke-width="2" />}
              </svg>
            </button>
            <button type="button" disabled={!ready} onClick={() => setPaused(!paused)}
              aria-label={paused ? "Resume animation" : "Pause animation"} title={paused ? "Resume animation" : "Pause animation"}>
              <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
                <path d={paused ? "M3 1L17 9L3 17Z" : "M3 1H7V17H3ZM11 1H15V17H11Z"} />
              </svg>
            </button>
          </div>
        </header>

        <div class={"lobby-composition" + (view !== null ? " inspecting" : "")}>
          <h1><img src="/lobby-wordmark.svg" width="150" height="69" alt="Floor by Request" /></h1>
          <p class="lobby-intro">You drive the lift. <br />Players dream up the floors.</p>

          <div class="lobby-hotel">
            <div class="lobby-roof">
              <div class="motor" aria-hidden="true" />
              <div class="beams" aria-hidden="true" />
              <a href="/suggest" onClick={(event) => inspect(event, "roof")} aria-expanded={view === "roof"} aria-controls="lobby-panel">
                <span>{draft.trim() || "+ Your floor here"}</span>
              </a>
            </div>
            <div class="lobby-cutaway">
              {!ready && <img class="parked" src="/assets/made/car/wood.png" alt="" />}
              {[...stops].reverse().map((stop, index) => {
                const floor = stops.length - 1 - index;
                return (
                  <a key={stop.id} href={"/item/" + stop.id} class="lobby-room"
                    aria-label={"Floor " + (floor + 1) + ", " + stop.name}
                    aria-controls="lobby-panel" aria-expanded={view === floor}
                    data-target={caption.target === floor}
                    onClick={(event) => inspect(event, floor)}>
                    <img src={stop.src} alt="" width="768" height="128" />
                    <span>{floor + 1} &nbsp;{stop.label}</span>
                  </a>
                );
              })}
              <canvas ref={canvas} width="320" height={64 * stops.length} aria-label="Guests board the lift and travel to the floor shown above their heads." role="img" />
              {caption.text && <div class="lobby-speech" aria-hidden="true" style={{ bottom: ((caption.at + 0.12) * 100 / stops.length) + "%" }}>{caption.text}</div>}
            </div>
          </div>

          <div class="lobby-panel" id="lobby-panel" ref={panel} tabIndex={-1}>
            {view === null ? (
              <>
                <a class="lobby-play" href={wiki.meta.gameUrl} target="_blank" rel="noopener noreferrer">
                  <svg width="15" height="18" viewBox="0 0 15 18" fill="currentColor" aria-hidden="true"><path d="M0 0H3V2H6V4H9V6H12V8H15V10H12V12H9V14H6V16H3V18H0Z" /></svg>
                  <span>Play free<span class="lobby-store"> on itch.io</span></span>
                </a>
                <a class="lobby-practice" href="/training">Practice stopping the lift</a>
              </>
            ) : (
              <>
                {room ? (
                  <>
                    <h2>{room.name}</h2>
                    <p>{room.rule}</p>
                    <q>{room.gossip[0] || room.summary}</q>
                    <a class="lobby-link" href={"/item/" + room.id}>View {room.id} in the Wiki</a>
                  </>
                ) : (
                  <>
                    <h2>What goes upstairs?</h2>
                    <label for="roof-name">Try a name on the roof</label>
                    <input id="roof-name" type="text" maxLength={20} value={draft} placeholder="Midnight Bakery"
                      autoComplete="off" onInput={(event) => setDraft(event.currentTarget.value)} />
                    <p>Only you can see this draft.</p>
                    <a class="lobby-link" href="/suggest">How to submit your idea</a>
                  </>
                )}
                <button type="button" class="lobby-back" onClick={close}>Back to lobby</button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
