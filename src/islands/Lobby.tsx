import { useEffect, useRef, useState } from "preact/hooks";
import type { TargetedMouseEvent } from "preact";
import { audio } from "../lib/audio";
import { guests, LobbyRide, shuffleRooms, stops } from "../lib/lobbyRide";
import { animateRide, createPainter } from "../lib/lobbyScene";
import HotelSky from "./HotelSky";
import SiteNav from "./SiteNav";
import { itemsById, wiki } from "../lib/wikiData";

type View = "roof" | number | { guest: string } | null;

function useShowcase(paused: boolean, floors: typeof stops) {
  const current = useRef(floors);
  current.current = floors;
  const canvas = useRef<HTMLCanvasElement>(null);
  const speech = useRef<HTMLDivElement>(null);
  const ride = useRef<LobbyRide | null>(null);
  const painter = useRef<Awaited<ReturnType<typeof createPainter>> | null>(null);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(false);
  const [caption, setCaption] = useState({ target: -1, at: 0, text: "", requesting: false, arriving: false, queue: [] as number[] });

  function syncCaption(announce = false) {
    const { phase, passenger, from, lift, waiting, announcement } = ride.current!;
    const target = passenger.to;
    if (announce && phase === "riding") audio.play("door_close");
    if (announce && phase === "arrival") {
      audio.playChime(current.current[target].chimeIndex ?? target);
      audio.play(lift.lastPerfect ? "door_snap" : "door_open");
    }
    const thanks = lift.lastPerfect ? "Perfect! +$" + wiki.tuning.pay.perfect : "Thank you!";
    setCaption({
      target,
      queue: waiting.map((person) => person.guest),
      at: announcement.arriving ? target : from,
      arriving: announcement.arriving,
      requesting: phase === "request" || phase === "boarding",
      text: announcement.arriving ? thanks : "",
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
    Promise.all([createPainter(element, speech.current!), document.fonts.load("16px Monogram").catch(() => null)]).then(([paint]) => {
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
    if (ready && visible && !paused) return animateRide(ride.current!, painter.current!, () => syncCaption(true));
  }, [ready, visible, paused]);
  return { canvas, speech, ready, caption };
}

export default function Lobby() {
  const [view, setView] = useState<View>(null);
  const [draft, setDraft] = useState("");
  const [paused, setPaused] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLAnchorElement | null>(null);
  const [floors, setFloors] = useState(stops);
  const { canvas, speech, ready, caption } = useShowcase(paused, floors);
  const guest = view !== null && typeof view === "object" ? itemsById[view.guest] : null;
  const item = typeof view === "number" ? floors[view] : guest;

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) setPaused(true);
  }, []);

  function close() {
    setView(null);
    requestAnimationFrame(() => opener.current?.focus());
  }

  function inspect(event: TargetedMouseEvent<HTMLAnchorElement>, next: NonNullable<View>) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    if (view === next || (typeof next === "object" && guest?.id === next.guest)) return close();
    opener.current = event.currentTarget;
    setView(next);
    if (typeof next === "number") audio.playChime(floors[next].chimeIndex ?? next);
    if (typeof next === "object") audio.play("chat");
    requestAnimationFrame(() => {
      panel.current?.focus({ preventScroll: true });
      panel.current?.scrollIntoView({ block: "nearest" });
    });
  }

  return (
    <div class="lobby-stage" data-paused={paused} onKeyDown={(event) => {
      if (event.key === "Escape" && view !== null) close();
    }}>
      <HotelSky />
      <SiteNav currentPath="/">
        <button type="button" class="needs-js" disabled={!ready} onClick={() => setPaused(!paused)}
          aria-label={paused ? "Resume animation" : "Pause animation"} title={paused ? "Resume animation" : "Pause animation"}>
          <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
            <path d={paused ? "M3 1L17 9L3 17Z" : "M3 1H7V17H3ZM11 1H15V17H11Z"} />
          </svg>
        </button>
      </SiteNav>

      <div class={"lobby-composition" + (view !== null ? " inspecting" : "")}>
        <div class="lobby-title">
          <h1><img src="/lobby-wordmark.svg" width="164" height="86" alt="Floor by Request" /></h1>
          <p class="lobby-intro">You drive the lift.<br />Players dream up the floors.</p>
        </div>

        <div class="lobby-panel" id="lobby-panel" ref={panel} tabIndex={-1}>
          {view === null ? (
            <>
              <a class="lobby-play" href={wiki.meta.gameUrl} target="_blank" rel="noopener noreferrer">
                <svg width="16" height="18" viewBox="0 0 16 18" fill="currentColor" aria-hidden="true"><path d="M0 0H3V2H6V4H9V6H12V8H15V10H12V12H9V14H6V16H3V18H0Z" /></svg>
                Play free on itch.io
              </a>
              <a class="lobby-practice" href="/training">
                <svg width="24" height="18" viewBox="0 0 24 18" fill="currentColor" aria-hidden="true">
                  <path fill-rule="evenodd" d="M4 1h16v2h2v5h2v8h-6v-2h-2v-2H8v2H6v2H0V8h2V3h2zm2 3v2H4v2h2v2h2V8h2V6H8V4zm9 3v2h2V7zm3-3v2h2V4z"/>
                </svg>
                Practice the lift
              </a>
            </>
          ) : (
            <div class="lobby-ticket">
              <button type="button" class="lobby-back" onClick={close} aria-label="Back to lobby">×</button>
              {item ? (
                <>
                  {guest?.media?.kind === "portrait" &&
                    <img class="ticket-guest" src={guest.media.src} width="60" height="80" alt="" />}
                  <h2>{item.name}</h2>
                  <q>{item.gossip[0] || item.summary}</q>
                  <p>{item.rule}</p>
                  <a class="lobby-link" href={"/item/" + item.id}>View {item.id} in the Wiki</a>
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
            </div>
          )}
        </div>

        <div class="lobby-hotel">
          <div class="lobby-roof">
            <a href="/suggest" onClick={(event) => inspect(event, "roof")} aria-expanded={view === "roof"} aria-controls="lobby-panel">
              <span data-long={draft.trim().length > 17}>{draft.trim() || "+ Your floor here"}</span>
            </a>
          </div>
          <div class="lobby-cutaway">
            {!ready && <img class="parked" src="/assets/made/car/wood.png" alt="" />}
            {[...floors].reverse().map((stop, index) => {
              const floor = floors.length - 1 - index;
              return (
                <a key={floor} href={"/item/" + stop.id} class="lobby-room"
                  aria-label={"Floor " + (floor + 1) + ", " + stop.name}
                  aria-controls="lobby-panel" aria-expanded={view === floor}
                  data-target={caption.target === floor}
                  onClick={(event) => inspect(event, floor)}>
                  <img key={stop.id} src={stop.src} alt="" width="768" height="128" />
                  <span><b>{floor + 1}</b>{stop.label}</span>
                </a>
              );
            })}
            <canvas ref={canvas} width="320" height={64 * stops.length} aria-label="Guests board the lift and travel to the floor shown above their heads." role="img" />
            {caption.queue.map((index, floor) => {
              const rider = guests[index];
              return (
                <a key={floor} class="lobby-guest" href={"/item/" + rider.id}
                  style={{ bottom: (floor * 100 / floors.length) + "%" }}
                  aria-label={"Meet the " + rider.name} title={"Meet the " + rider.name}
                  aria-controls="lobby-panel" aria-expanded={guest?.id === rider.id}
                  onClick={(event) => inspect(event, { guest: rider.id })} />
              );
            })}
            <div class="lobby-speech" ref={speech} aria-hidden="true" data-arrival={caption.arriving}
              style={{ bottom: ((caption.at + (caption.arriving ? 0.08 : 0.12)) * 100 / stops.length) + "%" }}>
              {caption.requesting ? floors[caption.target].label + ", please!" : caption.text}
            </div>
          </div>
          <div class="lobby-foundation">
            <button type="button" class="needs-js" onClick={() => {
              setFloors(shuffleRooms(floors));
              audio.play("choose");
            }}>
              <svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <path fill-rule="evenodd" d="M2 0h12v2h2v12h-2v2H2v-2H0V2h2zM3 3v2h2V3zm8 0v2h2V3zm-4 4v2h2V7zm-4 4v2h2v-2zm8 0v2h2v-2z"/>
              </svg>
              Shuffle floors
            </button>
            <span class="sr-only" role="status">{floors.map((floor) => floor.name).join(", ")}</span>
            <a href="/floors">All {wiki.meta.slotCounts.floor} floors</a>
          </div>
        </div>
      </div>
    </div>
  );
}
