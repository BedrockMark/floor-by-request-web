import { useEffect, useRef, useState } from "preact/hooks";
import { audio } from "../lib/audio";
import {
  Lift,
  describeStopGap,
  formatMissLabel,
  resolveLiftTuning,
  type LiftDir,
  type LiftPreset,
} from "../lib/liftPhysics";
import { wiki } from "../lib/wikiData";

const FLOORS = [
  { num: 1, name: "Lobby", roomSrc: "/assets/rooms/F01.webp" },
  { num: 2, name: "Ice Cream", roomSrc: "/assets/rooms/F02.webp" },
  { num: 3, name: "Museum", roomSrc: "/assets/rooms/F03.webp" },
  { num: 4, name: "Jail", roomSrc: "/assets/rooms/F06.webp" },
];

const FLOOR_H = 64;
const SHAFT_X = 24;
const SHAFT_W = 72;
const ROOM_X = SHAFT_X + SHAFT_W;
const ROOM_W = 244;
const CANVAS_W = ROOM_X + ROOM_W + 8; // 348 logical px
const TOP_PAD = 24;
const GROUND_Y = TOP_PAD + FLOORS.length * FLOOR_H + 8; // 288
const CANVAS_H = GROUND_Y + 14; // 302 logical px
const SLAB = 3;
const FIXED_DT = wiki.tuning.tick; // 1/120 s

