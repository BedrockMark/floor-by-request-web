import { useState } from "preact/hooks";
import { audio } from "../lib/audio";

interface Props {
  code: string;
  label?: string;
}

export default function CopyCodeButton({ code, label = "COPY CODE" }: Props) {
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    audio.play("choose");
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback when clipboard permission is unavailable
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <button type="button" class="px-btn px-btn--sm px-btn--brass" onClick={onCopy}>
      {copied ? `COPIED ${code}` : label}
    </button>
  );
}
