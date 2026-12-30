/**
 * 1:1 TypeScript port of core/sim/lift.gd.
 * Pure simulation with zero DOM dependencies so it stays testable and deterministic.
 * Positions are measured in floors: 0.0 is level with the lowest floor (Floor 1).
 */
import type { TuningData } from "./types";

export type LiftState = "MOVING" | "CREEPING" | "OPENING" | "OPEN" | "CLOSING";
export type LiftPreset = "heavy" | "standard" | "nimble";
export type LiftDir = -1 | 0 | 1;

export type LiftEvent =
  | {
      type: "stop";
      floor: number;
      at: number;
      perfect: boolean;
      missPx: number;
      again: boolean;
    }
  | { type: "open"; floor: number }
  | { type: "opening"; floor: number; fast: boolean }
  | { type: "close"; floor: number }
  | { type: "depart"; floor: number }
  | { type: "bump"; speed: number };

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/** Match Godot roundf/roundi (half away from zero). */
function roundHalfAway(v: number): number {
  return Math.sign(v) * Math.floor(Math.abs(v) + 0.5);
}

function moveToward(from: number, to: number, delta: number): number {
  if (Math.abs(to - from) <= delta) return to;
  return from + Math.sign(to - from) * delta;
}

/** Build a concrete tuning object with handling preset and optional stop catch assist. */
export function resolveLiftTuning(
  base: TuningData,
  preset: LiftPreset = "standard",
  catchHelp = false,
): TuningData {
  const override = base.presets[preset]?.lift ?? {};
  return {
    ...base,
    lift: {
      ...base.lift,
      ...override,
    },
    stop: {
      ...base.stop,
      catch_px: catchHelp ? base.stop.catch_switch_px : base.stop.catch_px,
    },
  };
}

/** Format miss readout identically to ShiftView._show(): never round a miss down below actual miss. */
export function formatMissLabel(missPx: number): string {
  const px = (Math.ceil(Math.abs(missPx) * 10 - 1e-9) / 10).toFixed(1);
  return missPx > 0 ? `${px} px high` : `${px} px low`;
}

/** Plain-language stop feedback for the Training Shaft panel. */
export function describeStopGap(
  missPx: number,
  perfect: boolean,
  floorNum: number,
  again: boolean,
): string {
  if (again) {
    return `Already stopped at Floor ${floorNum} — drive to another floor for a fresh stop.`;
  }
  const absPx = (Math.ceil(Math.abs(missPx) * 10 - 1e-9) / 10).toFixed(1);
  if (perfect) {
    return `Perfect stop at Floor ${floorNum} (${absPx} px off) — fast doors, +$2.`;
  }
  const direction = missPx > 0 ? "too high" : "too low";
  return `Stopped ${absPx} px ${direction} at Floor ${floorNum} — lift creeps level (slow doors).`;
}

export class Lift {
  floors: number;
  pos: number;
  vel = 0;
  door = 1; // 0 shut, 1 open
  state: LiftState = "OPEN";
  floorIndex: number; // -1 while the car is not at a floor
  lastPerfect = false;
  lastMissPx = 0;

  // Handling parameters (loaded from tuning)
  speed = 1.6;
  accel = 3.4;
  coast = 2.6;
  brake = 5.2;
  overrun = 0.2;
  creep = 0.55;
  creepAccel = 8.0;
  perfectPx = 3.0;
  catchPx = 0.0;
  openTime = 0.6;
  snapTime = 0.12;
  closeTime = 0.14;
  floorPx = 64;

  private _opensFast = true;
  private _atEnd = false;
  private _judged: number;

  constructor(tuning: TuningData, floorCount: number, startFloor = 0) {
    this.floors = floorCount;
    this.pos = startFloor;
    this.floorIndex = startFloor;
    this._judged = startFloor;
    this.tune(tuning);
  }

  tune(tuning: TuningData): void {
    this.speed = tuning.lift.speed;
    this.accel = tuning.lift.accel;
    this.coast = tuning.lift.coast;
    this.brake = tuning.lift.brake;
    this.overrun = tuning.lift.overrun;
    this.creep = tuning.lift.creep;
    this.creepAccel = tuning.lift.creep_accel;
    this.perfectPx = tuning.stop.perfect_px;
    this.catchPx = tuning.stop.catch_px;
    this.openTime = tuning.doors.open;
    this.snapTime = tuning.doors.snap;
    this.closeTime = tuning.doors.close;
    this.floorPx = tuning.floor_px;
  }

  nearestFloor(): number {
    return clamp(roundHalfAway(this.pos), 0, this.floors - 1);
  }

  /** Where the car comes to rest if the control is released now, with catch assist. */
  predictedStop(): number {
    if (this.state !== "MOVING") {
      return this.nearestFloor();
    }
    if (this._caught()) {
      return roundHalfAway(this.coastStop());
    }
    return clamp(this.coastStop(), -this.overrun, this.floors - 1 + this.overrun);
  }

  /** Coast stopping point without catch assist and without shaft end clamping. */
  coastStop(): number {
    return this.pos + (Math.sign(this.vel) * this.vel * this.vel) / (2 * this.coast);
  }

