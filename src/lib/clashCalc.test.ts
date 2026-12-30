import { describe, expect, it } from "vitest";
import { evaluateCar, evaluateCarWithDelta } from "./clashCalc";
import { itemsById, wiki } from "./wikiData";

describe("Clash calculator (1:1 port of core/sim/traits.gd)", () => {
  it("pays Film Star (VIP) $22 alone and -$4 with any co-rider", () => {
    const solo = evaluateCar({ riders: ["F14"] }, wiki.traits, itemsById);
    expect(solo.riders[0].spoilt).toBe(false);
    expect(solo.riders[0].finalPay).toBe(22);
    expect(solo.totalPay).toBe(22);

    const crowded = evaluateCar({ riders: ["F14", "F18"] }, wiki.traits, itemsById);
    expect(crowded.riders[0].spoilt).toBe(true);
    expect(crowded.riders[0].finalPay).toBe(-4);
    expect(crowded.riders[0].notes[0]).toContain("$22 -> -$4");
  });

  it("has Jogger (Sweaty) spoil Plain, Rush, and Fragile riders", () => {
    const report = evaluateCar(
      { riders: ["F13", "F12", "F15", "F18"] },
      wiki.traits,
      itemsById,
    );
    const [jogger, courier, collector, inspector] = report.riders;
    expect(jogger.spoilt).toBe(false);
    expect(jogger.finalPay).toBe(4);
    expect(courier.spoilt).toBe(true);
    expect(courier.finalPay).toBe(0);
    expect(collector.spoilt).toBe(true);
    expect(collector.finalPay).toBe(-4);
    expect(inspector.spoilt).toBe(true);
    expect(inspector.finalPay).toBe(0);
  });

  it("stacks Chatty friend bonuses (+$5 per other Chatty rider)", () => {
    const two = evaluateCar({ riders: ["F16", "F16"] }, wiki.traits, itemsById);
    expect(two.riders[0].friends).toBe(1);
    expect(two.riders[0].friendBonus).toBe(5);
    expect(two.riders[0].finalPay).toBe(8);
    expect(two.totalPay).toBe(16);

    const three = evaluateCar({ riders: ["F16", "F16", "F16"] }, wiki.traits, itemsById);
    expect(three.riders[0].friends).toBe(2);
    expect(three.riders[0].finalPay).toBe(13);
    expect(three.totalPay).toBe(39);
  });

  it("restores full pay when F21 Cat Basket calms the car", () => {
    const calmed = evaluateCar(
      { riders: ["F14", "F13", "F15"], luggage: ["F21"] },
      wiki.traits,
      itemsById,
    );
    expect(calmed.calmed).toBe(true);
    expect(calmed.spoiltCount).toBe(0);
    expect(calmed.riders[0].finalPay).toBe(22);
    expect(calmed.riders[1].finalPay).toBe(4);
    expect(calmed.riders[2].finalPay).toBe(13);
    expect(calmed.synergies.some((s) => s.includes("Miso calms"))).toBe(true);
  });

  it("warns about Robber and highlights Jail +$12 synergy and Egg +$12 bonus", () => {
    const warn = evaluateCar({ riders: ["F17"] }, wiki.traits, itemsById);
    expect(warn.warnings.some((w) => w.includes("Steals $3") || w.includes("steals $3"))).toBe(true);

    const jailed = evaluateCar(
      { riders: ["F17"], luggage: ["F20"], targetFloor: "F06" },
      wiki.traits,
      itemsById,
    );
    expect(jailed.synergies.some((s) => s.includes("F06 Jail"))).toBe(true);
    expect(jailed.synergies.some((s) => s.includes("Egg (F20)"))).toBe(true);
    expect(jailed.totalPay).toBe(3 + 12);
  });

  it("reports which riders F21 Cat Basket rescues from being spoilt", () => {
    const withoutCat = evaluateCarWithDelta(
      { riders: ["F14", "F18"], luggage: [] },
      wiki.traits,
      itemsById,
    );
    expect(withoutCat.report.riders[0].spoilt).toBe(true);
    expect(withoutCat.savedByCat).toEqual([false, false]);

    const withCat = evaluateCarWithDelta(
      { riders: ["F14", "F18"], luggage: ["F21"] },
      wiki.traits,
      itemsById,
    );
    expect(withCat.report.riders[0].spoilt).toBe(false);
    expect(withCat.savedByCat).toEqual([true, false]);
    expect(withCat.uncalmedPays[0]).toBe(-4);
    expect(withCat.report.riders[0].finalPay).toBe(22);
  });
});
