const menu = document.querySelector("#menu");
const links = document.querySelector("#links");
function toggleMenu(open) {
  links.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
}
menu.addEventListener("click", () =>
  toggleMenu(!links.classList.contains("open")),
);
document.addEventListener("click", (e) => {
  if (!menu.contains(e.target)) toggleMenu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && links.classList.contains("open")) {
    toggleMenu(false);
    menu.focus();
  }
});
const music = document.querySelector("#soundtrack");
const switches = document.querySelectorAll(".music");
function updateMusic() {
  for (const button of switches)
    button.setAttribute("aria-pressed", String(!music.paused));
  document.querySelector(".music span").textContent = music.paused
    ? "Music off"
    : "Music on";
}
music.addEventListener("play", updateMusic);
music.addEventListener("pause", updateMusic);
for (const button of switches) {
  button.addEventListener("click", () => {
    if (music.paused) music.play().catch(updateMusic);
    else music.pause();
    updateMusic();
  });
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) music.pause();
});

const preview = document.querySelector("#preview");
const video = preview.querySelector("video");
const title = document.querySelector("#previewTitle");
const ending = document.querySelector("#ending");
const error = document.querySelector("#videoError");
const films = {
  crosswinds: [
    "Will it fit?",
    "A fire engine folds down, then one sheet becomes two separate gifts.",
  ],
  "all-aboard": [
    "All aboard",
    "A fox goes to sleep and the paper becomes a toy train.",
  ],
  "northern-dance": [
    "Northern lights",
    "A snowflake and a polar bear appear under the northern lights.",
  ],
  letter: [
    "The Letter",
    "A letter wrapped in four folds and tied with a golden bow.",
  ],
};
let current;
let solved;
function playFilm(name, clean = false) {
  current = name;
  solved = clean;
  const letter = name === "letter";
  const src = letter
    ? "assets/letter.mp4"
    : `assets/films/${name}${clean ? "-solved" : ""}.mp4`;
  const [heading, description] = films[name];
  title.textContent = heading;
  preview.classList.toggle("letter", letter);
  ending.hidden = letter;
  ending.textContent = clean ? "Show the tricky fold" : "See it solved";
  error.hidden = true;
  error.querySelector("a").href = src;
  video.setAttribute("aria-label", description);
  video.src = src;
  if (!preview.open) preview.showModal();
  // Native controls remain available when automatic playback is blocked.
  video.play().catch(() => {});
}
video.addEventListener("error", () => {
  error.hidden = false;
});
for (const trigger of document.querySelectorAll(".play")) {
  trigger.addEventListener("click", () => playFilm(trigger.dataset.film));
}
ending.addEventListener("click", () => playFilm(current, !solved));
document.querySelector("#nextFilm").addEventListener("click", () => {
  const list = Object.keys(films);
  playFilm(list[(list.indexOf(current) + 1) % list.length]);
});
preview.addEventListener("close", () => {
  video.pause();
  video.currentTime = 0;
});
document
  .querySelector("#close")
  .addEventListener("click", () => preview.close());
preview.addEventListener("click", (event) => {
  if (event.target !== preview) return;
  const r = preview.getBoundingClientRect();
  if (
    event.clientX < r.left ||
    event.clientX > r.right ||
    event.clientY < r.top ||
    event.clientY > r.bottom
  )
    preview.close();
});

// Each press plays a single recorded move from Evergreen. No game saves or
// native code are needed. Use the matching still if motion is reduced.
const demo = document.querySelector(".demo");
const tree = document.querySelector("#tree");
const picture = tree.querySelector("img");
const step = document.querySelector("#step");
const reset = document.querySelector("#reset");
const progress = document.querySelector("#progress");
const pips = document.querySelectorAll(".pips i");
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const corners = [
  [50, 8],
  [10, 73],
  [90, 73],
  [73, 37],
  [27, 37],
  [50, 77],
];
let fold = 0;
function showFold(index) {
  fold = index;
  const finished = fold === corners.length;
  const action = finished ? "Wrap again" : fold ? "Next fold" : "Try a fold";
  const [x, y] = corners[fold] ?? [50, 50];
  tree.style.setProperty("--x", `${x}%`);
  tree.style.setProperty("--y", `${y}%`);
  demo.classList.toggle("started", fold > 0);
  demo.classList.toggle("wrapped", finished);
  tree.setAttribute(
    "aria-label",
    finished ? "Wrap the tree again" : `Fold the tree, step ${fold + 1} of 6`,
  );
  step.setAttribute("aria-label", action);
  step.title = action;
  step
    .querySelector("use")
    .setAttribute("href", finished ? "#again" : "#forward");
  reset.disabled = fold === 0;
  for (const [i, dot] of pips.entries())
    dot.classList.toggle("filled", i < fold);
  progress.textContent = finished
    ? "All wrapped! Tap to replay"
    : `Fold ${fold} of 6`;
  const still = `assets/puzzles/fold-${fold}.webp`;
  const motion = fold > 0 && !reduce.matches;
  picture.onerror = motion
    ? () => {
        picture.onerror = null;
        picture.src = still;
      }
    : null;
  picture.src = motion ? `assets/puzzles/turn-${fold}.webp` : still;
}
function nextFold() {
  showFold((fold + 1) % (corners.length + 1));
}
step.addEventListener("click", nextFold);
tree.addEventListener("click", nextFold);
reset.addEventListener("click", () => {
  tree.focus({ preventScroll: true });
  showFold(0);
});
