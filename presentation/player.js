const player = document.querySelector("#player"),
  list = document.querySelector("#episodes"),
  cover = document.querySelector("#intro-cover");
const labels = {
  ru: {
    pageTitle: "Spaces Concept · Демонстрация",
    language: "Язык",
    cover: "Главная страница концепции Telegram",
    player: "Демонстрация выбранного сценария",
    previous: "Предыдущая запись",
    next: "Следующая запись",
    download: "Скачать фрагмент",
    prototype: "Открыть концепцию",
    browser: "Открыть в браузере ↗",
    episodes: "Записи по порядку",
    loading: "Загрузка…",
    error: "Не удалось загрузить демонстрацию. Обновите страницу.",
  },
  en: {
    pageTitle: "Spaces Concept · Walkthrough",
    language: "Language",
    cover: "Home screen of the Telegram concept",
    player: "Demo of the selected scenario",
    previous: "Previous clip",
    next: "Next clip",
    download: "Download clip",
    prototype: "Open the concept",
    browser: "Open in browser ↗",
    episodes: "Clips in order",
    loading: "Loading…",
    error: "Could not load the demo. Please refresh the page.",
  },
};
let clips = [],
  current = 0,
  loadFailed = false;
let language =
  new URL(location.href).searchParams.get("lang") === "en" ? "en" : "ru";
const duration = (seconds) =>
  Math.floor(Math.round(seconds) / 60) +
  ":" +
  String(Math.round(seconds) % 60).padStart(2, "0");
const textFor = (clip) => clip.translations?.[language] || clip;
const mediaFor = (clip) => clip.media?.[language] || clip;
function syncURL() {
  const url = new URL(location.href);
  if (language === "en") url.searchParams.set("lang", "en");
  else url.searchParams.delete("lang");
  if (clips.length) url.hash = clips[current].id;
  history.replaceState(null, "", url);
}
function renderCaption() {
  if (!clips.length) {
    document.querySelector("#title").textContent =
      labels[language][loadFailed ? "error" : "loading"];
    return;
  }
  const copy = textFor(clips[current]);
  document.querySelector("#title").textContent = copy.title;
  const description = document.querySelector("#description");
  description.replaceChildren();
  for (const paragraph of (copy.description || "").split(/\n\n/)) {
    const p = document.createElement("p");
    p.textContent = paragraph;
    description.append(p);
  }
}
function renderLanguage() {
  const copy = labels[language];
  document.documentElement.lang = language;
  document.title = copy.pageTitle;
  document.querySelector("#language-label").textContent = copy.language;
  for (const radio of document.querySelectorAll('[name="language"]'))
    radio.checked = radio.value === language;
  cover.alt = copy.cover;
  player.setAttribute("aria-label", copy.player);
  document.querySelector("#previous").setAttribute("aria-label", copy.previous);
  document.querySelector("#next").setAttribute("aria-label", copy.next);
  document.querySelector("#download").textContent = copy.download;
  document
    .querySelector(".prototype-links")
    .setAttribute("aria-label", copy.prototype);
  document.querySelector("#browser-link").textContent = copy.browser;
  document.querySelector("#browser-link").href =
    "https://tg.enodia.ru/" + (language === "en" ? "?lang=en" : "");
  list.setAttribute("aria-label", copy.episodes);
  for (const [i, button] of [...list.children].entries()) {
    button.querySelector(".name").textContent = textFor(clips[i]).title;
    button.querySelector(".duration").textContent =
      clips[i].type === "intro" ? "" : duration(mediaFor(clips[i]).duration);
  }
  renderCaption();
}
function select(index, play = false, progress = 0) {
  current = Math.max(0, Math.min(clips.length - 1, index));
  const clip = clips[current],
    media = mediaFor(clip),
    intro = clip.type === "intro";
  player.pause();
  player.hidden = intro;
  cover.hidden = !intro;
  document.querySelector(".controls").hidden = intro;
  player.onloadedmetadata = null;
  if (intro) {
    cover.src = media.poster;
    player.removeAttribute("src");
    player.load();
  } else {
    player.poster = media.poster;
    player.src = media.file;
    if (progress > 0)
      player.onloadedmetadata = () => {
        if (Number.isFinite(player.duration))
          player.currentTime = Math.min(
            progress * player.duration,
            Math.max(0, player.duration - 0.1),
          );
      };
  }
  renderCaption();
  const link = document.querySelector("#download");
  if (!intro) {
    link.href = media.file;
    link.download = media.file;
  }
  for (const [i, button] of [...list.children].entries())
    button.setAttribute("aria-current", String(i === current));
  const selected = list.children[current];
  if (selected) {
    const top = selected.offsetTop,
      bottom = top + selected.offsetHeight;
    if (top < list.scrollTop) list.scrollTop = top;
    else if (bottom > list.scrollTop + list.clientHeight)
      list.scrollTop = bottom - list.clientHeight;
  }
  document.querySelector("#previous").disabled = current === 0;
  document.querySelector("#next").disabled = current === clips.length - 1;
  if (play && !intro) player.play().catch(() => {});
  syncURL();
}
for (const radio of document.querySelectorAll('[name="language"]'))
  radio.addEventListener("change", () => {
    const playing = !player.paused,
      progress =
        Number.isFinite(player.duration) && player.duration > 0
          ? player.currentTime / player.duration
          : 0;
    language = radio.value;
    renderLanguage();
    if (clips.length) select(current, playing, progress);
    else syncURL();
  });
document.querySelector("#previous").onclick = () => select(current - 1, true);
document.querySelector("#next").onclick = () => select(current + 1, true);
renderLanguage();
fetch("clips.json?" + Date.now())
  .then((response) => {
    if (!response.ok) throw Error("Failed to load clips");
    return response.json();
  })
  .then((data) => {
    clips = data;
    for (const [i, clip] of clips.entries()) {
      const button = document.createElement("button");
      button.className = "episode";
      const number = document.createElement("span");
      number.className = "number";
      number.textContent =
        clip.type === "intro"
          ? ""
          : String(
              clips.slice(0, i + 1).filter((c) => c.type !== "intro").length,
            ).padStart(2, "0");
      const title = document.createElement("span");
      title.className = "name";
      title.textContent = textFor(clip).title;
      const time = document.createElement("span");
      time.className = "duration";
      time.textContent =
        clip.type === "intro" ? "" : duration(mediaFor(clip).duration);
      button.append(number, title, time);
      button.onclick = () => {
        select(i, true);
        if (innerWidth < 721)
          (clip.type === "intro"
            ? document.querySelector(".caption")
            : player
          ).scrollIntoView({
            block: clip.type === "intro" ? "start" : "center",
            behavior: "smooth",
          });
      };
      list.append(button);
    }
    const selected = clips.findIndex(
      (clip) => clip.id === location.hash.slice(1),
    );
    select(selected < 0 ? 0 : selected);
  })
  .catch(() => {
    loadFailed = true;
    renderCaption();
  });
