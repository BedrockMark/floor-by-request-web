/**
 * Crisp 16x16 pixel SVG path definitions for Encyclopedia category and attribute icons.
 * Uses integer coordinates to stay sharp alongside exported game sprites.
 */
import type { PixelSymbolId } from "./encyclopedia";

export const PIXEL_SYMBOL_PATHS: Record<PixelSymbolId, string> = {
  // Up/down elevator arrows
  controls: "M8 1l5 5H9v4h4l-5 5-5-5h4V6H3z",
  // Waiting tag with stripe + number box
  hud: "M3 1h10v14H3zm2 2v2h6V3zm0 4v4h6V7zm0 5v1h4v-1z",
  // 3 horizontal sliders
  sliders: "M1 3h14v2H1zm4-1h3v4H5zM1 7h14v2H1zm8-1h3v4H9zM1 11h14v2H1zm3-1h3v4H4z",
  // Floppy / save card
  save: "M2 1h10l2 2v12H2zm3 2v4h6V3zm1 6v4h4V9z",
  // Lightning bolt for speed
  speed: "M9 1L3 9h4l-1 6 7-8H9z",
  // Downward/upward glide wave with stop line
  coast: "M2 3h12v2H2zm2 4h8v2H4zm2 4h4v2H6zm1 3h2v1H7z",
  // Bullseye target for ±3 px perfect stops
  target: "M4 1h8v2h2v2h1v6h-1v2h-2v2H4v-2H2v-2H1V5h1V3h2zm1 3v8h6V4zm2 2v4h2V6z",
  // Split elevator doors
  doors: "M1 2h14v12H1zm2 2v8h4V4zm6 0v8h4V4z",
  // 4-slot car grid
  capacity: "M2 2h5v5H2zm7 0h5v5H9zM2 9h5v5H2zm7 0h5v5H9z",
  // Coin / tips stack
  coins: "M5 2h6v2h2v2h-2v2h2v2h-2v2h2v2H3v-2h2v-2H3V8h2V6H3V4h2zm2 2v2h2V4zm0 4v2h2V8z",
  // Rising staircase combo
  sweep: "M2 12h3v2H2zm3-3h3v5H5zm3-3h3v8H8zm3-4h3v12h-3z",
  // Patience hourglass / clock
  clock: "M4 1h8v2h2v2h1v6h-1v2h-2v2H4v-2H2v-2H1V5h1V3h2zm1 3v8h6V4zm2 1h2v4h2v1H7z",
  // Walk-out doorway arrow
  walkout: "M2 2h6v12H2zm2 2v8h2V4zm6 1l4 3-4 3V9H7V7h3z",
  // Waiting line of 3 guests
  queue: "M2 4h3v3H2zm0 4h3v6H2zm5-4h3v3H7zm0 4h3v6H7zm5-4h3v3h-3zm0 4h3v6h-3z",
  // Clash lightning/spark
  clash: "M2 2h4v4H2zm8 0h4v4h-4zM6 6h4v4H6zM2 10h4v4H2zm8 0h4v4h-4z",
  // 5-shift calendar / steps
  shifts: "M2 2h12v12H2zm2 3v7h8V5zm1 1h2v2H5zm4 0h2v2H9zm-4 3h2v2H5zm4 0h2v2H9z",
  // Stacked tower floors with +
  draft: "M2 10h12v4H2zm0-4h12v3H2zm5-5h2v4H7zM5 3h6v2H5z",
  // Briefcase / Office ledger
  office: "M5 2h6v2h3v10H2V4h3zm2 2h2V3H7zm-3 3v5h8V7zm3 1h2v2H7z",
  // Warning sign / event bolt
  event: "M7 2h2v2h1v2h2v3h1v2h1v2H2v-2h1V9h1V6h2V4h1zm0 4v4h2V6zm0 5v2h2v-2z",
  // 3x4 Front Desk keypad
  desk: "M2 2h3v2H2zm4 0h3v2H6zm4 0h3v2h-3zM2 6h3v2H2zm4 0h3v2H6zm4 0h3v2h-3zM2 10h3v2H2zm4 0h3v2H6zm4 0h3v2h-3z",
  // Checklist / House rule
  rule: "M2 2h12v12H2zm2 2v8h8V4zm1 3l2 2 4-4 1 1-5 5-3-3z",
  // Clamped gauge / limits bar
  limits: "M1 3h2v10H1zm12 0h2v10h-2zM4 7h8v2H4zm3-2h2v6H7z",
  // Eighth notes
  music: "M6 2h8v8h-2V5H8v7H5V9h1zm-2 8h3v3H4zm7-1h3v3h-3z",
  // Speech / wish star
  wish: "M2 2h12v8H7l-3 4v-4H2zm5 2v2H5v2h2v2h2V8h2V6H9V4z",
  // Hotel floor cutout
  floor: "M1 3h14v10H1zm2 2v6h10V5zm2 2h2v4H5zm4 0h2v2H9z",
  // Rider silhouette
  rider: "M6 2h4v4H6zm-2 5h8v7H4z",
  // Suitcase / luggage
  luggage: "M5 2h6v2h3v10H2V4h3zm2 2h2V3H7zm-3 2v6h8V6z",
  // Gear / lift part
  part: "M6 1h4v2h2v2h2v4h-2v2h-2v2H6v-2H4V9H2V5h2V3h2zm1 5v4h2V6z",
  // Paint / look sparkle
  look: "M7 1h2v4h4v2H9v4H7V7H3V5h4zm-4 9h2v2H3zm8 0h2v2h-2z",
  // Wrench / fix
  fix: "M9 2h4v4h-2v2l-5 5-3-3 5-5h2V4H9z",
};
