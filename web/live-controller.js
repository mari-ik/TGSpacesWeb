import { i18nText, i18nTemplate, withLanguage } from "./i18n.js?v=233";
import { icon, esc, btn } from "./ui-kit.js?v=233";
import { updatePoster } from "./publication-model.js?v=233";
import { choosePerspective } from "./publication-perspectives.js?v=233";

export function createLiveController(h) {
  const {
    ui,
    app,
    overlays,
    render,
    haptic,
    toast,
    persist,
    showEditor,
    showSheet,
  } = h;
  const win = h.window || window,
    doc = h.document || document;
  let shortObserver, shortGesture;
  const pendingPerspectiveVotes = new Set();
  function openPublication(id, step = 0) {
    const post = h.getPost(id);
    if (!h.canView(post)) {
      toast(i18nText("Публикация недоступна"));
      return;
    }
    ui.shortSteps[id] = Math.max(
      0,
      Math.min(post.short.slides.length - 1, step),
    );
    h.navigation.go("shorts", {
      shortActive: id,
      shortContext: id,
      shortImmersive: true,
    });
    win.history.replaceState(
      { ...win.history.state, publicationReader: true },
      "",
      win.location.href,
    );
  }
  function showPublicationStep(id, step) {
    if (ui.section !== "shorts") return openPublication(id, step);
    const post = h.getPost(id);
    if (!post) return;
    ui.shortSteps[id] = Math.max(
      0,
      Math.min(post.short.slides.length - 1, step),
    );
    updateShort(id);
  }
  function syncShortChrome(id) {
    const p = h.getPost(id);
    if (!p || !ui.shortImmersive) return;
    const source = app.querySelector(".short-fixed-source"),
      actions = app.querySelector(".short-fixed-actions");
    if (source) source.innerHTML = h.renderer.source(p);
    if (actions) actions.innerHTML = h.renderer.rail(p);
  }
  function enterShorts(id) {
    if (
      ui.section !== "shorts" ||
      ui.shortImmersive ||
      overlays.childElementCount
    )
      return;
    ui.shortActive = id || ui.shortActive || h.feed.posts()[0]?.id;
    win.history.replaceState(
      { app: true, shortPreview: true, route: h.navigation.snapshot() },
      "",
      win.location.href,
    );
    ui.shortImmersive = true;
    const url = new URL(win.location.href);
    url.searchParams.set("focus", "1");
    url.searchParams.set("short", ui.shortActive);
    url.searchParams.set("step", h.feed.step(h.getPost(ui.shortActive)));
    win.history.pushState(
      { app: true, shortImmersive: true, route: h.navigation.snapshot() },
      "",
      url,
    );
    render(false);
    haptic();
  }
  function exitShorts() {
    if (!ui.shortImmersive) {
      h.navigation.back();
      return;
    }
    if (
      win.history.state?.shortImmersive ||
      win.history.state?.publicationReader
    ) {
      win.history.back();
      return;
    }
    ui.shortImmersive = false;
    h.navigation.sync();
    render(false);
  }
  function refreshPerspectiveVote(p) {
    for (const button of doc.querySelectorAll(
      `[data-action="perspective-vote"][data-id="${win.CSS.escape(p.id)}"]`,
    )) {
      const ballot = button.closest(".perspective-ballot");
      const template = doc.createElement("template");
      template.innerHTML = h.renderer.voteControl(
        p,
        Number(button.dataset.side) + 1,
      );
      const replacement = template.content.firstElementChild,
        nextButton = replacement.querySelector("button");
      button.innerHTML = nextButton.innerHTML;
      for (const attribute of ["aria-pressed", "aria-disabled"])
        button.setAttribute(attribute, nextButton.getAttribute(attribute));
      ballot.querySelector(".perspective-result").innerHTML =
        replacement.querySelector(".perspective-result").innerHTML;
    }
  }
  function setupShortFeed(restore = true) {
    shortObserver?.disconnect();
    const feed = app.querySelector(".short-feed");
    if (!feed) return;
    const target =
      feed.querySelector(
        `[data-short="${win.CSS.escape(ui.shortActive || "")}"]`,
      ) || feed.firstElementChild;
    if (restore && target)
      feed.scrollTo({ top: target.offsetTop, behavior: "instant" });
    shortObserver = new win.IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) {
            const id = entry.target.dataset.short;
            if (ui.shortActive !== id) {
              ui.shortActive = id;
              syncShortChrome(id);
            }
          }
      },
      { root: feed, threshold: 0.6 },
    );
    for (const article of feed.children) shortObserver.observe(article);
  }
  function updateShort(id) {
    const article = app.querySelector(`[data-short="${win.CSS.escape(id)}"]`),
      p = h.getPost(id);
    if (!article || !p) return;
    ui.shortActive = id;
    article.outerHTML = h.renderer.card(p);
    setupShortFeed(false);
    syncShortChrome(id);
  }
  function moveShort(id, delta) {
    const p = h.getPost(id);
    if (!p?.short) return;
    ui.shortSteps[id] = Math.max(
      0,
      Math.min(p.short.slides.length - 1, h.feed.step(p) + delta),
    );
    updateShort(id);
    haptic();
  }
  function nextShort(id, direction = 1) {
    const feed = app.querySelector(".short-feed"),
      cards = [...(feed?.children || [])],
      index = cards.findIndex((c) => c.dataset.short === id),
      next =
        cards[index + direction] ||
        cards[direction === 1 ? 0 : cards.length - 1];
    if (next) feed.scrollTo({ top: next.offsetTop, behavior: "smooth" });
  }
  function shortUrl(id) {
    const url = withLanguage(new URL(win.location.origin));
    url.searchParams.set("view", "shorts");
    url.searchParams.set("short", id);
    url.searchParams.set("step", h.feed.step(h.getPost(id)));
    return url.href;
  }

  function readSerialChapter(p, step) {
    if (!h.canView(p) || p.short.format !== "serial") return;
    const slide = p.short.slides[step];
    if (!slide) return;
    if (ui.section === "shorts") {
      ui.shortSteps[p.id] = step;
      updateShort(p.id);
    }
    showEditor(
      p.short.title,
      `<article class="short-reader serial-reader"><p class="short-reader-meta">${esc(slide.label)} · ${esc(slide.readingTime || "")}</p><h2>${esc(slide.title)}</h2>${(
        slide.detail || slide.body
      )
        .split("\n\n")
        .map((text) => `<p>${esc(text)}</p>`)
        .join("")}</article>`,
    );
    const back = overlays.querySelector(".editor-header button");
    back.innerHTML = icon("back");
    back.setAttribute("aria-label", i18nText("Вернуться к слайду"));
    overlays.querySelector(".editor-panel").scrollTop = 0;
  }
  function readShort(p) {
    if (p.short.format === "serial")
      return readSerialChapter(p, h.feed.step(p));
    const cover =
      p.short.cover || (p.short.format === "update" ? updatePoster : "");
    showSheet(
      p.short.title,
      `<article class="short-reader">${cover ? i18nTemplate`<img src="${esc(cover)}" alt="Обложка">` : ""}<p class="short-reader-meta">${esc(p.short.type)} · ${esc(p.short.format === "update" ? "Telegram" : h.person(p.author, p.roleId).name)}</p>${p.event ? h.eventDetails(p) : ""}${p.short.slides.map((s) => `<section><h3>${esc(s.title)}</h3>${s.detail || s.body ? `<p>${esc(s.detail || s.body)}</p>` : ""}${s.quote && !s.detail ? `<blockquote>${esc(s.quote)}</blockquote>` : ""}${s.items && !s.detail ? `<ul>${s.items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}${(s.views || []).map((v) => `<p><b>${esc(v.title)}</b> — ${esc(v.argument || v.summary)}</p>`).join("")}${(s.points || s.steps || s.books || s.choices || []).map((x) => `<p><b>${esc(x.label || x.number || x.title || x.text)}</b>${x.label || x.number ? ": " + esc(x.text) : x.meta ? " — " + esc(x.meta) : x.detail ? " — " + esc(x.detail) : ""}</p>`).join("")}${h.renderer.sources(s.sources)}</section>`).join("")}${btn(i18nText("Обсудить"), "comments", "chat", "button-block", { id: p.id })}</article>`,
    );
  }
  async function votePerspective(el) {
    const p = h.getPost(el.dataset.id);
    if (!h.canView(p) || pendingPerspectiveVotes.has(p.id)) return;
    const before = {
      counts: [...(p.short.perspectiveVotes || [0, 0])],
      choice: p.short.perspectiveVote,
    };
    if (!choosePerspective(p.short, Number(el.dataset.side))) return;
    pendingPerspectiveVotes.add(p.id);
    refreshPerspectiveVote(p);
    try {
      await persist();
    } catch (error) {
      p.short.perspectiveVotes = before.counts;
      if (before.choice === undefined) delete p.short.perspectiveVote;
      else p.short.perspectiveVote = before.choice;
      throw error;
    } finally {
      pendingPerspectiveVotes.delete(p.id);
      refreshPerspectiveVote(p);
    }
  }
  function onPointerdown(event) {
    if (!event.isPrimary || event.button !== 0) return;
    const article = event.target.closest(".short-card");
    shortGesture =
      article &&
      !event.target.closest(
        "button,a,input,textarea,select,summary,.short-chapters",
      )
        ? {
            id: article.dataset.short,
            pointerId: event.pointerId,
            x: event.clientX,
            y: event.clientY,
          }
        : null;
    if (shortGesture) article.setPointerCapture(event.pointerId);
  }
  function onPointerup(event) {
    if (!shortGesture || shortGesture.pointerId !== event.pointerId) return;
    const start = shortGesture;
    shortGesture = null;
    const dx = event.clientX - start.x,
      dy = event.clientY - start.y;
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8)
      ui.shortSuppressClick = Date.now() + 400;
    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.4)
      moveShort(start.id, dx < 0 ? 1 : -1);
  }
  function onPointercancel(event) {
    if (shortGesture?.pointerId !== event.pointerId) return;
    ui.shortSuppressClick = Date.now() + 400;
    shortGesture = null;
  }
  function onClick(event) {
    const article = event.target.closest(".short-card");
    if (
      article &&
      !event.target.closest("button,a,input,textarea,summary") &&
      Date.now() > (ui.shortSuppressClick || 0)
    )
      enterShorts(article.dataset.short);
  }
  function onKeydown(event) {
    if (
      ui.section !== "shorts" ||
      overlays.children.length ||
      event.target.matches("input,textarea,select,summary")
    )
      return;
    const id =
      event.target.closest(".short-card")?.dataset.short ||
      ui.shortActive ||
      h.feed.posts()[0]?.id;
    if (!id) return;
    if (
      ["Enter", " "].includes(event.key) &&
      event.target.matches(".short-card")
    ) {
      event.preventDefault();
      enterShorts(id);
      return;
    }
    if (
      ["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp"].includes(event.key)
    ) {
      event.preventDefault();
      if (event.key === "ArrowLeft" || event.key === "ArrowRight")
        moveShort(id, event.key === "ArrowRight" ? 1 : -1);
      else nextShort(id, event.key === "ArrowDown" ? 1 : -1);
    }
  }
  const handlers = {
    pointerdown: onPointerdown,
    pointerup: onPointerup,
    pointercancel: onPointercancel,
    click: onClick,
    keydown: onKeydown,
  };
  for (const [event, handler] of Object.entries(handlers))
    doc.addEventListener(event, handler);
  return {
    open: openPublication,
    showStep: showPublicationStep,
    enter: enterShorts,
    exit: exitShorts,
    setupFeed: setupShortFeed,
    update: updateShort,
    url: shortUrl,
    read: readShort,
    readSerial: readSerialChapter,
    votePerspective,
    votePending: (id) => pendingPerspectiveVotes.has(id),
    destroy() {
      shortObserver?.disconnect();
      for (const [event, handler] of Object.entries(handlers))
        doc.removeEventListener(event, handler);
    },
  };
}
