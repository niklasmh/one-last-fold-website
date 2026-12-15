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
video.addEventListener("error", () => {
  document.querySelector("#videoError").hidden = false;
});
for (const trigger of document.querySelectorAll(".play")) {
  trigger.addEventListener("click", () => {
    preview.showModal();
    // Leave native controls available if the browser blocks playback.
    video.play().catch(() => {});
  });
}
preview.addEventListener("close", () => {
  video.pause();
  video.currentTime = 0;
});
document
  .querySelector("#close")
  .addEventListener("click", () => preview.close());
preview.addEventListener("click", (event) => {
  if (event.target !== preview) return;
  const rect = preview.getBoundingClientRect();
  if (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  )
    preview.close();
});
