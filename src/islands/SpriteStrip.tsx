import { useEffect, useState } from "preact/hooks";

interface Props {
  src: string;
  frame: [number, number];
  ms: number;
  first?: number;
  count?: number;
  sheetWidth: number;
  sheetHeight: number;
  scale?: number;
  alt: string;
}

/**
 * Renders a crisp pixel sprite strip using discrete integer frame stepping.
 * Automatically pauses on the first frame under prefers-reduced-motion.
 */
export default function SpriteStrip({
  src,
  frame,
  ms,
  first = 0,
  count = 1,
  sheetWidth,
  sheetHeight,
  scale = 2,
  alt,
}: Props) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (count <= 1) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const id = window.setInterval(() => {
      setStep((prev) => (prev + 1) % count);
    }, Math.max(50, ms));
    return () => window.clearInterval(id);
  }, [count, ms]);

  const [fw, fh] = frame;
  const frameIndex = first + step;
  const width = Math.round(fw * scale);
  const height = Math.round(fh * scale);
  const bgW = Math.round(sheetWidth * scale);
  const bgH = Math.round(sheetHeight * scale);
  const offsetX = Math.round(frameIndex * fw * scale);

  return (
    <span
      role="img"
      aria-label={alt}
      class="pixel-art"
      style={{
        display: "inline-block",
        width: `${width}px`,
        height: `${height}px`,
        backgroundImage: `url('${src}')`,
        backgroundRepeat: "no-repeat",
        backgroundSize: `${bgW}px ${bgH}px`,
        backgroundPosition: `-${offsetX}px 0px`,
        flexShrink: 0,
      }}
    />
  );
}
