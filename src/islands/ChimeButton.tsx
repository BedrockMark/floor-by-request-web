import { useState } from "preact/hooks";
import { audio } from "../lib/audio";

interface Props {
  chimeIndex: number;
  floorName: string;
}

export default function ChimeButton({ chimeIndex, floorName }: Props) {
  const [rung, setRung] = useState(false);

  function ring() {
    audio.playChime(chimeIndex, true);
    setRung(true);
    window.setTimeout(() => setRung(false), 500);
  }

  return (
    <button type="button" class="chime needs-js" onClick={ring} aria-label={"Ring the " + floorName + " chime"}>
      {rung ? "Ding!" : "Ring chime"}
    </button>
  );
}
