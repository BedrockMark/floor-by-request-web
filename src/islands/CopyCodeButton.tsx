import { useEffect, useRef, useState } from "preact/hooks";
import { audio } from "../lib/audio";

export default function CopyCodeButton({ code }: { code: string }) {
  const [status, setStatus] = useState<"ready" | "copied" | "manual">("ready");
  const manual = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (status === "manual") manual.current?.select();
    if (status !== "copied") return;
    const timer = window.setTimeout(() => setStatus("ready"), 2000);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function copy() {
    audio.play("choose");
    try {
      await navigator.clipboard.writeText(code);
      setStatus("copied");
    } catch {
      setStatus("manual");
    }
  }

  return (
    <div class="copy-control needs-js">
      <button type="button" onClick={copy} aria-live="polite">
        {status === "copied" ? "Copied " + code : "Copy code"}
      </button>
      {status === "manual" && (
        <label role="status">
          Copy manually
          <input ref={manual} readOnly value={code} onFocus={(event) => event.currentTarget.select()} />
        </label>
      )}
    </div>
  );
}
