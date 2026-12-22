const menu = document.querySelector("#menu");
const links = document.querySelector("#links");
function toggleMenu(open) {
  links.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
}
menu.addEventListener("click", (event) => {
  const open = !links.classList.contains("open");
  toggleMenu(open);
  // The compact menu appears below the controls but precedes them in tab order.
  if (open && event.detail === 0)
    links.querySelector("a").focus({ preventScroll: true });
});
document.addEventListener("click", (e) => {
  if (links.classList.contains("open") && !menu.contains(e.target))
    toggleMenu(false);
});
document.addEventListener("focusin", (e) => {
  if (links.classList.contains("open") && !e.target.closest(".masthead"))
    toggleMenu(false);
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
