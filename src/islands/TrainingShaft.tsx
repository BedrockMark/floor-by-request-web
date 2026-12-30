import { useEffect, useRef, useState } from "preact/hooks";
import { audio } from "../lib/audio";
import {
  Lift,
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
  const [lastStatus, setLastStatus] = useState<string>("Hold UP or W, then release early to coast onto Floor 3.");
  const [lastWasPerfect, setLastWasPerfect] = useState<boolean | null>(null);
  const [activeDir, setActiveDir] = useState<LiftDir>(0);

  const dirRef = useRef<LiftDir>(0);
  const keyUpRef = useRef(false);
  const keyDownRef = useRef(false);
  const btnDirRef = useRef<LiftDir>(0);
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
    } else if (keyUpRef.current && !keyDownRef.current) {
      next = 1;
    } else if (keyDownRef.current && !keyUpRef.current) {
      next = -1;
    }
    dirRef.current = next;
    setActiveDir(next);
  };

  // Preload tiny pixel art images for Canvas drawing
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

  // Keyboard support: W/S always (outside inputs); ArrowUp/ArrowDown when Training Shaft is focused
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
      }
    };

    const onBlur = () => {
      keyUpRef.current = false;
      keyDownRef.current = false;
      btnDirRef.current = 0;
      recomputeDir();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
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
        } else if (ev.type === "stop" && !ev.again) {
          const absMiss = Math.abs(ev.missPx);
          setStopCount((c) => c + 1);
          setBestMissPx((prev) => (prev === null ? absMiss : Math.min(prev, absMiss)));
          setLastWasPerfect(ev.perfect);

          const isTarget = ev.floor === targetRef.current;
          const label = ev.perfect ? "PERFECT +$2" : formatMissLabel(ev.missPx);
          landingRef.current = {
            at: ev.at,
            color: ev.perfect ? "#7be08a" : "#eb5046",
            life: 1.4,
          };
          popsRef.current.push({
            x: ROOM_X + 94,
            y: lineY(ev.floor) - 42,
            text: label,
            color: ev.perfect ? "#7be08a" : "#ffecaa",
            life: 1.25,
            maxLife: 1.25,
          });

          if (ev.perfect) {
            flashRef.current[ev.floor] = 1.0;
            setPerfectCount((p) => p + 1);
            audio.play("perfect");
            audio.playChime(ev.floor);
            setLastStatus(
              isTarget
                ? `PERFECT on Floor ${ev.floor + 1} (${absMiss.toFixed(1)} px)! Doors snapped open in 0.12 s.`
                : `PERFECT on Floor ${ev.floor + 1} (${absMiss.toFixed(1)} px)! Now try Floor ${targetRef.current + 1}.`,
            );
          } else {
            audio.play("clunk");
            setLastStatus(
              `Stopped ${formatMissLabel(ev.missPx)} at Floor ${ev.floor + 1} — creeping level (0.60 s slow doors).`,
            );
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
        p.y -= 16 * dt;
      }
      popsRef.current = popsRef.current.filter((p) => p.life > 0);

      // Draw crisp 1x logical space onto 2x canvas
      ctx.save();
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      ctx.imageSmoothingEnabled = false;

      // Sky background
      ctx.fillStyle = "#74aad6";
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Grass strip at ground
      ctx.fillStyle = "#6f9a5b";
      ctx.fillRect(0, GROUND_Y, CANVAS_W, CANVAS_H - GROUND_Y);
      ctx.fillStyle = "#8ab86f";
      ctx.fillRect(0, GROUND_Y, CANVAS_W, 2);

      const towerTop = lineY(FLOORS.length);
      // Roof cornice & engine house
      ctx.fillStyle = "#3e3a55";
      ctx.fillRect(SHAFT_X - 4, towerTop - 6, SHAFT_W + ROOM_W + 10, 7);
      ctx.fillStyle = "#8f8ba6";
      ctx.fillRect(SHAFT_X - 4, towerTop - 6, SHAFT_W + ROOM_W + 10, 2);
      ctx.fillStyle = "#3e3a55";
      ctx.fillRect(SHAFT_X + 8, towerTop - 20, SHAFT_W - 16, 14);
      ctx.fillStyle = "#8f8ba6";
      ctx.fillRect(SHAFT_X + 10, towerTop - 18, SHAFT_W - 20, 2);

      // Right exterior wall
      ctx.fillStyle = "#3e3a55";
      ctx.fillRect(ROOM_X + ROOM_W, towerTop, 6, GROUND_Y - towerTop);

      // Rooms
      for (let i = 0; i < FLOORS.length; i++) {
        const y = lineY(i);
        const roomImg = imagesRef.current.rooms[i];
        if (roomImg && roomImg.complete && roomImg.naturalWidth > 0) {
          // Source is 768x128 (2x of 384x64). Crop left portion cleanly at 2:1 -> ROOM_W x 64
          ctx.drawImage(roomImg, 0, 0, ROOM_W * 2, 128, ROOM_X, y - FLOOR_H, ROOM_W, FLOOR_H);
        } else {
          ctx.fillStyle = "#484463";
          ctx.fillRect(ROOM_X, y - FLOOR_H, ROOM_W, FLOOR_H);
        }

        // Girder slab (flashes green on PERFECT)
        const fl = flashRef.current[i];
        ctx.fillStyle = fl > 0.1 ? "#7be08a" : "#3e3a55";
        ctx.fillRect(ROOM_X, y - SLAB, ROOM_W, SLAB);

        // Floor brass sign plate in top right
        const isGoal = i === targetRef.current;
        const signText = `${i + 1} ${FLOORS[i].name}`;
        ctx.font = "700 10px 'Segoe UI', system-ui, sans-serif";
        const tw = Math.ceil(ctx.measureText(signText).width) + 10;
        const sx = ROOM_X + ROOM_W - tw - 4;
        const sy = y - FLOOR_H + 4;
        ctx.fillStyle = "#3e3a55";
        ctx.fillRect(sx, sy, tw, 15);
        ctx.fillStyle = isGoal ? "#7be08a" : "#ecc860";
        ctx.fillRect(sx + 1, sy + 1, tw - 2, 13);
        ctx.fillStyle = isGoal ? "#c7f7ce" : "#fbe6a0";
        ctx.fillRect(sx + 1, sy + 1, tw - 2, 1);
        ctx.fillStyle = "#2c2a42";
        ctx.fillText(signText, sx + 5, sy + 11);

        // Target floor beacon badge on the left sill
        if (isGoal) {
          ctx.fillStyle = "#2c2a42";
          ctx.fillRect(ROOM_X + 8, y - 24, 62, 16);
          ctx.strokeStyle = "#7be08a";
          ctx.lineWidth = 1;
          ctx.strokeRect(ROOM_X + 8.5, y - 23.5, 61, 15);
          ctx.fillStyle = "#7be08a";
          ctx.font = "700 10px 'Segoe UI', system-ui, sans-serif";
          ctx.fillText("STOP HERE", ROOM_X + 12, y - 12);
        }
      }

      // Shaft well & guide rails
      ctx.fillStyle = "#34324a";
      ctx.fillRect(SHAFT_X, towerTop, SHAFT_W, GROUND_Y - towerTop + 8);
      ctx.fillStyle = "#3e3a55";
      ctx.fillRect(SHAFT_X, towerTop, 1, GROUND_Y - towerTop + 8);
      ctx.fillStyle = "#54526e";
      ctx.fillRect(SHAFT_X + 2, towerTop, 1, GROUND_Y - towerTop + 8);

      // Floor perfect-stop bands beside shaft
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

        // Floor landing door
        drawDoor(ROOM_X - 5, lineY(i), lift.floorIndex === i ? lift.door : 0);
      }

      // Lift cables
      const carFloorY = Math.round(lineY(lift.pos));
      const carRoofY = carFloorY - FLOOR_H + 3;
      ctx.fillStyle = "#11101c";
      ctx.fillRect(SHAFT_X + 26, towerTop, 1, Math.max(0, carRoofY - towerTop));
      ctx.fillRect(SHAFT_X + 45, towerTop, 1, Math.max(0, carRoofY - towerTop));

      // Wooden Lift Car
      const carImg = imagesRef.current.car;
      if (carImg && carImg.complete && carImg.naturalWidth > 0) {
        ctx.drawImage(carImg, SHAFT_X + 4, carRoofY);
      } else {
        ctx.fillStyle = "#b8934a";
        ctx.fillRect(SHAFT_X + 4, carRoofY, 64, 61);
      }

      // Level pointer on left of car
      ctx.fillStyle = "#ffecaa";
      ctx.fillRect(SHAFT_X - 5, carFloorY - SLAB - 1, 9, 2);

      // Inner car door
      drawDoor(ROOM_X - 9, carFloorY, lift.door);

      // Landing marker flash
      if (landingRef.current) {
        const restY = Math.round(lineY(landingRef.current.at) - SLAB);
        ctx.fillStyle = "#2c2a42";
        ctx.fillRect(SHAFT_X - 13, restY - 2, 15, 4);
        ctx.fillStyle = landingRef.current.color;
        ctx.fillRect(SHAFT_X - 12, restY - 1, 13, 2);
      }

      // Live coast Stop Marker matching ShiftView._draw_car()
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

      // Floating readable plates (PERFECT / X.X px high)
      ctx.font = "700 10px 'Segoe UI', system-ui, sans-serif";
      for (const p of popsRef.current) {
        const alpha = Math.min(1, (p.life / p.maxLife) * 2);
        const tw = Math.ceil(ctx.measureText(p.text).width) + 8;
        const px = Math.round(p.x - tw / 2);
        const py = Math.round(p.y - 11);
        ctx.globalAlpha = alpha * 0.92;
        ctx.fillStyle = "#2c2a42";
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

  const holdDir = (dir: LiftDir) => {
    btnDirRef.current = dir;
    recomputeDir();
  };

  const releaseDir = () => {
    btnDirRef.current = 0;
    recomputeDir();
  };

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      aria-label="Interactive Training Shaft"
      style={{ display: "flex", flexDirection: "column", gap: "14px", outline: "none" }}
    >
      {/* Rider Tag Anatomy Mini-Lesson */}
      <div
        class="px-panel--deep"
        style={{
          padding: "12px 14px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          {/* Enlarged exact replica of ShiftView._tag() */}
          <div
            aria-hidden="true"
            style={{
              width: "44px",
              background: "var(--edge)",
              padding: "3px",
              display: "flex",
              flexDirection: "column",
              gap: "3px",
              flexShrink: 0,
            }}
          >
            <div style={{ background: "var(--trait-vip)", height: "24px", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <span
                class="trait-chip__icon"
                style={{
                  width: "18px",
                  height: "18px",
                  backgroundColor: "#ffffff",
                  maskImage: "url('/assets/made/traits/vip.png')",
                  WebkitMaskImage: "url('/assets/made/traits/vip.png')",
                }}
              />
            </div>
            <div
              class="code-font"
              style={{
                background: "#ffffff",
                color: "#1f1c30",
                fontSize: "20px",
                fontWeight: 800,
                lineHeight: "24px",
                textAlign: "center",
              }}
            >
              4
            </div>
            <div style={{ background: "var(--ink)", height: "6px" }}>
              <div style={{ background: "var(--good)", width: "75%", height: "100%" }} />
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "3px", fontSize: "14px" }}>
            <span class="px-font" style={{ fontSize: "15px", color: "var(--brass)" }}>
              Read every rider tag in 1 second:
            </span>
            <span>
              <strong style={{ color: "var(--trait-vip)" }}>Top color &amp; icon</strong> = trait (who clashes with whom)
            </span>
            <span>
              <strong style={{ color: "var(--white)" }}>Middle number (4)</strong> = floor they want to reach
            </span>
            <span>
              <strong style={{ color: "var(--good)" }}>Bottom bar</strong> = patience left (walk-out costs -$6)
            </span>
          </div>
        </div>
        <a class="px-btn px-btn--sm" href="/guide">
          FULL FIELD MANUAL →
        </a>
      </div>

      {/* Main Shaft + Controls Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: "16px", alignItems: "start" }}>
        {/* Canvas Container */}
        <div
          class="px-panel--deep"
          style={{ padding: "10px", display: "flex", flexDirection: "column", gap: "8px", alignItems: "center" }}
        >
          <canvas
            ref={canvasRef}
            width={CANVAS_W * 2}
            height={CANVAS_H * 2}
            class="pixel-art"
            style={{
              width: "100%",
              maxWidth: `${CANVAS_W * 2}px`,
              height: "auto",
              border: "2px solid var(--edge)",
              touchAction: "none",
            }}
            onClick={() => containerRef.current?.focus()}
          />

          {/* Big Touch & Mouse Hold Buttons */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", width: "100%" }}>
            <button
              type="button"
              class={`px-btn ${activeDir === 1 ? "px-btn--brass" : ""}`}
              style={{ touchAction: "none", padding: "12px 10px", fontSize: "14px", whiteSpace: "nowrap" }}
              onPointerDown={(e) => {
                e.preventDefault();
                containerRef.current?.focus();
                holdDir(1);
              }}
              onPointerUp={releaseDir}
              onPointerLeave={releaseDir}
              onPointerCancel={releaseDir}
            >
              ▲ HOLD UP [W]
            </button>
            <button
              type="button"
              class={`px-btn ${activeDir === -1 ? "px-btn--brass" : ""}`}
              style={{ touchAction: "none", padding: "12px 10px", fontSize: "14px", whiteSpace: "nowrap" }}
              onPointerDown={(e) => {
                e.preventDefault();
                containerRef.current?.focus();
                holdDir(-1);
              }}
              onPointerUp={releaseDir}
              onPointerLeave={releaseDir}
              onPointerCancel={releaseDir}
            >
              ▼ HOLD DOWN [S]
            </button>
          </div>
        </div>

        {/* Right Telemetry & Preset Panel */}
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div
            class="px-panel--deep"
            style={{
              padding: "12px 14px",
              borderColor:
                lastWasPerfect === true
                  ? "var(--good)"
                  : lastWasPerfect === false
                    ? "var(--warn)"
                    : "var(--brass)",
            }}
          >
            <div class="px-label" style={{ color: "var(--brass)", marginBottom: "4px" }}>
              TARGET: FLOOR {targetFloor + 1} ({FLOORS[targetFloor].name.toUpperCase()})
            </div>
            <p class="body-copy" style={{ margin: 0, fontWeight: 600 }}>
              {lastStatus}
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px" }}>
            <div class="px-panel--deep" style={{ padding: "10px 12px" }}>
              <div class="px-label">PERFECTS</div>
              <div class="code-font" style={{ fontSize: "22px", fontWeight: 700, color: "var(--good)" }}>
                {perfectCount}
              </div>
            </div>
            <div class="px-panel--deep" style={{ padding: "10px 12px" }}>
              <div class="px-label">STOPS</div>
              <div class="code-font" style={{ fontSize: "22px", fontWeight: 700, color: "var(--paper)" }}>
                {stopCount}
              </div>
            </div>
            <div class="px-panel--deep" style={{ padding: "10px 12px" }}>
              <div class="px-label">BEST MISS</div>
              <div class="code-font" style={{ fontSize: "22px", fontWeight: 700, color: "var(--brass)" }}>
                {bestMissPx !== null ? `${bestMissPx.toFixed(1)}px` : "—"}
              </div>
            </div>
          </div>

          {/* Handling Preset Selector */}
          <div class="px-panel--deep" style={{ padding: "12px 14px", display: "flex", flexDirection: "column", gap: "10px" }}>
            <div>
              <div class="px-label" style={{ marginBottom: "6px" }}>HANDLING PRESET (EXACT GAME PHYSICS)</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {(["heavy", "standard", "nimble"] as LiftPreset[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    class={`px-btn px-btn--sm ${preset === p ? "px-btn--brass" : ""}`}
                    onClick={() => {
                      audio.play("choose");
                      setPreset(p);
                    }}
                  >
                    {p.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              <button
                type="button"
                class={`px-btn px-btn--sm ${showMarker ? "px-btn--active" : ""}`}
                onClick={() => {
                  audio.play("choose");
                  setShowMarker((v) => !v);
                }}
                aria-pressed={showMarker}
              >
                STOP MARKER: {showMarker ? "ON" : "OFF"}
              </button>
              <button
                type="button"
                class={`px-btn px-btn--sm ${catchHelp ? "px-btn--active" : ""}`}
                onClick={() => {
                  audio.play("choose");
                  setCatchHelp((v) => !v);
                }}
                aria-pressed={catchHelp}
              >
                CATCH HELP (+3px): {catchHelp ? "ON" : "OFF"}
              </button>
            </div>

            <p class="body-dim" style={{ margin: 0, fontSize: "13px" }}>
              Tip: Watch the white triangle beside the shaft. When it hits the green floor band, let go — the cab coasts to rest within ±3 px for a fast 0.12 s door snap and +$2 bonus!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
