import { useState } from "preact/hooks";
import { audio } from "../lib/audio";

interface Props {
  chimeIndex: number;
  floorName: string;
}

export default function ChimeButton({ chimeIndex, floorName }: Props) {
  const [rung, setRung] = useState(false);

  const ring = () => {
    audio.playChime(chimeIndex, true);
    setRung(true);
    window.setTimeout(() => setRung(false), 450);
  };

  return (
    <button
      type="button"
      class={`px-btn px-btn--sm ${rung ? "px-btn--brass" : ""}`}
      onClick={ring}
      aria-label={`Ring elevator chime for ${floorName}`}
    >
      {rung ? "DING!" : `RING FLOOR CHIME #${chimeIndex + 1}`}
    </button>
  );
}
