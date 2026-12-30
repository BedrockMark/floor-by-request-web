// A fixed seed keeps all the windows and stars still when the viewport changes.
export function drawSky(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const unit = Math.max(2, Math.round(canvas.clientHeight / 340));
  const w = canvas.width = Math.max(1, Math.round(canvas.clientWidth / unit));
  const h = canvas.height = Math.max(1, Math.round(canvas.clientHeight / unit));
  let seed = 386;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const int = (n: number) => Math.floor(random() * n);
  function box(x: number, y: number, width: number, height: number, color: string) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(width), Math.ceil(height));
  }

  for (let i = 0; i < w * h / 365; i++) {
    const x = int(w), y = int(h * .6);
    if (y < 27 || (y > h * .48 && x < w * .45)) continue;
    box(x, y, 1, 1, i % 3 ? "#b9cfff99" : "#fff7bc");
    if (i % 22 === 0) {
      box(x - 1, y, 3, 1, "#ffefbc");
      box(x, y - 1, 1, 3, "#ffefbc");
    }
  }

  // Stepped banks of cloud, lit from beneath. Keep the middle clear for the lettering.
  function cloud(center: number, base: number, width: number, height: number, colors: string[]) {
    const puffs = Array.from({length: 9}, (_, i) => ({
      x: (i - 4) * .21,
      radius: .12 + random() * .23,
      height: (.45 + random() * .55) * (1 - Math.abs(i - 4) / 6),
      bottom: random() * .19,
    }));
    for (let x = -width; x < width; x += 3) {
      let top = 0, bottom = 0;
      for (const puff of puffs) {
        const dx = (x / width - puff.x) / puff.radius;
        if (Math.abs(dx) > 1) continue;
        const arc = Math.sqrt(1 - dx * dx);
        top = Math.max(top, puff.height * arc);
        bottom = Math.max(bottom, puff.bottom * arc);
      }
      if (top === 0) continue;
      const y = base - Math.round(top * height / 2) * 2;
      const depth = base + Math.round(bottom * height) - y;
      box(center + x, y, 3, depth, colors[0]);
      box(center + x, y + Math.floor(depth * .65), 3, Math.ceil(depth * .35), colors[1]);
      if (x < width * .75) box(center + x, y + depth, 3, 1, colors[2]);
    }
    for (let i = 0; i < 11; i++) {
      box(center + int(width * 2) - width, base + 3 + int(5), 4 + int(20), 1, colors[1]);
    }
  }

  const dusk = ["#6763aa", "#8d74bf", "#ac80c0"];
  const rose = ["#ab71ac", "#d47eaa", "#ffa398"];
  const peach = ["#e87f9a", "#ff9c8d", "#ffd294"];
  cloud(0, h * .39, Math.min(70, .22 * w), 24, dusk);
  cloud(w * .98, h * .32, Math.min(93, .24 * w), 29, dusk);
  if (w > 350) cloud(w * .525, h * .49, 40, 12, dusk);
  cloud(w * .04, h * .65, 89, 34, rose);
  cloud(w * .63, h * .63, 125, 39, rose);
  cloud(w, h * .61, 68, 35, rose);
  cloud(w * .22, h * .76, 120, 18, peach);
  cloud(w * .89, h * .75, 120, 15, peach);

  // Three distances, each with its own roofline, window scale and light.
  const streets = [
    ["#b05d89", "#d8738e", "#ffbd88", "#f89d81"],
    ["#644978", "#815180", "#ffb380", "#e68185"],
    ["#302c56", "#443563", "#ffcc82", "#df786c"],
    ["#191b37", "#282643", "#ffb769", "#b9515a"],
  ];
  streets.forEach(([wall, side, lit, dim], layer) => {
    for (let x = -5; x < w;) {
      const width = 7 + layer * 3 + int(12 + layer * 5);
      const height = Math.round(h * ((.115 - .027 * layer) + random() * (.15 - layer * .02))) + 5;
      const y = h - height;
      box(x, y, width, height, wall);
      box(x + width - 4, y + 1, 4, height, side);
      box(x + 2, y - 2, width - 6, 2, wall);
      if (random() > .55) {
        box(x + 4, y - 6, 4, 4, wall);
        box(x + 5, y - 13, 1, 8, wall);
        box(x + 5, y - 14, 1, 1, lit);
      }
      const step = 3 + layer;
      for (let row = y + 3; row < h; row += step + 1) {
        for (let col = x + 2; col < x + width - 4; col += step) {
          const n = random();
          if (n < .63 && layer < 2) continue;
          box(col, row, step - 2, layer + 1, n > .9 ? lit : n > .7 ? dim : side);
          if (layer === 3) box(col, row + 2, 4, 1, wall);
        }
      }
      x += width + int(2 + layer * 2);
    }
  });

  // Utility poles and sagging wires in the near foreground.
  const ink = "#16172f";
  const poleX = Math.round(w * .065);
  const poleY = Math.round(h * .84);
  box(poleX, poleY, 3, h - poleY, ink);
  for (const dy of [3, 9]) {
    box(poleX - 8, poleY + dy, 19, 2, ink);
    for (const dx of [-7, -4, 5, 8]) box(poleX + dx, poleY + dy - 2, 2, 2, ink);
    for (let x = 0; x < w * .57; x++) {
      const t = Math.abs((x - poleX) / (w * .45));
      box(x, poleY + dy + (86 + dy * 2) * t * (1 - t), 1, 1, ink);
    }
  }
  box(0, h - 3, w, 3, ink);
}
