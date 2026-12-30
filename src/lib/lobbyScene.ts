import { guests, stops, walk, type LobbyRide } from "./lobbyRide";
import { audio } from "./audio";

const FLOOR = 64;
const SHAFT = 72;
const HEIGHT = stops.length * FLOOR;
const QUEUE = 90;
const CAB = 34;
const HALL = 151;
const snap = (px: number) => Math.round(px * 2) / 2;
const line = (position: number) => HEIGHT - snap(position * FLOOR);

async function load(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

// The public portraits are opaque 2x cards. Match the wallpaper one panel
// away on either side, preserving the outline and the clothes of each guest.
async function portrait(src: string) {
  const image = await load(src);
  const card = document.createElement("canvas");
  card.width = 48;
  card.height = 64;
  const ctx = card.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(image, 0, 0, card.width, card.height);
  const pixels = ctx.getImageData(0, 0, card.width, card.height);
  const rgba = new Uint32Array(pixels.data.buffer);
  for (let y = 22; y < 54; y++) {
    for (let x = 16; x < 32; x++) {
      const here = y * card.width + x;
      if (rgba[here] === rgba[here + (x < 24 ? -8 : 8)]) rgba[here] = 0;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return card;
}

export async function createPainter(canvas: HTMLCanvasElement, speech: HTMLDivElement) {
  const [car, door, people] = await Promise.all([
    load("/assets/made/car/wood.png"),
    load("/assets/made/car/door.png"),
    Promise.all(guests.map((guest) => portrait(guest.src))),
  ]);
  const ctx = canvas.getContext("2d")!;
  // Two samples per art pixel keep slow approaches smooth on larger screens.
  canvas.width = 2 * 320;
  canvas.height = 2 * HEIGHT;
  ctx.scale(2, 2);
  ctx.imageSmoothingEnabled = false;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  function paintDoor(x: number, bottom: number, open: number) {
    const height = snap((1 - open) * door.height);
    if (height) ctx.drawImage(door, 0, door.height - height, 5, height, x, bottom - 61, 5, height);
  }

  function person(guest: number, x: number, feet: number, time: number, target?: number, distance = 0) {
    x = snap(x);
    feet = snap(feet);
    ctx.fillStyle = "rgba(32, 27, 53, .35)";
    ctx.fillRect(x - 7, feet - 1, 14, 2);
    const stride = reduced.matches ? 0 : Math.sin(distance * Math.PI / 14);
    const idle = reduced.matches ? 0 : Math.sin(time * 3 + guest * 1.7) * 0.55;
    const head = feet - 32 - snap(idle + Math.abs(stride));
    ctx.drawImage(people[guest], 16, 22, 16, 28, x - 8, head, 16, 28);
    // Plant one foot on the sill while the other swings through.
    for (const side of [-1, 1]) {
      const offset = side < 0 ? -8 : 0;
      const ankle = head + 28;
      const sole = feet - snap(Math.max(0, side * stride) * 2);
      ctx.drawImage(people[guest], 24 + offset, 50, 8, 4, x + offset, ankle, 8, sole - ankle);
    }
    if (target === undefined) return;
    ctx.fillStyle = "#332d47";
    ctx.fillRect(x - 7, feet - 41, 14, 16);
    ctx.fillStyle = "#" + (guests[guest].color ?? "ffcd61");
    ctx.fillRect(x - 6, feet - 40, 12, 3);
    ctx.fillStyle = "#fff9ec";
    ctx.fillRect(x - 6, feet - 37, 12, 11);
    ctx.fillStyle = "#302b45";
    ctx.textAlign = "center";
    ctx.font = "16px Monogram, monospace";
    ctx.fillText(String(target + 1), x, feet - 28);
  }

  return (ride: LobbyRide) => {
    const { lift, passenger, waiting, from, phase, elapsed, time, walkingProgress } = ride;
    const bottom = line(ride.position);
    ctx.clearRect(0, 0, 320, HEIGHT);
    ctx.fillStyle = "#302c48";
    ctx.fillRect(0, 0, SHAFT, HEIGHT);
    ctx.fillStyle = "#181528";
    for (const x of [26, 45]) ctx.fillRect(x, 0, 2, bottom - 61);
    ctx.fillStyle = "#595470";
    for (const x of [2, 64]) ctx.fillRect(x, 0, 2, HEIGHT);
    for (let i = 0; i < stops.length; i++) {
      const y = line(i);
      paintDoor(SHAFT - 5, y, lift.floorIndex === i ? ride.door : 0);
      ctx.fillStyle = i === passenger.to ? "#ffcf65" : "#79748b";
      ctx.fillRect(0, y - 5, 6, 4);
    }
    ctx.drawImage(car, 3, bottom - 61);
    paintDoor(SHAFT - 10, bottom, ride.door);

    const boarding = phase === "boarding";
    const leaving = phase === "leaving";
    const { arriving, age, opacity } = ride.announcement;
    const travel = walk(walkingProgress);
    const aside = arriving ? walk(age / 0.28) * (1 - walk((travel - 0.68) / 0.32)) : 0;
    for (const [i, next] of waiting.entries()) {
      if (i === from && (phase === "request" || boarding)) continue;
      const entering = i === from && phase === "riding";
      const approach = entering ? walk((elapsed - 0.15) / 1.05) : 1;
      const stepBack = i === passenger.to ? aside : 0;
      const offset = (HALL - QUEUE) * (1 - approach);
      if (entering) ctx.globalAlpha = walk(approach * 4);
      person(next.guest, QUEUE + offset + stepBack * 5, line(i) - 4 - stepBack * 11, time, next.to, offset);
      ctx.globalAlpha = 1;
    }

    let x = phase === "request" ? QUEUE : CAB;
    if (boarding) x = QUEUE + (CAB - QUEUE) * travel;
    if (leaving) {
      x = CAB + (HALL - CAB) * travel;
      ctx.globalAlpha = walk((1 - travel) * 4);
    }
    person(passenger.guest, x, bottom - 4, time, arriving ? undefined : passenger.to, x - CAB);
    ctx.globalAlpha = 1;

    speech.style.opacity = String(opacity);
    const rise = arriving ? walk(age / 1.25) * -14 : (1 - walk(age / 0.18)) * 12;
    speech.style.transform = reduced.matches ? "none" : "translateY(" + rise + "%)";
  };
}

// Keep the same fixed simulation tick as the training shaft, independent of display refresh rate.
export function animateRide(ride: LobbyRide, paint: (ride: LobbyRide) => void, onPhase: () => void) {
  let frame = 0;
  let last = performance.now();
  const advance = (now: number) => {
    const before = ride.phase;
    ride.advance(Math.max(0, Math.min(0.1, (now - last) / 1000)));
    last = now;
    if (before !== ride.phase) {
      if (ride.phase === "riding") audio.play("door_close");
      if (ride.phase === "arrival") {
        audio.playChime(stops[ride.passenger.to].chimeIndex ?? ride.passenger.to);
        audio.play(ride.lift.lastPerfect ? "door_snap" : "door_open");
      }
      onPhase();
    }
    paint(ride);
    frame = requestAnimationFrame(advance);
  };
  frame = requestAnimationFrame(advance);
  return () => cancelAnimationFrame(frame);
}
