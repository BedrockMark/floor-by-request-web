// Static scenery drawn at half resolution. The same window lights survive resizes.
export function drawSky(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const width = canvas.width = Math.round(canvas.clientWidth / 2);
  const height = canvas.height = Math.round(canvas.clientHeight / 2);
  let seed = 386;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };

  for (let i = 0; i < width / 2; i++) {
    const x = random() * width;
    const y = random() * height * 0.72;
    if (y < 25 || (width < 480 && x > width * 0.12 && x < width * 0.88 && y < 120)) continue;
    if (x > width * 0.04 && x < width * 0.45 && y > height * 0.35) continue;
    rect(x, y, 1, 1, "#fff0d484");
    if (i % 11 === 0 && y > 32) {
      rect(x - 1, y, 3, 1, "#ffe6a9bb");
      rect(x, y - 1, 1, 3, "#ffe6a9bb");
    }
  }

  const colors = ["#694966", "#493651", "#28233e"];
  const size = Math.min(1.45, height / 260);
  for (const [layer, color] of colors.entries()) {
    for (let x = -3; x < width;) {
      const w = 11 + Math.round(random() * 25 * size);
      const h = Math.round((12 + random() * (42 - 7 * layer)) * size);
      const top = height - h + layer * 5;
      rect(x, top, w, h, color);
      rect(x + 4, top - 4, w - 9, 4, color);
      if (random() > 0.6) rect(x + 6, top - 13, 1, 13, color);
      for (let i = x + 3; i < x + w - 2; i += 5) {
        for (let j = top + 4; j < height - 1; j += 6) {
          if (random() > 0.65) rect(i, j, 2, 3, random() < 0.3 ? "#ffce806b" : "#feaa643d");
        }
      }
      x += w + Math.round(random() * 4);
    }
  }
}
