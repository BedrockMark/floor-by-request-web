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
      <img src="/assets/made/sky/cloud_1.png" alt="" />
      <img src="/assets/made/sky/cloud_3.png" alt="" />
      <svg viewBox="0 0 22 22" shape-rendering="crispEdges">
        <path fill="#ffecae" d="M8 1H5V3H3V5H1V8H0V14H2V17H5V20H8V21H15V20H18V18H20V16H22V13H20V14H18V15H13V14H10V12H8V10H7V7H6V4H8Z" />
      </svg>
    </div>
  );
}
