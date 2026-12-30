/**
 * 1:1 TypeScript port of core/sim/traits.gd + Shift.company_changed() luggage/item rules.
 * Pure module consuming wiki.json traits and items with zero DOM dependencies.
 */
import type { TraitsTable, WikiItem } from "./types";

export interface ClashInput {
  /** Rider item IDs (e.g. "F12", "F14", "F17") or "plain" for an ordinary guest. */
  riders: string[];
  /** Active luggage item IDs aboard the car (e.g. "F20", "F21"). */
  luggage?: string[];
  /** Optional target floor ID (e.g. "F06" Jail, "F07" Hospital). */
  targetFloor?: string;
  /** Seconds waited since call (defaults to 0 for best-case fare preview). */
  waited?: number;
  /** Whether F20 Egg has been carried for 7s and hatched (defaults to true in lab preview). */
  eggHatched?: boolean;
}

export interface RiderOutcome {
  slotIndex: number;
  id: string;
  name: string;
  trait: string;
  traits: string[];
  basePay: number;
  friendBonus: number;
  friends: number;
  spoilt: boolean;
  spoiltBy: string[];
  spoiltReasons: string[];
  finalPay: number;
  notes: string[];
}

export interface ClashReport {
  calmed: boolean;
  riders: RiderOutcome[];
  totalPay: number;
  spoiltCount: number;
  warnings: string[];
  synergies: string[];
}

const ANYBODY = "anybody";

/** True when rider B's trait list is spoilt by rider A's trait list. Matches Traits.spoils(). */
export function traitsSpoils(
  aTraits: string[],
  bTraits: string[],
  table: TraitsTable,
): boolean {
  const anybodySpoils = table.spoils[ANYBODY] ?? [];
  for (const theirs of bTraits) {
    if (anybodySpoils.includes(theirs)) {
      return true;
    }
    for (const mine of aTraits) {
      if ((table.spoils[mine] ?? []).includes(theirs)) {
        return true;
      }
    }
  }
  return false;
}

/** Count co-riders who satisfy trait.friend for a rider. Matches Traits.friends(). */
export function countFriends(
  riderIndex: number,
  allTraits: string[][],
  table: TraitsTable,
): number {
  const mine = allTraits[riderIndex];
  let count = 0;
  for (let i = 0; i < allTraits.length; i++) {
    if (i === riderIndex) continue;
    const other = allTraits[i];
    for (const t of mine) {
      const friendTrait = table.traits[t]?.friend;
      if (friendTrait && other.includes(friendTrait)) {
        count += 1;
      }
    }
  }
  return count;
}

/** Compute fare for a single rider matching Traits.pay(). */
export function computeTraitPay(
  traits: string[],
  spoilt: boolean,
  friends: number,
  waited: number,
  speedSpan: number,
  table: TraitsTable,
): number {
  let best = -Infinity;
  for (const tName of traits) {
    const t = table.traits[tName];
    if (!t) continue;
    let value: number;
    if (spoilt) {
      value = t.spoilt;
    } else if (t.within !== undefined && waited >= t.within) {
      value = t.late ?? 0;
    } else {
      const melted = Math.max(0, Math.round((t.speed_bonus ?? 0) * (1 - waited / speedSpan)));
      value = t.pay + melted + (t.per_friend ?? 0) * friends;
    }
    if (value > best) {
      best = value;
    }
  }
  return best === -Infinity ? 0 : Math.trunc(best);
}

