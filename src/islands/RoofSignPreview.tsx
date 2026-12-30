import { useState } from "preact/hooks";
import { itemsById } from "../lib/wikiData";

/** This draft stays in memory, even when the player follows the Discord link. */
export default function RoofSignPreview() {
  const [draft, setDraft] = useState("");
  const label = draft.trim() || "+ Your floor here";
  const example = itemsById.F06;

  return (
    <section class="roof-builder" aria-label="Rooftop sign preview">
      <div class="roof-preview-stage">
        <div class="roof-sign-plate" aria-live="polite" data-long={label.length > 18}>
          {label}
        </div>
      </div>

      <div class="roof-counter">
        <div class="roof-input-row needs-js">
          <label for="suggest-roof-name">What's upstairs?</label>
          <input
            id="suggest-roof-name"
            type="text"
            maxLength={24}
            value={draft}
            placeholder="Midnight Bakery"
            autoComplete="off"
            onInput={(event) => setDraft(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") setDraft("");
            }}
          />
          {draft && (
            <button type="button" onClick={() => setDraft("")}>Clear</button>
          )}
          <p>Name a floor to see it on the sign. Only you can see this draft.</p>
        </div>
        {example?.media?.kind === "room" && (
          <a class="suggest-shipped" href={"/item/" + example.id}>
            <img src={example.media.src} width="768" height="128" alt={example.name + " cutaway"} />
            <span>How {example.name} works</span>
            <q>{example.want}</q>
            <p>{example.rule}</p>
          </a>
        )}
      </div>
    </section>
  );
}
