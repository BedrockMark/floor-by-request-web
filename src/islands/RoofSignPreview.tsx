import { useState } from "preact/hooks";

/** Local-only rooftop sign preview. Draft lives strictly in component memory. */
export default function RoofSignPreview() {
  const [draft, setDraft] = useState("");
  const signText = draft.trim() || "+ Your floor here";

  return (
    <section class="roof-builder" aria-label="Rooftop sign preview">
      <div class="roof-preview-stage">
        <div class="roof-sign-frame">
          <div class="roof-sign-plate" aria-live="polite">
            {signText}
          </div>
        </div>
        <div class="roof-cornice" aria-hidden="true" />
      </div>

      <div class="roof-input-row needs-js">
        <label for="suggest-roof-name">
          Try a short floor name on the roof
          <input
            id="suggest-roof-name"
            type="text"
            maxLength={24}
            value={draft}
            placeholder="Midnight Bakery"
            autoComplete="off"
            onInput={(event) => setDraft(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape" && draft) {
                event.preventDefault();
                setDraft("");
              }
            }}
          />
        </label>
        {draft && (
          <button type="button" onClick={() => setDraft("")}>
            Clear
          </button>
        )}
      </div>
      <p class="roof-privacy-note">
        Draft stays in this tab only — never saved, logged, added to links, or sent anywhere.
      </p>
    </section>
  );
}