interface PopText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export default function TrainingShaft() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [preset, setPreset] = useState<LiftPreset>("standard");
  const [showMarker, setShowMarker] = useState(true);
  const [catchHelp, setCatchHelp] = useState(false);
  const [targetFloor, setTargetFloor] = useState(2); // 0-indexed -> Floor 3
  const [perfectCount, setPerfectCount] = useState(0);
  const [stopCount, setStopCount] = useState(0);
  const [bestMissPx, setBestMissPx] = useState<number | null>(null);
  const [lastStatus, setLastStatus] = useState<string>(
    "Hold Up (or W), then let go when the arrow meets the green band.",
  );
  const [lastResult, setLastResult] = useState<"idle" | "perfect" | "miss">("idle");
  const [activeDir, setActiveDir] = useState<LiftDir>(0);

  const dirRef = useRef<LiftDir>(0);
  const keyUpRef = useRef(false);
  const keyDownRef = useRef(false);
  const btnDirRef = useRef<LiftDir>(0);
  const btnKeyDirRef = useRef<LiftDir>(0);
  const activePointerIdRef = useRef<number | null>(null);
  const liftRef = useRef<Lift>(new Lift(resolveLiftTuning(wiki.tuning, "standard", false), FLOORS.length, 0));
  const targetRef = useRef(2);
  const markerRef = useRef(true);
  const popsRef = useRef<PopText[]>([]);
  const flashRef = useRef<number[]>([0, 0, 0, 0]);
  const landingRef = useRef<{ at: number; color: string; life: number } | null>(null);
  const imagesRef = useRef<{
    car: HTMLImageElement | null;
    door: HTMLImageElement | null;
    rooms: Array<HTMLImageElement | null>;
  }>({ car: null, door: null, rooms: [] });

  useEffect(() => {
    targetRef.current = targetFloor;
  }, [targetFloor]);

  useEffect(() => {
    markerRef.current = showMarker;
  }, [showMarker]);

  useEffect(() => {
    liftRef.current.tune(resolveLiftTuning(wiki.tuning, preset, catchHelp));
  }, [preset, catchHelp]);

  const recomputeDir = () => {
    let next: LiftDir = 0;
    if (btnDirRef.current !== 0) {
      next = btnDirRef.current;
    } else if (btnKeyDirRef.current !== 0) {
      next = btnKeyDirRef.current;
    } else if (keyUpRef.current && !keyDownRef.current) {
      next = 1;
    } else if (keyDownRef.current && !keyUpRef.current) {
      next = -1;
    }
    dirRef.current = next;
    setActiveDir(next);
  };

  const clearAllInput = () => {
    keyUpRef.current = false;
    keyDownRef.current = false;
    btnDirRef.current = 0;
    btnKeyDirRef.current = 0;
    activePointerIdRef.current = null;
    recomputeDir();
  };

  useEffect(() => {
    const loadImg = (src: string): HTMLImageElement => {
      const img = new Image();
      img.src = src;
      return img;
    };
    imagesRef.current.car = loadImg("/assets/made/car/wood.png");
    imagesRef.current.door = loadImg("/assets/made/car/door.png");
    imagesRef.current.rooms = FLOORS.map((f) => loadImg(f.roomSrc));
  }, []);

  // Keyboard and global release guards so held controls never stick on interruption.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      const focusedInside =
        containerRef.current &&
        document.activeElement &&
        containerRef.current.contains(document.activeElement);

      if (e.key === "w" || e.key === "W" || (e.key === "ArrowUp" && focusedInside)) {
        if (e.key === "ArrowUp") e.preventDefault();
        keyUpRef.current = true;
        recomputeDir();
      } else if (e.key === "s" || e.key === "S" || (e.key === "ArrowDown" && focusedInside)) {
        if (e.key === "ArrowDown") e.preventDefault();
        keyDownRef.current = true;
        recomputeDir();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "w" || e.key === "W" || e.key === "ArrowUp") {
        keyUpRef.current = false;
        recomputeDir();
      } else if (e.key === "s" || e.key === "S" || e.key === "ArrowDown") {
        keyDownRef.current = false;
        recomputeDir();
      } else if (e.key === " " || e.key === "Enter") {
        btnKeyDirRef.current = 0;
        recomputeDir();
      }
    };

    const onPointerRelease = (e: PointerEvent) => {
      if (activePointerIdRef.current !== null && e.pointerId === activePointerIdRef.current) {
        activePointerIdRef.current = null;
        btnDirRef.current = 0;
        recomputeDir();
      }
    };

    const onVisibility = () => {
      if (document.hidden) clearAllInput();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("pointerup", onPointerRelease);
    window.addEventListener("pointercancel", onPointerRelease);
    window.addEventListener("blur", clearAllInput);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("pointerup", onPointerRelease);
      window.removeEventListener("pointercancel", onPointerRelease);
      window.removeEventListener("blur", clearAllInput);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  // Fixed-timestep simulation + crisp 2x Canvas renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let acc = 0;

    const lineY = (floorVal: number) => GROUND_Y - floorVal * FLOOR_H;

    const handleEvents = (events: ReturnType<Lift["step"]>) => {
      for (const ev of events) {
        if (ev.type === "close") {
          audio.play("door_close");
        } else if (ev.type === "bump") {
          audio.play("bump");
        } else if (ev.type === "opening") {
          audio.play(ev.fast ? "door_snap" : "door_open");
        } else if (ev.type === "stop") {
          if (ev.again) {
            setLastStatus(describeStopGap(ev.missPx, false, ev.floor + 1, true));
            continue;
          }
          const absMiss = Math.abs(ev.missPx);
          setStopCount((c) => c + 1);
          setBestMissPx((prev) => (prev === null ? absMiss : Math.min(prev, absMiss)));
          setLastResult(ev.perfect ? "perfect" : "miss");

          const isTarget = ev.floor === targetRef.current;
          const label = ev.perfect ? "PERFECT +$2" : formatMissLabel(ev.missPx);
          landingRef.current = {
            at: ev.at,
            color: ev.perfect ? "#7be08a" : "#f08a3c",
            life: 1.4,
          };
          popsRef.current.push({
            x: ROOM_X + 94,
            y: lineY(ev.floor) - 42,
            text: label,
            color: ev.perfect ? "#7be08a" : "#fff0c7",
            life: 1.35,
            maxLife: 1.35,
          });

          setLastStatus(describeStopGap(ev.missPx, ev.perfect, ev.floor + 1, false));
          if (ev.perfect) {
            flashRef.current[ev.floor] = 1.0;
            setPerfectCount((p) => p + 1);
            audio.play("perfect");
            audio.playChime(ev.floor);
          } else {
            audio.play("clunk");
          }

          if (isTarget) {
            const choices = FLOORS.map((_, idx) => idx).filter((idx) => idx !== ev.floor);
            const next = choices[Math.floor(Math.random() * choices.length)];
            setTargetFloor(next);
          }
        }
      }
    };

    const drawDoor = (x: number, floorLineY: number, open: number) => {
      const doorImg = imagesRef.current.door;
      const tall = Math.round((FLOOR_H - 6) * (1 - open));
      if (tall <= 0) return;
      if (doorImg && doorImg.complete && doorImg.naturalWidth > 0) {
        ctx.drawImage(doorImg, 0, 58 - tall, 5, tall, x, floorLineY - FLOOR_H + 3, 5, tall);
      } else {
        ctx.fillStyle = "#8f8ba6";
        ctx.fillRect(x, floorLineY - FLOOR_H + 3, 5, tall);
      }
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      acc += dt;

      const lift = liftRef.current;
      while (acc >= FIXED_DT) {
        acc -= FIXED_DT;
        const ev = lift.step(FIXED_DT, dirRef.current);
        if (ev.length > 0) handleEvents(ev);
      }

      for (let i = 0; i < flashRef.current.length; i++) {
        flashRef.current[i] = Math.max(0, flashRef.current[i] - dt * 1.6);
      }
      if (landingRef.current) {
        landingRef.current.life -= dt;
        if (landingRef.current.life <= 0) landingRef.current = null;
      }
      for (const p of popsRef.current) {
        p.life -= dt;
        p.y -= 14 * dt;
      }
      popsRef.current = popsRef.current.filter((p) => p.life > 0);

      ctx.save();
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      ctx.imageSmoothingEnabled = false;

      // Sky & lawn
      ctx.fillStyle = "#4b5079";
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.fillStyle = "#6f9a5b";
      ctx.fillRect(0, GROUND_Y, CANVAS_W, CANVAS_H - GROUND_Y);
      ctx.fillStyle = "#8ab86f";
      ctx.fillRect(0, GROUND_Y, CANVAS_W, 2);

      const towerTop = lineY(FLOORS.length);
      ctx.fillStyle = "#3e3a55";
      ctx.fillRect(SHAFT_X - 4, towerTop - 6, SHAFT_W + ROOM_W + 10, 7);
      ctx.fillStyle = "#b5a0b3";
      ctx.fillRect(SHAFT_X - 4, towerTop - 6, SHAFT_W + ROOM_W + 10, 2);
      ctx.fillStyle = "#3e3a55";
      ctx.fillRect(SHAFT_X + 8, towerTop - 20, SHAFT_W - 16, 14);
      ctx.fillStyle = "#8f8ba6";
      ctx.fillRect(SHAFT_X + 10, towerTop - 18, SHAFT_W - 20, 2);
      ctx.fillStyle = "#3e3a55";
      ctx.fillRect(ROOM_X + ROOM_W, towerTop, 6, GROUND_Y - towerTop);

      // Rooms
      for (let i = 0; i < FLOORS.length; i++) {
        const y = lineY(i);
        const roomImg = imagesRef.current.rooms[i];
        if (roomImg && roomImg.complete && roomImg.naturalWidth > 0) {
          ctx.drawImage(roomImg, 0, 0, ROOM_W * 2, 128, ROOM_X, y - FLOOR_H, ROOM_W, FLOOR_H);
        } else {
          ctx.fillStyle = "#484463";
          ctx.fillRect(ROOM_X, y - FLOOR_H, ROOM_W, FLOOR_H);
        }

        const fl = flashRef.current[i];
        ctx.fillStyle = fl > 0.1 ? "#7be08a" : "#2e2a45";
        ctx.fillRect(ROOM_X, y - SLAB, ROOM_W, SLAB);

        const isGoal = i === targetRef.current;
        const signText = `${i + 1} ${FLOORS[i].name}`;
        ctx.font = "700 10px 'Segoe UI', system-ui, sans-serif";
        const tw = Math.ceil(ctx.measureText(signText).width) + 10;
        const sx = ROOM_X + ROOM_W - tw - 4;
        const sy = y - FLOOR_H + 4;
        ctx.fillStyle = "#242138";
        ctx.fillRect(sx, sy, tw, 15);
        ctx.fillStyle = isGoal ? "#7be08a" : "#ffcf65";
        ctx.fillRect(sx + 1, sy + 1, tw - 2, 13);
        ctx.fillStyle = isGoal ? "#c7f7ce" : "#fff1ab";
        ctx.fillRect(sx + 1, sy + 1, tw - 2, 1);
        ctx.fillStyle = "#281e36";
        ctx.fillText(signText, sx + 5, sy + 11);

        if (isGoal) {
          ctx.fillStyle = "#211e36";
          ctx.fillRect(ROOM_X + 8, y - 24, 64, 16);
          ctx.strokeStyle = "#7be08a";
          ctx.lineWidth = 1;
          ctx.strokeRect(ROOM_X + 8.5, y - 23.5, 63, 15);
          ctx.fillStyle = "#7be08a";
          ctx.font = "700 10px 'Segoe UI', system-ui, sans-serif";
          ctx.fillText("STOP HERE", ROOM_X + 12, y - 12);
        }
      }

      // Shaft well & guide rails
      ctx.fillStyle = "#302c48";
      ctx.fillRect(SHAFT_X, towerTop, SHAFT_W, GROUND_Y - towerTop + 8);
      ctx.fillStyle = "#3e3a55";
      ctx.fillRect(SHAFT_X, towerTop, 1, GROUND_Y - towerTop + 8);
      ctx.fillStyle = "#595470";
      ctx.fillRect(SHAFT_X + 2, towerTop, 1, GROUND_Y - towerTop + 8);

      // Perfect-stop bands beside shaft
      for (let i = 0; i < FLOORS.length; i++) {
        const y = lineY(i) - SLAB;
        const px = lift.perfectPx;
        if (lift.catchPx > 0) {
          const wide = px + lift.catchPx;
          ctx.fillStyle = "rgba(123, 224, 138, 0.32)";
          ctx.fillRect(SHAFT_X - 5, y - wide, 5, wide * 2);
        }
        ctx.fillStyle = flashRef.current[i] > 0.1 || i === targetRef.current ? "#7be08a" : "#6b8f7a";
        ctx.fillRect(SHAFT_X - 5, y - px, 5, px * 2);
        ctx.fillStyle = "rgba(123, 224, 138, 0.45)";
        ctx.fillRect(SHAFT_X, y, SHAFT_W, 1);
        drawDoor(ROOM_X - 5, lineY(i), lift.floorIndex === i ? lift.door : 0);
      }

      // Lift cables & wooden car
      const carFloorY = Math.round(lineY(lift.pos));
      const carRoofY = carFloorY - FLOOR_H + 3;
      ctx.fillStyle = "#11101c";
      ctx.fillRect(SHAFT_X + 26, towerTop, 1, Math.max(0, carRoofY - towerTop));
      ctx.fillRect(SHAFT_X + 45, towerTop, 1, Math.max(0, carRoofY - towerTop));

      const carImg = imagesRef.current.car;
      if (carImg && carImg.complete && carImg.naturalWidth > 0) {
        ctx.drawImage(carImg, SHAFT_X + 4, carRoofY);
      } else {
        ctx.fillStyle = "#b8934a";
        ctx.fillRect(SHAFT_X + 4, carRoofY, 64, 61);
      }

      // Miniature guest destination tag inside cab so trainees link the tag to the floor number.
      const tagX = SHAFT_X + 29;
      const tagY = carRoofY + 18;
      ctx.fillStyle = "#211e36";
      ctx.fillRect(tagX, tagY, 15, 19);
      ctx.fillStyle = "#9a62d8";
      ctx.fillRect(tagX + 1, tagY + 1, 13, 4);
      ctx.fillStyle = "#fff9ec";
      ctx.fillRect(tagX + 1, tagY + 5, 13, 11);
      ctx.fillStyle = "#7be08a";
      ctx.fillRect(tagX + 1, tagY + 16, 10, 2);
      ctx.fillStyle = "#211e36";
      ctx.font = "700 10px 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(String(targetRef.current + 1), tagX + 7.5, tagY + 14);
      ctx.textAlign = "left";

      // Level pointer on left of car
      ctx.fillStyle = "#ffecaa";
      ctx.fillRect(SHAFT_X - 5, carFloorY - SLAB - 1, 9, 2);

      drawDoor(ROOM_X - 9, carFloorY, lift.door);

      if (landingRef.current) {
        const restY = Math.round(lineY(landingRef.current.at) - SLAB);
        ctx.fillStyle = "#211e36";
        ctx.fillRect(SHAFT_X - 13, restY - 2, 15, 4);
        ctx.fillStyle = landingRef.current.color;
        ctx.fillRect(SHAFT_X - 12, restY - 1, 13, 2);
      }

      if (markerRef.current && lift.state === "MOVING" && Math.abs(lift.vel) > 0.05) {
        const stopY = Math.round(lineY(lift.predictedStop()) - SLAB);
        ctx.fillStyle = "#ffecaa";
        ctx.fillRect(SHAFT_X, stopY, SHAFT_W, 1);
        ctx.beginPath();
        ctx.moveTo(SHAFT_X - 12, stopY - 4);
        ctx.lineTo(SHAFT_X - 5, stopY);
        ctx.lineTo(SHAFT_X - 12, stopY + 4);
        ctx.closePath();
        ctx.fill();
      }

      ctx.font = "700 10px 'Segoe UI', system-ui, sans-serif";
      for (const p of popsRef.current) {
        const alpha = Math.min(1, (p.life / p.maxLife) * 2);
        const tw = Math.ceil(ctx.measureText(p.text).width) + 8;
        const px = Math.round(p.x - tw / 2);
        const py = Math.round(p.y - 11);
        ctx.globalAlpha = alpha * 0.92;
        ctx.fillStyle = "#211e36";
        ctx.fillRect(px, py, tw, 15);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, px + 4, py + 11);
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const pressHold = (dir: LiftDir, e: PointerEvent) => {
    e.preventDefault();
    activePointerIdRef.current = e.pointerId;
    const target = e.currentTarget as HTMLElement;
    try {
      target.setPointerCapture(e.pointerId);
    } catch {
      // Some synthetic or legacy touch events reject capture.
    }
    containerRef.current?.focus({ preventScroll: true });
    btnDirRef.current = dir;
    recomputeDir();
  };

  const releaseHold = (e?: PointerEvent) => {
    if (e && activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) {
      return;
    }
    activePointerIdRef.current = null;
    btnDirRef.current = 0;
    recomputeDir();
  };

  return (
    <div
      class="lift-panel needs-js"
      ref={containerRef}
      tabIndex={0}
      aria-label="Interactive lift training panel. Use W and S or arrow keys when focused, or hold the Up and Down buttons."
    >
      <div class="train-dest" data-result={lastResult}>
        <div class="guest-tag" aria-hidden="true" title="Guest tag: trait color, destination floor, patience bar">
          <div class="guest-tag-top" />
          <div class="guest-tag-num">{targetFloor + 1}</div>
          <div class="guest-tag-bar"><span /></div>
        </div>
        <div class="train-dest-copy">
          <div class="train-dest-title">
            Stop at Floor {targetFloor + 1} - {FLOORS[targetFloor].name}
          </div>
          <p class="train-dest-gap" aria-live="polite" aria-atomic="true">
            {lastStatus}
          </p>
        </div>
      </div>

      <div class="train-shaft-wrap">
        <canvas
          ref={canvasRef}
          width={CANVAS_W * 2}
          height={CANVAS_H * 2}
          role="img"
          aria-label={`Four-floor training shaft. Guest wants Floor ${targetFloor + 1}, ${FLOORS[targetFloor].name}.`}
          onClick={() => containerRef.current?.focus({ preventScroll: true })}
        />
      </div>

      <div class="train-controls">
        <div class="hold-row">
          <button
            type="button"
            class="hold-btn"
            data-active={activeDir === 1}
            aria-pressed={activeDir === 1}
            onPointerDown={(e) => pressHold(1, e)}
            onPointerUp={releaseHold}
            onPointerCancel={releaseHold}
            onLostPointerCapture={() => releaseHold()}
            onKeyDown={(e) => {
              if (e.key === " " || e.key === "Enter") {
                e.preventDefault();
                btnKeyDirRef.current = 1;
                recomputeDir();
              }
            }}
            onBlur={() => {
              if (btnKeyDirRef.current === 1) {
                btnKeyDirRef.current = 0;
                recomputeDir();
              }
            }}
          >
            <span class="hold-label">
              <svg width="10" height="7" viewBox="0 0 10 7" fill="currentColor" aria-hidden="true">
                <path d="M5 0L10 7H0Z" />
              </svg>
              Hold Up
            </span>
            <small>Key W / ↑</small>
          </button>
          <button
            type="button"
            class="hold-btn"
            data-active={activeDir === -1}
            aria-pressed={activeDir === -1}
            onPointerDown={(e) => pressHold(-1, e)}
            onPointerUp={releaseHold}
            onPointerCancel={releaseHold}
            onLostPointerCapture={() => releaseHold()}
            onKeyDown={(e) => {
              if (e.key === " " || e.key === "Enter") {
                e.preventDefault();
                btnKeyDirRef.current = -1;
                recomputeDir();
              }
            }}
            onBlur={() => {
              if (btnKeyDirRef.current === -1) {
                btnKeyDirRef.current = 0;
                recomputeDir();
              }
            }}
          >
            <span class="hold-label">
              <svg width="10" height="7" viewBox="0 0 10 7" fill="currentColor" aria-hidden="true">
                <path d="M0 0H10L5 7Z" />
              </svg>
              Hold Down
            </span>
            <small>Key S / ↓</small>
          </button>
        </div>

        <div class="train-stats">
          <div class="train-stat">
            <span>Perfects</span>
            <strong>{perfectCount}</strong>
          </div>
          <div class="train-stat">
            <span>Stops</span>
            <strong>{stopCount}</strong>
          </div>
          <div class="train-stat">
            <span>Best gap</span>
            <strong>{bestMissPx !== null ? `${bestMissPx.toFixed(1)} px` : "—"}</strong>
          </div>
        </div>
      </div>

      <div class="train-assists">
        <div class="assist-group" role="group" aria-label="Handling preset">
          <span class="assist-label">Cab feel</span>
          {(["heavy", "standard", "nimble"] as LiftPreset[]).map((p) => (
            <button
              key={p}
              type="button"
              class="assist-btn"
              aria-pressed={preset === p}
              onClick={() => {
                audio.play("choose");
                setPreset(p);
              }}
            >
              {p[0].toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>

        <div class="assist-group" role="group" aria-label="Stop assists">
          <button
            type="button"
            class="assist-btn"
            aria-pressed={showMarker}
            onClick={() => {
              audio.play("choose");
              setShowMarker((v) => !v);
            }}
          >
            Stop marker: {showMarker ? "On" : "Off"}
          </button>
          <button
            type="button"
            class="assist-btn"
            aria-pressed={catchHelp}
            onClick={() => {
              audio.play("choose");
              setCatchHelp((v) => !v);
            }}
          >
            Catch help (+3 px): {catchHelp ? "On" : "Off"}
          </button>
        </div>

        <p class="train-note">
          The guest tag shows their trait color, floor number, and patience bar. Land within ±3 px for fast doors and +$2.{" "}
          <a class="text-link" href="/guide">Read the manual</a>
        </p>
      </div>
    </div>
  );
}
