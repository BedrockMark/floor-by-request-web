import { useMemo, useState } from "preact/hooks";
import { audio } from "../lib/audio";
import { evaluateCar, evaluateCarWithDelta } from "../lib/clashCalc";
import { TRAIT_LABELS, formatMoney, inkOnHex, itemsById, wiki } from "../lib/wikiData";

const RIDERS = wiki.items.filter((i) => i.slot === "rider");

const PRESETS: Array<{ label: string; riders: string[]; luggage: string[]; floor: string }> = [
  { label: "VIP + Company", riders: ["F14", "F18"], luggage: [], floor: "" },
  { label: "Jogger + Collector", riders: ["F13", "F15"], luggage: [], floor: "" },
  { label: "3× Gossip", riders: ["F16", "F16", "F16"], luggage: [], floor: "" },
  { label: "Robber → Jail", riders: ["F17"], luggage: ["F20"], floor: "F06" },
];

export default function ClashLab() {
  // Open on an occupied car with an immediate VIP clash to demonstrate.
  const [carRiders, setCarRiders] = useState<string[]>(["F14", "F18"]);
  const [catBasket, setCatBasket] = useState(false);
  const [egg, setEgg] = useState(false);
  const [fifthPlace, setFifthPlace] = useState(false);
  const [targetFloor, setTargetFloor] = useState<string>("");
  const [bumpedFull, setBumpedFull] = useState(false);

  const capacity = fifthPlace ? 5 : 4;
  const activeLuggage = [
    ...(catBasket ? ["F21"] : []),
    ...(egg ? ["F20"] : []),
  ];

  const { report, savedByCat, uncalmedPays } = useMemo(
    () =>
      evaluateCarWithDelta(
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

  const isFull = carRiders.length >= capacity;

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
      setBumpedFull(true);
      audio.play("bump");
      return;
    }
    setBumpedFull(false);
    const next = [...carRiders, id];
    setCarRiders(next);
    playOutcomeSfx(next, activeLuggage, targetFloor);
  };

  const removeSlot = (slotIdx: number) => {
    setBumpedFull(false);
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
    setBumpedFull(false);
    if (!next && carRiders.length > 4) {
      setCarRiders((prev) => prev.slice(0, 4));
    }
    audio.play("choose");
  };

  const applyPreset = (p: (typeof PRESETS)[number]) => {
    setBumpedFull(false);
    setCarRiders(p.riders);
    setCatBasket(p.luggage.includes("F21"));
    setEgg(p.luggage.includes("F20"));
    setTargetFloor(p.floor);
    playOutcomeSfx(p.riders, p.luggage, p.floor);
  };

  return (
    <div class="needs-js">
      <div class="clash-presets" role="group" aria-label="Preset mixes">
        <span>Try</span>
        {PRESETS.map((p) => (
          <button key={p.label} type="button" onClick={() => applyPreset(p)}>
            {p.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setBumpedFull(false);
            audio.play("choose");
            setCarRiders([]);
          }}
        >
          Clear car
        </button>
      </div>

      <div class="clash-stage">
        <div class="clash-car-col">
          <div class="clash-car-head">
            <h2>Inside the car</h2>
            <span>{report.riders.length}/{capacity}</span>
          </div>

          <div class="clash-car-bay" role="group" aria-label="Seats inside the lift car">
            {Array.from({ length: capacity }).map((_, slotIdx) => {
              const outcome = report.riders[slotIdx];
              if (!outcome) {
                return (
                  <div key={slotIdx} class="car-seat empty" aria-hidden="true">
                    Open seat
                  </div>
                );
              }
              const item = itemsById[outcome.id];
              const portraitSrc = item?.media?.kind === "portrait" ? item.media.src : "";
              const rescued = savedByCat[slotIdx];
              return (
                <button
                  key={`${outcome.id}-${slotIdx}`}
                  type="button"
                  class="car-seat occupied"
                  data-spoilt={outcome.spoilt}
                  data-rescued={rescued}
                  aria-label={`Remove ${outcome.name} from seat ${slotIdx + 1}`}
                  onClick={() => removeSlot(slotIdx)}
                >
                  {portraitSrc && (
                    <img src={portraitSrc} alt="" width={96} height={128} />
                  )}
                  <span class="car-seat-fare">{formatMoney(outcome.finalPay)}</span>
                  <span class="car-seat-name">{outcome.name}</span>
                </button>
              );
            })}
          </div>

          {isFull && (
            <p class="clash-full-banner" role="status" aria-live="polite" data-bump={bumpedFull}>
              Car is full ({capacity}/{capacity}). Tap any guest in the car to free a seat
              {fifthPlace ? "." : ", or switch on Fifth Place (F24)."}
            </p>
          )}

          <div class="clash-switches" role="group" aria-label="Luggage and car parts">
            <button
              type="button"
              class="clash-switch"
              aria-pressed={catBasket}
              onClick={toggleCatBasket}
            >
              Cat Basket · F21 {catBasket ? "(on)" : "(off)"}
            </button>
            <button
              type="button"
              class="clash-switch"
              aria-pressed={egg}
              onClick={toggleEgg}
            >
              Egg · F20 {egg ? "(on)" : "(off)"}
            </button>
            <button
              type="button"
              class="clash-switch"
              aria-pressed={fifthPlace}
              onClick={toggleFifth}
            >
              Fifth Place · F24 {fifthPlace ? "(on)" : "(off)"}
            </button>
          </div>

          <label class="clash-floor-select">
            <span>Stop at</span>
            <select
              value={targetFloor}
              onChange={(e) => setTargetFloor((e.target as HTMLSelectElement).value)}
            >
              <option value="">Any floor</option>
              <option value="F06">Jail · F06 (+$12 Robber)</option>
              <option value="F07">Hospital · F07 (mend spoilt)</option>
            </select>
          </label>
        </div>

        <aside class="clash-receipt" aria-label="Fare receipt" aria-live="polite">
          <div class="receipt-head">
            <h2>Fare receipt</h2>
            <span>{report.riders.length} {report.riders.length === 1 ? "guest" : "guests"}</span>
          </div>

          {report.riders.length === 0 ? (
            <p class="receipt-empty">Car is empty. Tap a portrait below to board someone.</p>
          ) : (
            <ul class="receipt-lines">
              {report.riders.map((r, idx) => {
                const rescued = savedByCat[idx];
                const lineState = r.spoilt
                  ? "spoilt"
                  : rescued
                    ? "rescued"
                    : r.friendBonus > 0
                      ? "bonus"
                      : "plain";
                return (
                  <li key={`${r.id}-${r.slotIndex}`} class="receipt-line" data-state={lineState}>
                    <div class="receipt-line-top">
                      <span>
                        <a href={`/item/${r.id}`}>{r.name}</a>
                        <span class="receipt-trait">{TRAIT_LABELS[r.trait] ?? r.trait}</span>
                      </span>
                      <span class="receipt-fare">
                        {r.spoilt && <s>{formatMoney(r.basePay)}</s>}
                        {rescued && <s>{formatMoney(uncalmedPays[idx])}</s>}
                        <strong>{formatMoney(r.finalPay)}</strong>
                      </span>
                    </div>
                    {rescued && (
                      <p class="receipt-reason">
                        Rescued by Miso (Cat Basket) — fare restored from {formatMoney(uncalmedPays[idx])}.
                      </p>
                    )}
                    {r.notes.map((n, i) => (
                      <p key={i} class="receipt-reason">{n}</p>
                    ))}
                  </li>
                );
              })}
            </ul>
          )}

          <div class="receipt-total">
            <span>Total</span>
            <strong data-negative={report.totalPay < 0}>{formatMoney(report.totalPay)}</strong>
          </div>

          {(report.synergies.length > 0 || report.warnings.length > 0) && (
            <div class="receipt-notes">
              {report.synergies.map((s, idx) => (
                <p key={`s-${idx}`} data-kind="good">{s}</p>
              ))}
              {report.warnings.map((w, idx) => (
                <p key={`w-${idx}`} data-kind="warn">{w}</p>
              ))}
            </div>
          )}
        </aside>
      </div>

      <section class="clash-roster-wrap" aria-label="Guest roster">
        <div class="clash-roster-head">
          <h2>Tap a guest to board</h2>
          <span>Tap someone inside the car to let them out.</span>
        </div>
        <div class="clash-roster">
          {RIDERS.map((rider) => {
            const trait = rider.traits[0] ?? "plain";
            const traitHex = `#${wiki.traits.traits[trait]?.color ?? "f4f1ff"}`;
            const ink = inkOnHex(traitHex);
            const pay = wiki.traits.traits[trait]?.pay ?? 0;
            const portraitSrc = rider.media?.kind === "portrait" ? rider.media.src : "";
            return (
              <button
                key={rider.id}
                type="button"
                class="roster-btn"
                data-full={isFull}
                aria-label={`Board ${rider.name} (${TRAIT_LABELS[trait] ?? trait}, ${formatMoney(pay)})`}
                onClick={() => addRider(rider.id)}
              >
                {portraitSrc && (
                  <img src={portraitSrc} alt="" width={96} height={128} loading="lazy" />
                )}
                <span class="roster-meta">
                  <strong>{rider.name}</strong>
                  <span>{formatMoney(pay)} · {rider.id}</span>
                  <span class="roster-trait" style={{ background: traitHex, color: ink }}>
                    {TRAIT_LABELS[trait] ?? trait}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
