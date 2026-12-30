import { guests, stops, tick, type LobbyRide } from "./lobbyRide";
import { audio } from "./audio";

const FLOOR = 64;
const SHAFT = 72;
const HEIGHT = stops.length * FLOOR;
const line = (position: number) => HEIGHT - Math.round(position * FLOOR);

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

export async function createPainter(canvas: HTMLCanvasElement) {
  const [car, door, people] = await Promise.all([
    load("/assets/made/car/wood.png"),
    load("/assets/made/car/door.png"),
    Promise.all(guests.map((guest) => portrait(guest.src))),
  ]);
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;

  function paintDoor(x: number, bottom: number, open: number) {
    const height = Math.round((1 - open) * door.height);
    if (height) ctx.drawImage(door, 0, door.height - height, 5, height, x, bottom - 61, 5, height);
  }

  function person(guest: number, x: number, feet: number, target?: number) {
    x = Math.round(x);
    ctx.fillStyle = "rgba(32, 27, 53, .35)";
    ctx.fillRect(x - 7, feet - 1, 14, 2);
    ctx.drawImage(people[guest], 16, 22, 16, 32, x - 8, feet - 32, 16, 32);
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
    const { lift, passenger, waiting, from, phase, elapsed, walkingProgress } = ride;
    const bottom = line(lift.pos);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#302c48";
    ctx.fillRect(0, 0, SHAFT, HEIGHT);
    ctx.fillStyle = "#181528";
    for (const x of [26, 45]) ctx.fillRect(x, 0, 2, bottom - 61);
    ctx.fillStyle = "#595470";
    for (const x of [2, 64]) ctx.fillRect(x, 0, 2, HEIGHT);
    for (let i = 0; i < stops.length; i++) {
      const y = line(i);
      paintDoor(SHAFT - 5, y, lift.floorIndex === i ? lift.door : 0);
      ctx.fillStyle = i === passenger.to ? "#ffcf65" : "#79748b";
      ctx.fillRect(0, y - 5, 6, 4);
    }
    ctx.drawImage(car, 3, bottom - 61);
    paintDoor(SHAFT - 10, bottom, lift.door);

    const boarding = phase === "boarding";
    const leaving = phase === "leaving";
    for (const [i, next] of waiting.entries()) {
      if (i === from && (phase === "request" || boarding)) continue;
      if (i === from && phase === "riding") ctx.globalAlpha = Math.min(1, elapsed);
      person(next.guest, 90, line(i) - 4, next.to);
      ctx.globalAlpha = 1;
    }

    const stride = boarding || leaving ? Math.round(Math.abs(Math.sin(walkingProgress * 4 * Math.PI)) * 2) : 0;
    const x = phase === "request" ? 90 : boarding ? 90 - 56 * walkingProgress : leaving ? 34 + 115 * walkingProgress : 34;
    if (leaving) ctx.globalAlpha = Math.min(1, 4 * (1 - walkingProgress));
    person(passenger.guest, x, bottom - 4 - stride, leaving || phase === "arrival" ? undefined : passenger.to);
    ctx.globalAlpha = 1;
  };
}

// Keep the same fixed simulation tick as the training shaft, independent of display refresh rate.
export function animateRide(ride: LobbyRide, paint: (ride: LobbyRide) => void, onPhase: () => void) {
  let frame = 0;
  let last = performance.now();
  let pending = 0;
  const advance = (now: number) => {
    pending += Math.min(0.1, (now - last) / 1000);
    last = now;
    const before = ride.phase;
    while (pending >= tick) {
      ride.step();
      pending -= tick;
    }
    if (before !== ride.phase) {
      if (ride.phase === "riding") audio.play("door_close");
      if (ride.phase === "arrival") {
        audio.playChime(stops[ride.passenger.to].chimeIndex ?? ride.passenger.to);
        audio.play(ride.lift.lastPerfect ? "door_snap" : "door_open");
      }
      onPhase();
    }
    if (before !== ride.phase || (ride.phase !== "request" && ride.phase !== "arrival")) paint(ride);
    frame = requestAnimationFrame(advance);
  };
  frame = requestAnimationFrame(advance);
  return () => cancelAnimationFrame(frame);
}
