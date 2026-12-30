import { useEffect, useState } from "preact/hooks";
import { audio, type AudioState, type TuneName } from "../lib/audio";

interface Props {
  tunes?: Array<{ key: TuneName; label: string }>;
}

const DEFAULT_TUNES = [
  { key: "tune_lift", label: "Lift Tune" },
  { key: "tune_night", label: "Night Tune" },
] satisfies Props["tunes"];

export default function JukeboxPlayer({ tunes = DEFAULT_TUNES }: Props) {
  const [state, setState] = useState<AudioState>({ enabled: false, playingTune: null });
  useEffect(() => audio.subscribe(setState), []);

  return (
    <div class="jukebox needs-js" role="group" aria-label="Hotel jukebox">
      {tunes.map(({ key, label }) => {
        const playing = state.playingTune === key;
        return (
          <button type="button" class="px-btn" key={key} onClick={() => audio.toggleTune(key)}>
            <span aria-hidden="true">{playing ? "■" : "▶"}</span>
            {playing ? "Stop " : "Play "}{label}
          </button>
        );
      })}
    </div>
  );
}
