import { describe, expect, it } from "vitest";
import { Lift, describeStopGap, formatMissLabel, resolveLiftTuning } from "./liftPhysics";
import { wiki } from "./wikiData";

const DT = wiki.tuning.tick; // 1 / 120 s

describe("Lift physics (1:1 port of core/sim/lift.gd)", () => {
  it("computes exact coastStop formula matching lift.gd", () => {
    const lift = new Lift(wiki.tuning, 5, 0);
    lift.state = "MOVING";
    lift.pos = 1.2;
    lift.vel = 1.6;
    const expected = 1.2 + (1.6 * 1.6) / (2 * wiki.tuning.lift.coast);
    expect(lift.coastStop()).toBeCloseTo(expected, 6);
  });

  it("rewards a stop within ±3 px as PERFECT and opens doors fast (0.12 s)", () => {
    const lift = new Lift(wiki.tuning, 5, 0);
    lift.state = "MOVING";
    lift.floorIndex = -1;
    lift.door = 0;
    // Place car 2 px above Floor 2 (index 1), with tiny velocity so it stops within ±3 px
    lift.pos = 1 + 2.0 / 64;
    lift.vel = 0;

    const events = lift.step(DT, 0);
    const stopEvent = events.find((e) => e.type === "stop");
    expect(stopEvent).toBeDefined();
    expect(stopEvent?.type === "stop" && stopEvent.perfect).toBe(true);
    expect(lift.lastPerfect).toBe(true);
    expect(lift.state).toBe("OPENING");
    expect(lift.pos).toBe(1);

    // Door snap completes in ~0.12 s (~15 ticks at 120 Hz)
    let opened = false;
    for (let i = 0; i < 20; i++) {
      const ev = lift.step(DT, 0);
      if (ev.some((e) => e.type === "open")) {
        opened = true;
        break;
      }
    }
    expect(opened).toBe(true);
    expect(lift.state).toBe("OPEN");
  });

  it("marks a stop beyond ±3 px as miss, creeps to floor, and opens slowly (0.6 s)", () => {
    const lift = new Lift(wiki.tuning, 5, 0);
    lift.state = "MOVING";
    lift.floorIndex = -1;
    lift.door = 0;
    // 5.2 px above floor index 1
    lift.pos = 1 + 5.2 / 64;
    lift.vel = 0;

    const events = lift.step(DT, 0);
    const stopEvent = events.find((e) => e.type === "stop");
    expect(stopEvent).toBeDefined();
    expect(stopEvent?.type === "stop" && stopEvent.perfect).toBe(false);
    expect(lift.lastPerfect).toBe(false);
    expect(formatMissLabel(lift.lastMissPx)).toBe("5.2 px high");
    expect(lift.state).toBe("CREEPING");

    // Step until it creeps onto the floor and begins slow opening
    let openingFast: boolean | null = null;
    for (let i = 0; i < 240; i++) {
      const ev = lift.step(DT, 0);
      const op = ev.find((e) => e.type === "opening");
      if (op && op.type === "opening") {
        openingFast = op.fast;
        break;
      }
    }
    expect(openingFast).toBe(false);
    expect(lift.pos).toBe(1);
  });

  it("prevents double-perfect on a second nudge at the same floor", () => {
    const lift = new Lift(wiki.tuning, 5, 0);
    lift.state = "MOVING";
    lift.floorIndex = -1;
    lift.door = 0;
    // First stop misses Floor 2 (index 1) by 6 px
    lift.pos = 1 + 6 / 64;
    lift.vel = 0;
    const first = lift.step(DT, 0);
    expect(first.some((e) => e.type === "stop" && !e.perfect && !e.again)).toBe(true);

    // Nudge back to exact line on same floor: judged as "again", never perfect
    lift.state = "MOVING";
    lift.pos = 1.0;
    lift.vel = 0;
    const second = lift.step(DT, 0);
    const stop2 = second.find((e) => e.type === "stop");
    expect(stop2).toBeDefined();
    expect(stop2?.type === "stop" && stop2.again).toBe(true);
    expect(stop2?.type === "stop" && stop2.perfect).toBe(false);
  });

  it("clamps car position at shaft overrun buffers and emits bump", () => {
    const lift = new Lift(wiki.tuning, 3, 2);
    // Drive upward past top floor
    let bumped = false;
    for (let i = 0; i < 240; i++) {
      const ev = lift.step(DT, 1);
      if (ev.some((e) => e.type === "bump")) {
        bumped = true;
      }
    }
    expect(bumped).toBe(true);
    expect(lift.pos).toBeCloseTo(2 + wiki.tuning.lift.overrun, 5);
    expect(lift.vel).toBe(0);
  });

  it("respects heavy vs nimble handling presets and catch help", () => {
    const heavy = new Lift(resolveLiftTuning(wiki.tuning, "heavy", false), 5, 0);
    const nimble = new Lift(resolveLiftTuning(wiki.tuning, "nimble", false), 5, 0);
    heavy.state = "MOVING";
    nimble.state = "MOVING";
    heavy.vel = 1.6;
    nimble.vel = 1.6;
    // Heavy glides significantly farther than nimble
    expect(heavy.coastStop()).toBeGreaterThan(nimble.coastStop() + 0.15);

    // Catch help expands accepted perfect window from 3 px to 6 px
    const assisted = new Lift(resolveLiftTuning(wiki.tuning, "standard", true), 5, 0);
    assisted.state = "MOVING";
    assisted.floorIndex = -1;
    assisted.pos = 1 + 4.5 / 64;
    assisted.vel = 0;
    const ev = assisted.step(DT, 0);
    expect(ev.some((e) => e.type === "stop" && e.perfect)).toBe(true);
  });

  it("enforces the exact ±3.0 px boundary and formats plain-language stop gaps", () => {
    for (const px of [3.0, -3.0]) {
      const lift = new Lift(wiki.tuning, 5, 0);
      lift.state = "MOVING";
      lift.floorIndex = -1;
      lift.pos = 1 + px / 64;
      lift.vel = 0;
      const ev = lift.step(DT, 0).find((e) => e.type === "stop");
      expect(ev?.type === "stop" && ev.perfect).toBe(true);
    }
    for (const px of [3.01, -3.01]) {
      const lift = new Lift(wiki.tuning, 5, 0);
      lift.state = "MOVING";
      lift.floorIndex = -1;
      lift.pos = 1 + px / 64;
      lift.vel = 0;
      const ev = lift.step(DT, 0).find((e) => e.type === "stop");
      expect(ev?.type === "stop" && ev.perfect).toBe(false);
    }

    expect(describeStopGap(0.8, true, 3, false)).toContain("Perfect stop at Floor 3 (0.8 px off)");
    expect(describeStopGap(5.2, false, 3, false)).toContain("Stopped 5.2 px too high at Floor 3");
    expect(describeStopGap(-4.1, false, 2, false)).toContain("Stopped 4.1 px too low at Floor 2");
    expect(describeStopGap(0, false, 3, true)).toContain("Already stopped at Floor 3");
  });
});
