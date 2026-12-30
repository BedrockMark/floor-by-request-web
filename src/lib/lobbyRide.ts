import { Lift, resolveLiftTuning, type LiftDir } from "./liftPhysics";
import { wiki } from "./wikiData";

const rooms = wiki.items.flatMap((item) => {
  if (item.slot !== "floor" || item.media?.kind !== "room") return [];
  return [{ ...item, src: item.media.src, label: item.id === "F02" ? "Ice Cream" : item.name }];
});

export const stops = ["F01", "F02", "F03", "F06"].map((id) => {
  const room = rooms.find((entry) => entry.id === id);
  if (!room) throw new Error("Missing lobby room " + id);
  return room;
});

// Keep the ground floor and the lift's physical stops. Only the tenants change.
export function shuffleRooms(current: typeof stops, random = Math.random) {
  const available = rooms.filter((room) => !current.includes(room));
  if (available.length < current.length - 1) return current;
  return [current[0], ...current.slice(1).map(() =>
    available.splice(Math.floor(random() * available.length), 1)[0]
  )];
}

export const guests = wiki.items.flatMap((item) =>
  item.slot === "rider" && item.media?.kind === "portrait"
    ? [{ id: item.id, name: item.name, src: item.media.src, color: wiki.traits.traits[item.traits[0]]?.color }]
    : [],
);

interface Passenger {
  guest: number;
  to: number;
}

type Phase = "request" | "boarding" | "riding" | "arrival" | "leaving";
export const tick = wiki.tuning.tick;
const stepTime = wiki.tuning.riders.step;
const requestTime = 0.8;
const arrivalTime = 0.28;
const boardTime = 2 * stepTime;
const exitTime = 3 * stepTime;

// Ease the first and last steps while keeping an even stride in the middle.
export function walk(t: number) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

// One passenger per trip. Only the direction input is automated, including when to let go.
export class LobbyRide {
  readonly lift = new Lift(resolveLiftTuning(wiki.tuning), stops.length);
  readonly waiting: Passenger[] = [];
  from = 0;
  passenger: Passenger;
  phase: Phase = "request";
  elapsed = 0;
  time = 0;
  private pending = 0;
  private previousPos = 0;
  private previousDoor = 1;
  private input: LiftDir = 0;
  private releaseAt = 0;

  constructor(private random = Math.random) {
    for (let floor = 0; floor < stops.length; floor++) this.waiting.push(this.next(floor));
    this.passenger = this.waiting[0];
  }

  private next(from: number): Passenger {
    const pool = guests.map((_, i) => i).filter((i) => !this.waiting.some((p) => p.guest === i));
    const guest = pool.length ? pool[Math.floor(this.random() * pool.length)] : 0;
    const other = Math.floor(this.random() * (stops.length - 1));
    return { guest, to: other >= from ? other + 1 : other };
  }

  get walkingProgress() {
    return Math.min(1, this.elapsed / (this.phase === "leaving" ? exitTime : boardTime));
  }

  // A single clock drives the doors, guests and text. Keep the fractional
  // tick across pauses. Only the displayed lift pose is interpolated.
  advance(seconds: number) {
    this.pending += seconds;
    while (this.pending >= tick) {
      this.previousPos = this.lift.pos;
      this.previousDoor = this.lift.door;
      this.step();
      this.pending -= tick;
    }
  }

  get position() {
    return this.previousPos + (this.lift.pos - this.previousPos) * (this.pending / tick);
  }

  get door() {
    return this.previousDoor + (this.lift.door - this.previousDoor) * (this.pending / tick);
  }

  get announcement() {
    const arriving = this.phase === "arrival" || this.phase === "leaving";
    const age = this.elapsed + (this.phase === "boarding" ? requestTime : this.phase === "leaving" ? arrivalTime : 0);
    const life = arriving ? arrivalTime + exitTime : requestTime + boardTime;
    const opacity = this.phase === "riding" ? 0 : walk(age / 0.14) * walk((life - age) / 0.28);
    return { arriving, age, opacity };
  }

  private enter(phase: Phase) {
    this.phase = phase;
    this.elapsed = 0;
  }

  private step() {
    this.time += tick;
    this.elapsed += tick;
    switch (this.phase) {
      case "request":
        if (this.elapsed >= requestTime) this.enter("boarding");
        break;
      case "boarding":
        if (this.walkingProgress === 1) {
          this.input = this.passenger.to > this.from ? 1 : -1;
          // Sometimes release a little early so the lift has to creep level.
          const short = this.random() < 0.25 ? this.lift.perfectPx + 4 : 0;
          this.releaseAt = this.passenger.to - this.input * short / this.lift.floorPx;
          this.waiting[this.from] = this.next(this.from);
          this.enter("riding");
        }
        break;
      case "riding":
        if (this.lift.state === "MOVING" && (this.lift.predictedStop() - this.releaseAt) * this.input >= 0) {
          this.input = 0;
        }
        this.lift.step(tick, this.input);
        if (this.lift.state === "OPEN") this.enter("arrival");
        break;
      case "arrival":
        if (this.elapsed >= arrivalTime) this.enter("leaving");
        break;
      case "leaving":
        if (this.walkingProgress === 1) {
          this.from = this.lift.floorIndex;
          this.passenger = this.waiting[this.from];
          this.enter("request");
        }
        break;
    }
  }
}
