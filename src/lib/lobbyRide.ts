import { Lift, resolveLiftTuning, type LiftDir } from "./liftPhysics";
import { itemsById, wiki } from "./wikiData";

export const stops = ["F01", "F02", "F03", "F06"].map((id) => {
  const item = itemsById[id];
  if (item?.media?.kind !== "room") throw new Error("Missing lobby room " + id);
  return { ...item, src: item.media.src, label: id === "F02" ? "Ice Cream" : item.name };
});

export const guests = wiki.items.flatMap((item) =>
  item.slot === "rider" && item.media?.kind === "portrait"
    ? [{ name: item.name, src: item.media.src, color: wiki.traits.traits[item.traits[0]]?.color }]
    : [],
);

interface Passenger {
  guest: number;
  to: number;
}

type Phase = "request" | "boarding" | "riding" | "arrival" | "leaving";
export const tick = wiki.tuning.tick;

// One passenger per trip. Only the direction input is automated, including when to let go.
export class LobbyRide {
  readonly lift = new Lift(resolveLiftTuning(wiki.tuning), stops.length);
  readonly waiting: Passenger[] = [];
  from = 0;
  passenger: Passenger;
  phase: Phase = "request";
  elapsed = 0;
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
    const duration = wiki.tuning.riders.step * (this.phase === "leaving" ? 3 : 2);
    return Math.min(1, this.elapsed / duration);
  }

  private enter(phase: Phase) {
    this.phase = phase;
    this.elapsed = 0;
  }

  step() {
    this.elapsed += tick;
    switch (this.phase) {
      case "request":
        if (this.elapsed >= 1.65) this.enter("boarding");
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
        if (this.elapsed >= 1.25) this.enter("leaving");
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
