/** Shared TypeScript interfaces for exported Floor by Request wiki data. */

export type ItemSlot =
  | "floor"
  | "rider"
  | "luggage"
  | "part"
  | "event"
  | "rule"
  | "look"
  | "sound"
  | "fix";

export type TraitId =
  | "plain"
  | "rush"
  | "sweaty"
  | "vip"
  | "fragile"
  | "chatty"
  | "robber";

export interface TraitDef {
  color: string;
  pay: number;
  spoilt: number;
  speed_bonus?: number;
  within?: number;
  late?: number;
  per_friend?: number;
  friend?: string;
}

export interface TraitsTable {
  traits: Record<string, TraitDef>;
  spoils: Record<string, string[]>;
}

export interface LiftTuning {
  speed: number;
  accel: number;
  coast: number;
  brake: number;
  overrun: number;
  creep: number;
  creep_accel: number;
}

export interface TuningPreset {
  lift?: Partial<LiftTuning>;
}

export interface TuningData {
  tick: number;
  floor_px: number;
  lift: LiftTuning;
  stop: {
    perfect_px: number;
    catch_px: number;
    catch_switch_px: number;
  };
  doors: {
    open: number;
    snap: number;
    close: number;
  };
  riders: {
    capacity: number;
    step: number;
    patience: number;
    patience_rate: number;
    give_up_cost: number;
    every: number;
    lobby_share: number;
    queue_max: number;
    mix: Record<string, number>;
  };
  pay: {
    factor: number;
    speed_span: number;
    sweep_max: number;
    perfect: number;
  };
  shift: {
    length: number;
  };
  run: {
    shifts: number;
    start: string[];
    kinds: number;
    targets: number[];
    bought_event_pay: number;
  };
  presets: Record<"heavy" | "standard" | "nimble", TuningPreset>;
}

export type ItemMedia =
  | {
      kind: "room";
      src: string;
      width: number;
      height: number;
    }
  | {
      kind: "portrait";
      src: string;
      width: number;
      height: number;
      signIcon: string | null;
    }
  | {
      kind: "strip";
      src: string;
      frame: [number, number];
      ms: number;
      first: number;
      count: number;
      sheetWidth: number;
      sheetHeight: number;
    }
  | {
      kind: "look";
      roomSrc: string | null;
      carSrc: string | null;
    }
  | {
      kind: "sound";
      audioSrc: string | null;
    };

export interface WikiItem {
  id: string;
  slot: ItemSlot;
  name: string;
  version: string;
  summary: string;
  rule: string;
  want: string;
  leftOut: string | null;
  gossip: string[];
  links: string[];
  price: number | null;
  traits: string[];
  easier: boolean | null;
  share: number | null;
  patience: number | null;
  giveUpCost: number | null;
  calms: boolean;
  change: Record<string, number>;
  numbers: Record<string, number>;
  tune: string | null;
  sign: string | null;
  credit: string;
  isFounding: boolean;
  chimeIndex: number | null;
  media: ItemMedia | null;
}

export interface WikiData {
  meta: {
    latestVersion: string;
    exportedAt: string;
    totalItems: number;
    slotCounts: Record<string, number>;
    gameUrl: string;
    discordUrl: string;
  };
  traits: TraitsTable;
  tuning: TuningData;
  limits: {
    times: Record<string, [number, number]>;
    plus: Record<string, [number, number]>;
    card_only: string[];
    seconds: number;
    tip: number;
    tips_per_shift: number;
    promise: number;
    patience: number;
    send: number;
    send_away: number;
    show: number;
    say: number;
    calls_per_hook: number;
    strikes: number;
  };
  items: WikiItem[];
}

export interface ReleaseEntry {
  version: string;
  prepared: string | null;
  published: string | null;
  itemCount: number;
  addedItems: string[];
  allItems: string[];
}

export interface PublicTexts {
  play: string;
  suggestions: {
    guidelines: string[];
    open_tags: string[];
    status_tags: string[];
  };
  declines: Record<string, string>;
  privacy: string[];
  creditsLines: string[];
}
