import { useEffect, useRef, useState } from "preact/hooks";
import { audio } from "../lib/audio";
import { publishInspect } from "../lib/inspectBus";
import { SLOT_LABELS, getSynergyItems, itemsById } from "../lib/wikiData";
import BrassPlaqueCard from "./BrassPlaqueCard";
import CopyCodeButton from "./CopyCodeButton";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "F", "0", "<"];
const QUICK_CODES = ["F06", "F17", "F21", "F22", "F31"];

export default function FrontDeskKeypad() {
  const [typed, setTyped] = useState("F06");
  const wrapRef = useRef<HTMLDivElement | null>(null);

  // Preload ?code=F06 when arriving from an item dossier or floor cutaway
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get("code");
    if (!raw) return;
    const cleaned = raw.trim().toUpperCase().replace(/[^0-9F]/g, "").slice(0, 5);
    if (cleaned) {
      setTyped(cleaned);
    }
  }, []);

  const matched = typed ? itemsById[typed] ?? null : null;
  const synergies = matched ? getSynergyItems(matched.id) : { outgoing: [], incoming: [] };
  const linked = matched
    ? [...synergies.outgoing, ...synergies.incoming.filter((x) => !synergies.outgoing.some((o) => o.id === x.id))]
    : [];

  useEffect(() => {
    if (matched) {
      publishInspect({ id: matched.id, name: matched.name, rule: matched.rule, slot: matched.slot });
    }
  }, [matched?.id]);

  const pressKey = (k: string) => {
    audio.play("tick");
    if (k === "<") {
      setTyped((prev) => prev.slice(0, -1));
      return;
    }
    setTyped((prev) => {
      const next = prev.length >= 5 ? prev : prev + k;
      if (itemsById[next]) {
        audio.play("choose");
      }
      return next;
    });
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const upper = e.key.toUpperCase();
    if (upper === "BACKSPACE") {
      e.preventDefault();
      pressKey("<");
    } else if (KEYS.includes(upper) && upper !== "<") {
      e.preventDefault();
      pressKey(upper);
    }
  };

  return (
    <div
      ref={wrapRef}
      tabIndex={0}
      onKeyDown={onKeyDown}
      aria-label="Front Desk code keypad"
      style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "18px", alignItems: "start", outline: "none" }}
    >
      {/* Left: Exact 3x4 Front Desk Keypad matching core/ui/front_desk.gd */}
      <div class="px-panel--deep" style={{ padding: "14px", display: "flex", flexDirection: "column", gap: "10px" }}>
        <div
          style={{
            background: "var(--ink)",
            border: "2px solid var(--brass)",
            padding: "8px 12px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <span class="px-label">CODE</span>
          <span class="code-font" style={{ fontSize: "28px", fontWeight: 800, color: "var(--paper)", letterSpacing: "0.08em" }}>
            {typed || "-"}
          </span>
          <button
            type="button"
            class="px-btn px-btn--sm"
            onClick={() => {
              audio.play("tick");
              setTyped("");
            }}
          >
            CLR
          </button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px" }}>
          {KEYS.map((k) => (
            <button
              key={k}
              type="button"
              class="px-btn code-font"
              style={{ padding: "12px 0", fontSize: "18px", fontWeight: 700 }}
              onClick={() => pressKey(k)}
              aria-label={k === "<" ? "Backspace" : `Key ${k}`}
            >
              {k}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px", paddingTop: "6px", borderTop: "1px solid var(--edge)" }}>
          <span class="px-label">EXAMPLES:</span>
          {QUICK_CODES.map((code) => (
            <button
              key={code}
              type="button"
              class={`px-btn px-btn--sm ${typed === code ? "px-btn--brass" : ""}`}
              onClick={() => {
                audio.play("choose");
                setTyped(code);
              }}
            >
              {code}
            </button>
          ))}
        </div>
      </div>

      {/* Right: Live Plaque Lookup Result */}
      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        {matched ? (
          <>
            <BrassPlaqueCard
              id={matched.id}
              name={matched.name}
              summary={matched.summary}
              credit={matched.credit}
              slot={SLOT_LABELS[matched.slot]}
            />
            <div class="px-panel--deep" style={{ padding: "12px 14px", display: "flex", flexDirection: "column", gap: "10px" }}>
              <p class="body-copy" style={{ margin: 0, fontWeight: 600 }}>
                {matched.rule}
              </p>

              {linked.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }}>
                  <span class="px-label">LINKS:</span>
                  {linked.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      class="slot-pill"
                      style={{ color: "var(--good)", borderColor: "var(--good)", cursor: "pointer" }}
                      onClick={() => {
                        audio.play("choose");
                        setTyped(l.id);
                      }}
                    >
                      No. {l.id} {l.name}
                    </button>
                  ))}
                </div>
              )}

              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
                <CopyCodeButton code={matched.id} />
                <a class="px-btn px-btn--sm" href={`/item/${matched.id}`}>
                  OPEN /item/{matched.id} →
                </a>
              </div>
            </div>
          </>
        ) : (
          <div class="px-panel--deep" style={{ padding: "18px 14px" }}>
            <div class="px-font" style={{ fontSize: "18px", color: "var(--dim)", marginBottom: "6px" }}>
              {typed ? "Nothing with this number yet." : "Type a suggestion code."}
            </div>
            <p class="body-dim" style={{ margin: 0, fontSize: "13px" }}>
              Founding items use codes <code>F01</code> through <code>F33</code>. Future player suggestions from Discord use plain numbers like <code>1</code>, <code>2</code>, <code>42</code>.
            </p>
          </div>
        )}

        <div class="px-panel" style={{ padding: "10px 12px", fontSize: "12px", color: "var(--dim)" }}>
          <strong style={{ color: "var(--paper)" }}>In-game summon:</strong> Title → Front Desk → type code (up to 3 items) → guaranteed in your tower from Shift 1.
        </div>
      </div>
    </div>
  );
}
