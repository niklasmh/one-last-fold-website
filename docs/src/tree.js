// Each strip contains just the area of the recorded sheet that moves.
// [asset number, x, y, width, height, frames, milliseconds per frame]
// The last move includes the bottom flap, the ribbon and the bow.
const folds = [
  { at: [50, 8], strips: [[1, 0, 0, 640, 160, 14, 17]] },
  { at: [10, 73], strips: [[2, 0, 288, 320, 352, 14, 17]] },
  { at: [90, 73], strips: [[3, 320, 288, 320, 352, 14, 17]] },
  { at: [73, 37], strips: [[4, 160, 48, 480, 464, 14, 17]] },
  { at: [27, 37], strips: [[5, 0, 48, 480, 480, 14, 17]] },
  {
    at: [50, 77],
    strips: [
      [6, 80, 256, 480, 384, 13, 17],
      [7, 80, 48, 480, 432, 9, 30],
      [8, 192, 208, 256, 224, 15, 30],
    ],
  },
];
const demo = document.querySelector(".demo");
const tree = document.querySelector("#tree");
const initial = tree.querySelector("img");
const canvas = tree.querySelector("canvas");
const pen = canvas.getContext("2d");
const step = document.querySelector("#step");
const reset = document.querySelector("#reset");
const progress = document.querySelector("#progress");
const pips = document.querySelectorAll(".pips i");
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
let settled = 0;
let requested = 0;
let revision = 0;
let prepared;
let inView = true;

// Finish an offscreen move in one draw. Scrolling back should show the
// settled paper without running the missed frames on the way down.
if ("IntersectionObserver" in window) {
  new IntersectionObserver((entries) => {
    inView = entries.at(-1).isIntersecting;
  }).observe(tree);
}

function renderControls() {
  const busy = settled < requested;
  const finished = settled === folds.length;
  const action = finished ? "Wrap again" : settled ? "Next fold" : "Try a fold";
  const [x, y] = folds[settled]?.at ?? [50, 50];
  tree.style.setProperty("--x", `${x}%`);
  tree.style.setProperty("--y", `${y}%`);
  demo.classList.toggle("busy", busy);
  demo.classList.toggle("started", requested > 0);
  demo.classList.toggle("wrapped", finished);
  demo.classList.remove("loadFailed");
  tree.setAttribute("aria-busy", String(busy));
  tree.setAttribute(
    "aria-label",
    finished
      ? "Wrap the tree again"
      : `Fold the tree, step ${settled + 1} of ${folds.length}`,
  );
  step.setAttribute("aria-label", action);
  step.title = action;
  step
    .querySelector("use")
    .setAttribute("href", finished ? "#again" : "#forward");
  reset.disabled = requested === 0;
  for (const [i, dot] of pips.entries())
    dot.classList.toggle("filled", i < settled);
  progress.textContent = finished
    ? "All wrapped! Tap to replay"
    : settled
      ? `Fold ${settled} of ${folds.length}`
      : "Ready for the first fold";
}

async function load(name) {
  const image = new Image();
  image.src = `assets/puzzles/${name}.webp`;
  await image.decode();
  return image;
}

function prepare(index) {
  if (prepared?.index === index) return prepared.images;
  const images = reduce.matches
    ? Promise.resolve(null)
    : Promise.all(folds[index].strips.map(([id]) => load(`roll-${id}`))).catch(
        () => null,
      );
  prepared = { index, images };
  return images;
}

// The next frame is determined by elapsed time, so a slow frame never
// extends a fold. Always paint the last frame of each strip.
function animate(strip, image, token) {
  const [, x, y, w, h, count, interval] = strip;
  const cols = image.width / w;
  return new Promise((done) => {
    let start,
      previous = -1;
    function paint(now) {
      if (token !== revision) return done();
      start ??= now;
      const frame =
        !inView || reduce.matches || document.hidden
          ? count - 1
          : Math.min(count - 1, Math.round((now - start) / interval));
      if (frame !== previous) {
        pen.clearRect(x, y, w, h);
        pen.drawImage(
          image,
          (frame % cols) * w,
          Math.floor(frame / cols) * h,
          w,
          h,
          x,
          y,
          w,
          h,
        );
        previous = frame;
      }
      if (frame === count - 1) done();
      else requestAnimationFrame(paint);
    }
    requestAnimationFrame(paint);
  });
}

async function play(token) {
  while (token === revision && settled < requested) {
    const index = settled;
    const strips = folds[index].strips;
    const images = await prepare(index);
    if (token !== revision) return;
    prepared = null;
    if (index + 1 < folds.length) prepare(index + 1);
    if (images && !reduce.matches && !document.hidden) {
      if (!index) {
        await initial.decode();
        if (token !== revision) return;
        pen.clearRect(0, 0, 640, 640);
        pen.drawImage(initial, 0, 0, 640, 640);
      }
      initial.hidden = true;
      canvas.hidden = false;
      for (const [i, strip] of strips.entries()) {
        await animate(strip, images[i], token);
        if (token !== revision) return;
      }
    } else {
      const still = await load(`fold-${index + 1}`);
      if (token !== revision) return;
      pen.clearRect(0, 0, 640, 640);
      pen.drawImage(still, 0, 0, 640, 640);
      initial.hidden = true;
      canvas.hidden = false;
    }
    settled++;
    renderControls();
  }
}

function restart() {
  // Invalidate pending downloads and animation callbacks, even if the
  // player starts another run before the old one finishes.
  revision++;
  prepared = null;
  requested = settled = 0;
  canvas.hidden = true;
  initial.hidden = false;
  renderControls();
}
function nextFold() {
  if (settled === folds.length) return restart();
  if (requested === folds.length) return;
  const idle = requested === settled;
  requested++;
  if (!idle) return;
  renderControls();
  const token = revision;
  play(token).catch(() => {
    if (token !== revision) return;
    requested = settled;
    renderControls();
    demo.classList.add("loadFailed");
    progress.textContent = "Fold unavailable. Tap to retry.";
  });
}
function warm() {
  if (settled === requested && settled < folds.length) prepare(settled);
}
for (const target of [tree, step]) {
  target.addEventListener("pointerenter", warm);
  target.addEventListener("focus", warm);
  target.addEventListener("click", nextFold);
}
reset.addEventListener("click", () => {
  restart();
  tree.focus({ preventScroll: true });
});