  private _caught(): boolean {
    const place = this.coastStop();
    const line = clamp(roundHalfAway(place), 0, this.floors - 1);
    return (
      this.catchPx > 0 &&
      line !== this._judged &&
      Math.abs(place - line) * this.floorPx <= this.perfectPx + this.catchPx
    );
  }

  step(dt: number, dir: LiftDir): LiftEvent[] {
    const events: LiftEvent[] = [];
    switch (this.state) {
      case "MOVING":
        this._drive(dt, dir, events);
        break;
      case "CREEPING":
        if (dir !== 0) {
          this.state = "MOVING";
          this._drive(dt, dir, events);
        } else {
          this._creep(dt, events);
        }
        break;
      case "OPENING":
        if (dir !== 0) {
          this._shut(events);
        } else {
          this.door = Math.min(1, this.door + dt / (this._opensFast ? this.snapTime : this.openTime));
          if (this.door >= 1) {
            this.state = "OPEN";
            events.push({ type: "open", floor: this.floorIndex });
          }
        }
        break;
      case "OPEN":
        if (dir !== 0) {
          this._shut(events);
        }
        break;
      case "CLOSING":
        if (dir === 0) {
          this._openUp(events);
        } else {
          this.door = Math.max(0, this.door - dt / this.closeTime);
          if (this.door <= 0) {
            events.push({ type: "depart", floor: this.floorIndex });
            this.floorIndex = -1;
            this.state = "MOVING";
          }
        }
        break;
    }
    return events;
  }

  private _shut(events: LiftEvent[]): void {
    if (this.state === "OPEN") {
      this._opensFast = true;
    }
    this.state = "CLOSING";
    events.push({ type: "close", floor: this.floorIndex });
  }

  private _arrive(fast: boolean, events: LiftEvent[]): void {
    this.floorIndex = this.nearestFloor();
    this.pos = this.floorIndex;
    this.vel = 0;
    this._opensFast = fast;
    this._openUp(events);
  }

  private _openUp(events: LiftEvent[]): void {
    this.state = "OPENING";
    events.push({ type: "opening", floor: this.floorIndex, fast: this._opensFast });
  }

  private _creep(dt: number, events: LiftEvent[]): void {
    const left = this.nearestFloor() - this.pos;
    const before = this.vel;
    const room = Math.max(0, Math.abs(left) - Math.abs(this.vel) * dt);
    this.vel = moveToward(
      this.vel,
      Math.sign(left) * Math.min(this.creep, Math.sqrt(2 * this.creepAccel * room)),
      this.creepAccel * dt,
    );
    const move = (before + this.vel) * 0.5 * dt;
    if (Math.abs(left) < 0.001 || move * Math.sign(left) >= Math.abs(left)) {
      this._arrive(false, events);
    } else {
      this.pos += move;
    }
  }

  private _drive(dt: number, dir: LiftDir, events: LiftEvent[]): void {
    const before = this.vel;
    if (dir !== 0) {
      if (this.vel * dir < 0) {
        this.vel = moveToward(this.vel, 0, this.brake * dt);
      } else {
        this.vel = moveToward(this.vel, dir * this.speed, this.accel * dt);
      }
      this.pos += (before + this.vel) * 0.5 * dt;
    } else {
      const drag = this._drag();
      if (Math.abs(this.vel) <= drag * dt) {
        this.pos += (Math.sign(this.vel) * this.vel * this.vel) / (2 * drag);
        this.vel = 0;
      } else {
        this.vel = moveToward(this.vel, 0, drag * dt);
        this.pos += (before + this.vel) * 0.5 * dt;
      }
    }
    this._ends(events);
    if (this.nearestFloor() !== this._judged) {
      this._judged = -1;
    }
    if (dir === 0 && this.vel === 0) {
      this._rest(events);
    }
  }

  private _drag(): number {
    if (this.vel === 0 || !this._caught()) {
      return this.coast;
    }
    const left = (roundHalfAway(this.coastStop()) - this.pos) * Math.sign(this.vel);
    if (left <= 0.0001) {
      return this.coast;
    }
    return clamp((this.vel * this.vel) / (2 * left), this.coast * 0.5, this.coast * 2.0);
  }

  private _ends(events: LiftEvent[]): void {
    const held = clamp(this.pos, -this.overrun, this.floors - 1 + this.overrun);
    if (held === this.pos) {
      this._atEnd = false;
      return;
    }
    if (!this._atEnd) {
      events.push({ type: "bump", speed: Math.abs(this.vel) });
    }
    this._atEnd = true;
    this.pos = held;
    this.vel = 0;
  }

  private _rest(events: LiftEvent[]): void {
    const line = this.nearestFloor();
    const again = line === this._judged;
    this._judged = line;
    this.lastMissPx = (this.pos - line) * this.floorPx;
    this.lastPerfect = Math.abs(this.lastMissPx) <= this.perfectPx + this.catchPx && !again;
    events.push({
      type: "stop",
      floor: line,
      at: this.pos,
      perfect: this.lastPerfect,
      missPx: this.lastMissPx,
      again,
    });
    if (this.lastPerfect) {
      this._arrive(true, events);
    } else {
      this.state = "CREEPING";
    }
  }
}
