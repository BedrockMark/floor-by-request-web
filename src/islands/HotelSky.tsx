import { useEffect, useRef } from "preact/hooks";
import { drawSky } from "../lib/lobbySky";

export default function HotelSky() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const sky = canvas.current!;
    const observer = new ResizeObserver(() => drawSky(sky));
    observer.observe(sky);
    return () => observer.disconnect();
  }, []);

  return (
    <div class="lobby-sky" aria-hidden="true">
      <canvas ref={canvas} />
      <svg viewBox="0 0 32 32" shape-rendering="crispEdges">
        <path fill="#ffcb81" d="M11 1h7v2h-4v3h-2v8h2v4h3v2h5v2h5v-2h4v3h-2v3h-3v2h-3v2H10v-2H7v-2H4v-3H2v-4H1v-7h2V8h2V5h3V3h3z" />
        <path fill="#fff1b6" d="M11 1h6v2h-4v3h-2v8h2v4h3v2h4v2h8v2h-4v2h-3v1H10v-2H6v-3H4v-4H3v-7h2V7h2V5h2V3h2z" />
        <path fill="#ffe09c" d="M6 14h3v3H6zm4 6h2v2h-2z" />
      </svg>
    </div>
  );
}
