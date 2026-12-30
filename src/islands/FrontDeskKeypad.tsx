import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { audio } from "../lib/audio";
import { lookupCode } from "../lib/frontDesk";
import { itemsById, linkedItems } from "../lib/wikiData";
import CopyCodeButton from "./CopyCodeButton";

const keys = [..."123456789F0", "Backspace"];
const examples = ["F06", "F17", "F21", "F22", "F31"].filter((id) => itemsById[id]);

export default function FrontDeskKeypad() {
  const [preview, setPreview] = useState(() => lookupCode(""));
  const keypad = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const { code, item, status } = preview;

  useLayoutEffect(() => {
    setPreview(lookupCode(new URLSearchParams(location.search).get("code") ?? ""));
  }, []);

  function enter(raw: string) {
    const next = lookupCode(raw);
    setPreview(next);
    audio.play(next.item ? "choose" : "tick");
    // Keep links shareable without adding a Back step for each key.
    history.replaceState(null, "", location.pathname + (next.item ? "?code=" + next.item.id : ""));
  }

  function press(key: string) {
    if (key === "Backspace") enter(code.slice(0, -1));
    else if (code.length < 5) enter(code + key);
  }

  function clear() {
    enter("");
    input.current?.focus();
  }

  useEffect(() => {
    function type(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
      if (event.target !== document.body && !keypad.current?.contains(event.target as Node)) return;
      if (event.key === "Escape") {
        clear();
        return;
      }
      // Native editing, selection and paste belong to the input.
      if (event.target === input.current) return;
      const key = event.key === "f" ? "F" : event.key;
      if (!keys.includes(key)) return;
      event.preventDefault();
      press(key);
    }
    document.addEventListener("keydown", type);
    return () => document.removeEventListener("keydown", type);
  }, [code]);

  return (
    <div class="counter needs-js">
      <div class="ticket-slot" aria-live="polite" aria-atomic="true">
        {item ? (
          <div class="ticket" key={item.id}>
            <div class="ticket-head">
              <a href={"/item/" + item.id}>{item.name}</a>
              <strong>{item.id}</strong>
            </div>
            <p>{item.rule}</p>
            <div class="ticket-tear">
              <p>In the game, choose <b>Front Desk</b> on the title screen and enter <b>{item.id}</b>.</p>
              <CopyCodeButton code={item.id} />
            </div>
          </div>
        ) : (
          <div class="desk-prompt">
            <h2>{status === "empty" ? "Which item?" : status === "partial" ? "Keep typing" : "Unknown code"}</h2>
            <p>{status === "unknown"
              ? "Check the code in the register or clear it and try again."
              : "Type or paste a code, or use the keys below."}</p>
            {examples[0] && (
              <button type="button" onClick={() => enter(examples[0])}>
                Try {examples[0]} · {itemsById[examples[0]].name}
              </button>
            )}
          </div>
        )}
      </div>

      <div class="keypad" ref={keypad} role="group" aria-label="Front Desk keypad">
        <div class="keypad-display">
          <label for="desk-code">Code</label>
          <input id="desk-code" type="text" aria-label="Item code" autoComplete="off"
            autoCapitalize="characters" spellcheck={false} ref={input} value={code} maxLength={5}
            placeholder="—" onInput={(event) => enter(event.currentTarget.value)}
            onPaste={(event) => {
              const text = event.clipboardData?.getData("text/plain");
              if (text) {
                event.preventDefault();
                enter(text);
              }
            }} />
          <button type="button" onClick={clear}>Clear</button>
        </div>
        <div class="desk-keys">
          {keys.map((key) => (
            <button type="button" key={key} aria-label={key === "Backspace" ? key : "Key " + key}
              onClick={() => press(key)}>{key === "Backspace" ? "⌫" : key}</button>
          ))}
        </div>
      </div>

      <div class="desk-examples">
        <span>Try</span>
        {examples.map((id) => (
          <button type="button" key={id} aria-pressed={id === code} onClick={() => enter(id)}>{id}</button>
        ))}
      </div>
      <div class="desk-note">
        <p>Preview only. Your game stays as it is.</p>
        {item && linkedItems(item.id).map((other) => (
          <button key={other.id} type="button" onClick={() => enter(other.id)}>
            Look up {other.name} · {other.id}
          </button>
        ))}
      </div>
    </div>
  );
}