/** Evaluate a full car composition of riders and luggage. */
export function evaluateCar(
  input: ClashInput,
  table: TraitsTable,
  itemsById: Record<string, WikiItem>,
  speedSpan = 40.0,
): ClashReport {
  const luggage = input.luggage ?? [];
  const waited = input.waited ?? 0;
  const eggHatched = input.eggHatched ?? true;

  const calmingItems = luggage
    .map((id) => itemsById[id])
    .filter((item): item is WikiItem => Boolean(item && item.calms));
  const calmed = calmingItems.length > 0;

  const resolvedRiders = input.riders.map((id, idx) => {
    const card = itemsById[id];
    const traits = card?.traits?.length ? card.traits : [id in table.traits ? id : "plain"];
    const name = card?.name ?? (id === "plain" ? "Ordinary Guest" : id);
    return { slotIndex: idx, id, name, traits, card };
  });

  const allTraits = resolvedRiders.map((r) => r.traits);
  const warnings: string[] = [];
  const synergies: string[] = [];

  if (calmed) {
    synergies.push("Miso calms the car — no rides spoilt!");
  }

  let hasRobber = false;
  let hasGossip = false;

  const outcomes: RiderOutcome[] = resolvedRiders.map((rider, idx) => {
    const primaryTrait = rider.traits[0] ?? "plain";
    const spoiltBy: string[] = [];
    const spoiltReasons: string[] = [];

    if (!calmed) {
      for (let j = 0; j < resolvedRiders.length; j++) {
        if (j === idx) continue;
        const other = resolvedRiders[j];
        if (traitsSpoils(other.traits, rider.traits, table)) {
          spoiltBy.push(other.name);
          const otherTrait = other.traits[0] ?? "plain";
          if ((table.spoils[ANYBODY] ?? []).includes(primaryTrait)) {
            spoiltReasons.push(`${rider.name} (VIP) requires an empty lift`);
          } else {
            spoiltReasons.push(
              `${other.name} (${capitalize(otherTrait)}) spoils ${rider.name} (${capitalize(primaryTrait)})`,
            );
          }
        }
      }
    }

    const spoilt = spoiltBy.length > 0;
    const friends = countFriends(idx, allTraits, table);
    const friendPer = table.traits[primaryTrait]?.per_friend ?? 0;
    const friendBonus = spoilt ? 0 : friends * friendPer;
    const basePay = computeTraitPay(rider.traits, false, 0, waited, speedSpan, table);
    const finalPay = computeTraitPay(rider.traits, spoilt, friends, waited, speedSpan, table);

    const notes: string[] = [];
    if (spoilt) {
      const uniqueReasons = [...new Set(spoiltReasons)];
      notes.push(`${uniqueReasons[0]}: ${formatSignedDollar(basePay)} -> ${formatSignedDollar(finalPay)}`);
    } else if (friendBonus > 0) {
      notes.push(`Chatty friends: +$${friendBonus} (+$${friendPer} × ${friends})`);
    }

    if (rider.id === "F14" && !spoilt) {
      notes.push("+$3 extra for a perfect arrival");
    }
    if (rider.id === "F16") {
      hasGossip = true;
      if (resolvedRiders.length > 1) {
        notes.push("Neighbours earn +$1 every 2 s aboard");
      }
    }
    if (rider.id === "F17" || primaryTrait === "robber") {
      hasRobber = true;
      if (input.targetFloor === "F06") {
        notes.push("Deliver to Jail (F06): locked up for +$12 reward");
      } else {
        notes.push("Steals $3 every 2 s aboard (pays $8 on arrival; deliver to F06 Jail for +$12)");
      }
    }
    if (rider.id === "F18") {
      const perf = rider.card?.numbers?.perfect ?? 5;
      const bad = rider.card?.numbers?.bad ?? 2;
      notes.push(`Marks each floor once: +$${perf} perfect stop, -$${bad} miss`);
    }
    if (rider.id === "F19") {
      const extra = rider.card?.numbers?.extra ?? 9;
      notes.push(`Changes destination once (+$${extra} more on arrival)`);
    }

    return {
      slotIndex: idx,
      id: rider.id,
      name: rider.name,
      trait: primaryTrait,
      traits: rider.traits,
      basePay,
      friendBonus,
      friends,
      spoilt,
      spoiltBy,
      spoiltReasons: [...new Set(spoiltReasons)],
      finalPay,
      notes,
    };
  });

  if (hasRobber) {
    if (input.targetFloor === "F06") {
      synergies.push("F06 Jail active: stop at Jail to lock up Robber for +$12 reward!");
    } else {
      warnings.push("Robber steals $3 every 2 s aboard — lock them up at F06 Jail for +$12, or drive off (leaving them behind is free).");
    }
  }

  if (hasGossip && resolvedRiders.length > 1) {
    synergies.push("Gossip (F16) boosts every neighbour by +$1 every 2 s.");
  }

  const chattyCount = outcomes.filter((o) => o.traits.includes("chatty")).length;
  if (chattyCount >= 2) {
    synergies.push(`${chattyCount} Chatty riders together: each earns +$${(chattyCount - 1) * 5} friend bonus.`);
  }

  let luggageBonus = 0;
  if (luggage.includes("F20")) {
    if (resolvedRiders.length > 0 && eggHatched) {
      luggageBonus = 12;
      synergies.push("Egg (F20) hatches after 7 s: +$12 bonus on owner delivery.");
    } else {
      synergies.push("Egg (F20): carry for 7 s to hatch (+$12 bonus).");
    }
  }

  const spoiltCount = outcomes.filter((o) => o.spoilt).length;
  if (spoiltCount > 0 && input.targetFloor === "F07") {
    synergies.push("Hospital (F07) mends spoilt rides for $5 each so they pay in full again.");
  } else if (spoiltCount > 0) {
    warnings.push(`${spoiltCount} ride${spoiltCount > 1 ? "s" : ""} spoilt! Add F21 Cat Basket or stop at F07 Hospital to recover full fare.`);
  }

  const totalPay = outcomes.reduce((sum, r) => sum + r.finalPay, 0) + luggageBonus;

  return {
    calmed,
    riders: outcomes,
    totalPay,
    spoiltCount,
    warnings,
    synergies,
  };
}

function capitalize(word: string): string {
  return word ? word[0].toUpperCase() + word.slice(1) : "";
}

function formatSignedDollar(n: number): string {
  return n < 0 ? `-$${Math.abs(n)}` : `$${n}`;
}

export interface ClashDeltaReport {
  report: ClashReport;
  savedByCat: boolean[];
  uncalmedPays: number[];
}

/** Compare the active car against the same riders without F21 Cat Basket. */
export function evaluateCarWithDelta(
  input: ClashInput,
  table: TraitsTable,
  itemsById: Record<string, WikiItem>,
  speedSpan = 40.0,
): ClashDeltaReport {
  const report = evaluateCar(input, table, itemsById, speedSpan);
  const luggage = input.luggage ?? [];
  const hasCat = luggage.includes("F21");
  if (!hasCat) {
    return {
      report,
      savedByCat: report.riders.map(() => false),
      uncalmedPays: report.riders.map((r) => r.finalPay),
    };
  }
  const withoutCat = evaluateCar(
    { ...input, luggage: luggage.filter((id) => id !== "F21") },
    table,
    itemsById,
    speedSpan,
  );
  const savedByCat = report.riders.map((r, idx) => {
    const prev = withoutCat.riders[idx];
    return Boolean(prev && prev.spoilt && !r.spoilt);
  });
  const uncalmedPays = withoutCat.riders.map((r) => r.finalPay);
  return { report, savedByCat, uncalmedPays };
}
