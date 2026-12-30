import { useMemo, useState } from "preact/hooks";
import { audio } from "../lib/audio";
import { evaluateCar } from "../lib/clashCalc";
import { publishInspect } from "../lib/inspectBus";
import { TRAIT_LABELS, formatMoney, inkOnHex, itemsById, wiki } from "../lib/wikiData";

const RIDERS = wiki.items.filter((i) => i.slot === "rider");

const PRESETS: Array<{ label: string; riders: string[]; luggage: string[]; floor: string }> = [
  { label: "VIP + Company", riders: ["F14", "F18"], luggage: [], floor: "" },
  { label: "Jogger + Collector", riders: ["F13", "F15"], luggage: [], floor: "" },
  { label: "3× Gossip Stack", riders: ["F16", "F16", "F16"], luggage: [], floor: "" },
  { label: "Robber -> Jail", riders: ["F17"], luggage: ["F20"], floor: "F06" },
  { label: "Cat Basket Calm", riders: ["F14", "F13", "F15"], luggage: ["F21"], floor: "" },
];

export default function ClashLab() {
  const [carRiders, setCarRiders] = useState<string[]>(["F14", "F13"]);
  const [catBasket, setCatBasket] = useState(false);
  const [egg, setEgg] = useState(false);
  const [fifthPlace, setFifthPlace] = useState(false);
  const [targetFloor, setTargetFloor] = useState<string>("");

  const capacity = fifthPlace ? 5 : 4;
  const activeLuggage = [
    ...(catBasket ? ["F21"] : []),
    ...(egg ? ["F20"] : []),
  ];

  const report = useMemo(
    () =>
      evaluateCar(
        {
          riders: carRiders.slice(0, capacity),
          luggage: activeLuggage,
          targetFloor: targetFloor || undefined,
        },
        wiki.traits,
        itemsById,
        wiki.tuning.pay.speed_span,
      ),
    [carRiders, capacity, catBasket, egg, targetFloor],
  );

  const playOutcomeSfx = (nextRiders: string[], nextLuggage: string[], nextFloor: string) => {
    const nextReport = evaluateCar(
      { riders: nextRiders, luggage: nextLuggage, targetFloor: nextFloor || undefined },
      wiki.traits,
      itemsById,
      wiki.tuning.pay.speed_span,
    );
    if (nextReport.spoiltCount > 0) {
      audio.play("spoilt");
    } else if (nextLuggage.includes("F21")) {
      audio.play("purr");
    } else if (nextReport.riders.filter((r) => r.trait === "chatty").length >= 2) {
      audio.play("chat");
    } else if (nextRiders.length > 0) {
      audio.play("tip");
    }
  };

  const addRider = (id: string) => {
    if (carRiders.length >= capacity) {
      audio.play("bump");
      return;
    }
    const next = [...carRiders, id];
    setCarRiders(next);
    playOutcomeSfx(next, activeLuggage, targetFloor);
  };

  const removeSlot = (slotIdx: number) => {
    audio.play("choose");
    setCarRiders((prev) => prev.filter((_, idx) => idx !== slotIdx));
  };

  const toggleCatBasket = () => {
    const next = !catBasket;
    setCatBasket(next);
    if (next) {
      audio.play("purr");
    } else {
      playOutcomeSfx(carRiders, egg ? ["F20"] : [], targetFloor);
    }
  };

  const toggleEgg = () => {
    const next = !egg;
    setEgg(next);
    audio.play(next ? "peep" : "choose");
  };

  const toggleFifth = () => {
    const next = !fifthPlace;
    setFifthPlace(next);
    if (!next && carRiders.length > 4) {
      setCarRiders((prev) => prev.slice(0, 4));
    }
    audio.play("choose");
  };

  const applyPreset = (p: (typeof PRESETS)[number]) => {
    setCarRiders(p.riders);
    setCatBasket(p.luggage.includes("F21"));
    setEgg(p.luggage.includes("F20"));
    setTargetFloor(p.floor);
    playOutcomeSfx(p.riders, p.luggage, p.floor);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
      {/* Quick Scenario Chips */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px" }}>
        <span class="px-label">TRY COMBO:</span>
        {PRESETS.map((p) => (
          <button key={p.label} type="button" class="px-btn px-btn--sm" onClick={() => applyPreset(p)}>
            {p.label}
          </button>
        ))}
        <button
          type="button"
          class="px-btn px-btn--sm"
          onClick={() => {
            audio.play("choose");
            setCarRiders([]);
          }}
        >
          EMPTY CAR
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: "16px", alignItems: "start" }}>
        {/* Left: Interactive Wooden Lift Car + Luggage Toggles + Live Readout */}
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div
            class="px-panel--deep"
            style={{
              padding: "14px",
              borderColor: report.spoiltCount > 0 ? "var(--bad)" : report.calmed ? "var(--good)" : "var(--brass)",
              display: "flex",
              flexDirection: "column",
              gap: "12px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "8px" }}>
              <span class="px-font" style={{ fontSize: "16px", color: "var(--paper)" }}>
                Lift Car ({report.riders.length}/{capacity})
              </span>
              <span
                class="code-font"
                style={{
                  fontSize: "20px",
                  fontWeight: 700,
                  color: report.totalPay < 0 ? "var(--bad)" : "var(--good)",
                }}
              >
                TOTAL: {formatMoney(report.totalPay)}
              </span>
            </div>

            {/* Wooden car cutaway stage */}
            <div
              style={{
                position: "relative",
                minHeight: "152px",
                background: "var(--shaft)",
                border: "2px solid var(--edge)",
                padding: "12px 10px 10px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "flex-end",
                gap: "10px",
                backgroundImage: "url('/assets/made/car/wood.png')",
                backgroundRepeat: "no-repeat",
                backgroundPosition: "center",
                backgroundSize: "192px 183px",
                imageRendering: "pixelated",
              }}
            >
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "8px", position: "relative", zIndex: 1 }}>
                {Array.from({ length: capacity }).map((_, slotIdx) => {
                  const outcome = report.riders[slotIdx];
                  if (!outcome) {
                    return (
                      <div
                        key={slotIdx}
                        style={{
                          width: "62px",
                          height: "96px",
                          border: "2px dashed var(--edge-light)",
                          background: "rgba(32, 30, 51, 0.72)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "var(--dim)",
                          fontFamily: "var(--font-sans)",
                          fontSize: "12px",
                          fontWeight: 700,
                        }}
                      >
                        SLOT {slotIdx + 1}
                      </div>
                    );
                  }
                  const item = itemsById[outcome.id];
                  const portraitSrc = item?.media?.kind === "portrait" ? item.media.src : "";
                  return (
                    <button
                      key={`${outcome.id}-${slotIdx}`}
                      type="button"
                      onClick={() => removeSlot(slotIdx)}
                      title="Click to remove from lift"
                      style={{
                        width: "68px",
                        padding: "3px",
                        background: outcome.spoilt ? "rgba(235, 80, 70, 0.92)" : "var(--ink)",
                        border: `2px solid ${outcome.spoilt ? "var(--bad)" : "var(--brass)"}`,
                        cursor: "pointer",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: "3px",
                      }}
                    >
                      {portraitSrc && (
                        <img
                          src={portraitSrc}
                          alt={outcome.name}
                          width={96}
                          height={128}
                          class="pixel-art"
                          style={{ width: "54px", height: "72px" }}
                        />
                      )}
                      <span
                        class="code-font"
                        style={{
                          fontSize: "14px",
                          fontWeight: 700,
                          lineHeight: 1.2,
                          color: outcome.spoilt ? "#ffffff" : "var(--good)",
                        }}
                      >
                        {formatMoney(outcome.finalPay)}
                      </span>
                      <span class="px-label" style={{ fontSize: "10.5px", color: outcome.spoilt ? "#ffffff" : "var(--dim)" }}>
                        {outcome.spoilt ? "SPOILT!" : "REMOVE"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Luggage & Part & Destination Toggles */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
              <button
                type="button"
                class={`px-btn px-btn--sm ${catBasket ? "px-btn--good" : ""}`}
                onClick={toggleCatBasket}
                aria-pressed={catBasket}
              >
                F21 CAT BASKET: {catBasket ? "ON" : "OFF"}
              </button>
              <button
                type="button"
                class={`px-btn px-btn--sm ${egg ? "px-btn--active" : ""}`}
                onClick={toggleEgg}
                aria-pressed={egg}
              >
                F20 EGG (+$12): {egg ? "ON" : "OFF"}
              </button>
              <button
                type="button"
                class={`px-btn px-btn--sm ${fifthPlace ? "px-btn--active" : ""}`}
                onClick={toggleFifth}
                aria-pressed={fifthPlace}
              >
                F24 5TH PLACE: {fifthPlace ? "ON" : "OFF"}
              </button>
              <select
                class="px-select"
                aria-label="Target floor synergy"
                value={targetFloor}
                onChange={(e) => setTargetFloor((e.target as HTMLSelectElement).value)}
                style={{ padding: "4px 8px", fontSize: "12px" }}
              >
                <option value="">Floor: Any</option>
                <option value="F06">Floor: F06 Jail (+$12 Robber)</option>
                <option value="F07">Floor: F07 Hospital (Mend spoilt)</option>
              </select>
            </div>

            {/* Per-Rider Breakdown */}
            <div style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px" }}>
              {report.riders.length === 0 ? (
                <div class="body-dim">Click any rider on the right to board the lift car.</div>
              ) : (
                report.riders.map((r) => (
                  <div
                    key={`${r.id}-${r.slotIndex}`}
                    style={{
                      padding: "7px 10px",
                      background: r.spoilt ? "rgba(235, 80, 70, 0.16)" : "var(--ink)",
                      border: `1px solid ${r.spoilt ? "var(--bad)" : "var(--edge-light)"}`,
                      display: "flex",
                      flexDirection: "column",
                      gap: "2px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "8px" }}>
                      <span style={{ fontWeight: 700, color: r.spoilt ? "var(--bad)" : "var(--paper)" }}>
                        {r.name} ({TRAIT_LABELS[r.trait] ?? r.trait}){r.spoilt ? " — SPOILT!" : ""}
                      </span>
                      <span
                        class="code-font"
                        style={{ fontSize: "16px", fontWeight: 700, color: r.spoilt ? "var(--bad)" : "var(--good)" }}
                      >
                        {r.spoilt ? `${formatMoney(r.basePay)} -> ${formatMoney(r.finalPay)}` : formatMoney(r.finalPay)}
                      </span>
                    </div>
                    {r.notes.map((n, i) => (
                      <div key={i} style={{ fontSize: "12px", color: r.spoilt ? "#ffcac6" : "var(--dim)" }}>
                        {n}
                      </div>
                    ))}
                  </div>
                ))
              )}

              {report.synergies.map((s, idx) => (
                <div
                  key={`syn-${idx}`}
                  style={{
                    padding: "6px 10px",
                    background: "rgba(123, 224, 138, 0.14)",
                    border: "1px solid var(--good)",
                    color: "var(--good)",
                    fontSize: "12px",
                  }}
                >
                  ★ {s}
                </div>
              ))}

              {report.warnings.map((w, idx) => (
                <div
                  key={`warn-${idx}`}
                  style={{
                    padding: "6px 10px",
                    background: "rgba(235, 80, 70, 0.14)",
                    border: "1px solid var(--bad)",
                    color: "#ffb4ae",
                    fontSize: "12px",
                  }}
                >
                  ! {w}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Clickable Guest Roster */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: "8px" }}>
          {RIDERS.map((rider) => {
            const trait = rider.traits[0] ?? "plain";
            const traitHex = `#${wiki.traits.traits[trait]?.color ?? "f4f1ff"}`;
            const ink = inkOnHex(traitHex);
            const portraitSrc = rider.media?.kind === "portrait" ? rider.media.src : "";
            const signIcon = rider.media?.kind === "portrait" ? rider.media.signIcon : null;
            return (
              <div
                key={rider.id}
                class="px-panel--deep"
                style={{ padding: "8px", display: "flex", flexDirection: "column", gap: "6px" }}
                onMouseEnter={() =>
                  publishInspect({
                    id: rider.id,
                    name: rider.name,
                    rule: rider.rule,
                    slot: "rider",
                    trait,
                    traitColor: traitHex,
                    signIcon,
                  })
                }
              >
                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  {portraitSrc && (
                    <img
                      src={portraitSrc}
                      alt={`${rider.name} portrait`}
                      width={96}
                      height={128}
                      loading="lazy"
                      class="pixel-art"
                      style={{ width: "48px", height: "64px", flexShrink: 0, border: "1px solid var(--edge)" }}
                    />
                  )}
                  <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: "4px" }}>
                    <a
                      href={`/item/${rider.id}`}
                      class="px-font"
                      style={{ fontSize: "15px", lineHeight: 1.25, color: "var(--paper)" }}
                    >
                      {rider.name}
                    </a>
                    <span class="trait-chip" style={{ background: traitHex, color: ink, alignSelf: "flex-start" }}>
                      {signIcon && (
                        <span
                          class="trait-chip__icon"
                          style={{
                            backgroundColor: ink,
                            maskImage: `url('${signIcon}')`,
                            WebkitMaskImage: `url('${signIcon}')`,
                          }}
                        />
                      )}
                      <span>{TRAIT_LABELS[trait] ?? trait}</span>
                    </span>
                  </div>
                </div>
                <p class="body-dim" style={{ margin: 0, fontSize: "12.5px", lineHeight: 1.45 }}>
                  {rider.rule}
                </p>
                <button
                  type="button"
                  class="px-btn px-btn--sm"
                  style={{ marginTop: "auto", width: "100%" }}
                  disabled={carRiders.length >= capacity}
                  onClick={() => addRider(rider.id)}
                >
                  + BOARD LIFT
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
