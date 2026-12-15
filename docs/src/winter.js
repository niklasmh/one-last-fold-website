// The hills meet the base of the game's tree at different heights on phones and desktops.
const landscape = document.querySelector("#landscape");
const portrait = matchMedia("(max-width:800px),(max-aspect-ratio:10/11)");
function paintWinter() {
  const ctx = landscape.getContext("2d");
  const w = landscape.clientWidth,
    h = landscape.clientHeight;
  const mobile =
    portrait.matches &&
    !(innerHeight <= 540 && innerWidth >= 530 && innerWidth > innerHeight);
  const dpr = Math.min(2, devicePixelRatio);
  landscape.width = w * dpr;
  landscape.height = h * dpr;
  ctx.scale(dpr, dpr);
  let seed = 312;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function dot(x, y, size, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
  function glow(x, y, r, color) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, color);
    light.addColorStop(1, `${color.slice(0, 7)}00`);
    dot(x, y, r, light);
  }
  function spark(x, y, r) {
    glow(x, y, r * 2, "#ffc74544");
    ctx.fillStyle = "#ffe4a1";
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    for (const [dx, dy] of [
      [0.74, 0],
      [0, 1],
      [-0.74, 0],
      [0, -1],
    ])
      ctx.quadraticCurveTo(x, y, x + dx * r, y + dy * r);
    ctx.fill();
    dot(x, y, r / 7, "#fffad8");
  }
  const unit = Math.min(w / 1440, h / 870);
  glow(
    w * (mobile ? 0.5 : 0.72),
    h * (mobile ? 0.75 : 0.58),
    0.65 * h,
    "#6dc39e54",
  );
  for (let i = 0; i < (w * h) / 2150; i++) {
    const x = rand() * w,
      y = rand() * h;
    const size = 0.45 + rand() ** 3 * 1.48;
    ctx.globalAlpha = 0.19 + rand() * 0.7;
    if (size > 1.62) glow(x, y, 6, "#c6fff95c");
    dot(x, y, size, i % 3 === 0 ? "#fff0bb" : "#efffff");
  }
  ctx.globalAlpha = 1;
  const stars = mobile
    ? [
        [0.09, 0.129, 8],
        [0.91, 0.25, 6],
        [0.14, 0.49, 10],
        [0.8, 0.56, 9],
      ]
    : [
        [0.061, 0.307, 10],
        [0.12, 0.195, 5],
        [0.397, 0.19, 8],
        [0.548, 0.264, 12],
        [0.631, 0.167, 5],
        [0.853, 0.21, 10],
        [0.94, 0.355, 6],
        [0.89, 0.48, 13],
        [0.542, 0.523, 7],
        [0.459, 0.653, 9],
        [0.081, 0.548, 7],
        [0.157, 0.694, 4],
        [0.355, 0.78, 5],
        [0.976, 0.122, 4],
        [0.73, 0.084, 4],
      ];
  for (const [x, y, r] of stars) spark(x * w, y * h, r * Math.max(0.8, unit));

  function shape(points, color) {
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  function pine(x, y, height, color, frost) {
    ctx.save();
    ctx.translate(x, y - height);
    ctx.scale(height, height);
    const width = 0.126 + 0.068 * rand();
    ctx.fillStyle = color;
    ctx.fillRect(-0.015, 0.4, 0.03, 0.6);
    for (let i = 0; i < 9; i++) {
      const t = i / 9,
        b = 0.16 + t * 0.9;
      const r = width * (0.19 + t) * (0.83 + 0.25 * rand());
      for (const d of [-1, 1]) {
        const s = d * r;
        const tip = b - 0.14 - t * 0.16;
        shape(
          [
            [0, tip],
            [s * 0.58, b - 0.085],
            [s * 0.52, b - 0.09],
            [s, b - 0.024],
            [s * 0.86, b - 0.03],
            [1.06 * s, b],
            [0.52 * s, b - 0.012],
            [0.25 * s, b + 0.016],
            [-0.008 * d, b],
          ],
          color,
        );
        if (frost) {
          shape(
            [
              [0, tip + 0.018],
              [s * 0.68, b - 0.077],
              [s * 0.61, b - 0.08],
              [s * 1.02, b - 0.018],
              [s * 0.72, b - 0.048],
              [s * 0.76, b - 0.03],
              [s * 0.27, b - 0.097],
              [0, b - 0.11],
            ],
            frost,
          );
        }
      }
    }
    ctx.restore();
  }
  function gradient(y, color, end) {
    const g = ctx.createLinearGradient(0, h * y, 0, h);
    g.addColorStop(0, color);
    g.addColorStop(1, end);
    return g;
  }
  function hill(curve, color) {
    const points = [[0, h]];
    for (let i = 0; i <= 220; i++)
      points.push([(w * i) / 220, h * curve(i / 220)]);
    shape([...points, [w, h]], color);
  }
  function forest(curve, color, size, frost) {
    for (let x = 0; x < w + 20; x += 2 + rand() * size * 18) {
      const u = x / w;
      const height =
        size * (0.46 + rand() * 0.8) * (1 + Math.abs(2 * u - 1) ** 5 * 1.6);
      pine(x, h * curve(u) + 5, height * h, color, frost);
    }
    hill(curve, color);
  }
  const shore = mobile ? 0.91 : 0.81;
  const far = (x) =>
    shore - 0.05 + 0.035 * Math.sin(x * 9 - 0.3) - 0.111 * (2 * x - 1) ** 6;
  const mid = (x) =>
    shore - 0.023 + 0.045 * Math.sin(x * 10 - 2.4) - 0.035 * (2 * x - 1) ** 4;
  const near = (x) => shore + 0.016 + 0.038 * Math.sin(x * 8 - 0.91);
  forest(far, "#317075", 0.065);
  forest(mid, "#1d555f", 0.092);
  forest(near, "#0d3e4a", 0.105, "#50848890");
  const ridge = (x) => shore + 0.012 + 0.034 * Math.sin(x * 8 + 2);
  hill(ridge, gradient(shore - 0.025, "#9ecbcd", "#3d768b"));
  function cabin(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    for (let i = 0; i < 6; i++)
      glow(18 + i * 4, -51 - i * 5, 6 + i * 1.7, "#c8eff730");
    shape(
      [
        [-35, 0],
        [-35, -23],
        [-14, -43],
        [38, -22],
        [38, 0],
      ],
      "#773d36",
    );
    ctx.fillStyle = "#452f34";
    ctx.fillRect(4, -23, 34, 23);
    ctx.fillRect(16, -49, 6, 16);
    shape(
      [
        [-14, -46],
        [22, -46],
        [43, -22],
        [4, -22],
      ],
      "#719cab",
    );
    shape(
      [
        [-43, -21],
        [-15, -48],
        [23, -48],
        [44, -23],
        [41, -22],
        [20, -42],
        [-12, -42],
        [9, -19],
        [2, -19],
        [-15, -38],
        [-35, -19],
      ],
      "#c2e4e1",
    );
    for (const a of [-25, -10, 12, 27]) {
      glow(a, -11, 17, "#ffa52e99");
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++) {
          ctx.fillStyle = "#ffde88";
          ctx.fillRect(a + i * 3.7, -16 + j * 6, 3, 5);
        }
    }
    ctx.restore();
  }
  if (!mobile) {
    for (const [x, s] of [
      [0.088, 0.85],
      [0.205, 0.49],
      [0.249, 0.36],
      [0.39, 0.31],
      [0.427, 0.46],
    ]) {
      cabin(w * x, h * ridge(x) + 3, s * unit);
      glow(w * x, h * ridge(x), 48 * s * unit, "#ffc66440");
    }
  }
  const snow = (x) =>
    shore + 0.032 + 0.022 * Math.sin(8 * x - 1.3) + 0.012 * Math.cos(13 * x);
  hill(snow, gradient(shore, "#e1f4e9", "#74a9bd"));
  for (const [x, s] of [
    [0.009, 0.32],
    [0.061, 0.19],
    [0.125, 0.16],
    [0.15, 0.106],
    [0.29, 0.09],
    [0.32, 0.068],
    [0.445, 0.11],
    [0.479, 0.16],
    [0.91, 0.13],
    [0.96, 0.24],
    [1, 0.39],
  ]) {
    if (mobile && x > 0.09 && x < 0.9) continue;
    pine(x * w, h * snow(x) + 12, s * h, "#0a3844", "#78abad");
  }
  hill(
    (x) => shore + 0.068 + 0.036 * Math.sin(10 * x - 1.8),
    gradient(shore + 0.025, "#ecfaf0", "#99bfd0"),
  );
  hill(
    (x) => shore + 0.117 + 0.039 * Math.cos(x * 8.5 + 2.2),
    gradient(shore + 0.078, "#deeee9", "#88b4c6"),
  );
  for (let i = 0; i < w / 2; i++) {
    const x = rand() * w,
      y = (shore + 0.06 + rand() * 0.15) * h;
    dot(x, y, 0.45 + rand() * 1.25, "#ffffffe0");
  }
  for (const edge of [0, 1]) {
    for (const [dx, height] of [
      [0.07, 0.152],
      [0.011, 0.3],
      [-0.037, 0.49],
    ]) {
      pine(w * Math.abs(edge - dx), h * 1.04, height * h, "#082e3b", "#628e9e");
    }
  }
  // Soft paper grain unifies the sky and cutout hills.
  const tile = document.createElement("canvas");
  tile.width = tile.height = 140;
  const texture = tile.getContext("2d");
  const pixels = texture.createImageData(140, 140);
  for (let i = 0; i < pixels.data.length; i += 4) {
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = rand() * 255;
    pixels.data[i + 3] = 11;
  }
  texture.putImageData(pixels, 0, 0);
  ctx.fillStyle = ctx.createPattern(tile, "repeat");
  ctx.fillRect(0, 0, w, h);
}
new ResizeObserver(paintWinter).observe(landscape);
const snow = document.querySelector(".snow");
for (let i = 0; i < 60; i++) {
  const flake = document.createElement("i");
  const size = Math.random() * 3 + 1;
  flake.style.cssText = `left:${Math.random() * 100}%;width:${size}px;height:${size}px;opacity:${size / 6};animation-duration:${34 - size * 5}s;animation-delay:${-Math.random() * 40}s`;
  snow.append(flake);
}
