import { useEffect, useState } from "preact/hooks";
import { audio, type AudioState, type TuneName } from "../lib/audio";

interface Props {
  tunes?: Array<{ key: TuneName; label: string; note: string }>;
}

const DEFAULT_TUNES: Array<{ key: TuneName; label: string; note: string }> = [
  { key: "tune_lift", label: "Lift Tune (Lobby)", note: "Default daytime hotel loop" },
  { key: "tune_night", label: "Night Tune (F32)", note: "Slower, softer evening loop" },
];

export default function JukeboxPlayer({ tunes = DEFAULT_TUNES }: Props) {
  const [state, setState] = useState<AudioState>({ enabled: false, playingTune: null });

  useEffect(() => audio.subscribe(setState), []);

  return (
    <div class="px-panel--deep" style={{ padding: "12px", display: "flex", flexDirection: "column", gap: "10px" }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
        <span class="px-font" style={{ fontSize: "20px", color: "var(--brass)" }}>
          HOTEL JUKEBOX (STREAMS ON CLICK)
        </span>
        {state.playingTune && (
          <button
            type="button"
            class="px-btn px-btn--sm"
            onClick={() => audio.stopTune()}
          >
            STOP
          </button>
        )}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
        {tunes.map((t) => {
          const active = state.playingTune === t.key;
          return (
            <button
              key={t.key}
              type="button"
              class={`px-btn px-btn--sm ${active ? "px-btn--brass" : ""}`}
              onClick={() => audio.toggleTune(t.key)}
            >
              <span>{active ? "■ PAUSE" : "▶ PLAY"}</span>
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>
      <div class="body-dim" style={{ fontSize: "12px" }}>
        Procedural WAV loops synthesized by script; never preloaded until you press Play, and paused automatically if you switch tabs.
      </div>
    </div>
  );
}
