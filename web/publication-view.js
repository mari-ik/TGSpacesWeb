import { i18nText, i18nTemplate, i18nLocale } from "./i18n.js?v=233";
import {
  icon,
  esc,
  ibtn,
  headerMenuButton,
  avatar,
  empty,
} from "./ui-kit.js?v=233";
import {
  shortFormats,
  shortFormat,
  shortCount,
} from "./publication-model.js?v=233";
import { perspectiveResults } from "./publication-perspectives.js?v=233";

export function createPublicationRenderer(h) {
  const { getState: state, ui, sectionHeader } = h;
  function renderShorts() {
    h.syncViewport();
    const posts = h.posts(),
      p = posts.find((p) => p.id === ui.shortActive) || posts[0];
    if (p) ui.shortActive = p.id;
    if (!posts.length)
      return `<main class="page shorts-page">${sectionHeader(i18nText("Публикация"), ibtn("back", i18nText("Назад"), "short-exit"))}<section class="content">${empty(i18nText("Публикация недоступна"), i18nText("Она удалена или доступ ограничен."), "lock")}</section></main>`;
    if (ui.shortImmersive)
      return `<main class="page shorts-page is-immersive"><div class="short-reader-frame">${ibtn("back", i18nText("Вернуться к ленте"), "short-exit", {}, "short-exit glass")}<div class="short-fixed-source">${p ? shortSource(p) : ""}</div><section id="dashboard-content">${shortFeedView()}</section><div class="short-fixed-actions">${p ? shortActionRail(p) : ""}</div></div></main>`;
    return `<main class="page shorts-page">${sectionHeader("Live", ibtn("plus", i18nText("Создать публикацию"), "new-short") + headerMenuButton(i18nText("Меню Live"), "shorts-menu"))}<section id="dashboard-content">${shortFeedView()}</section></main>`;
  }
  function shortSource(p) {
    const system = p.short.format === "update",
      space = p.author?.startsWith("hub:")
        ? state().spaces.find((s) => s.id === p.author.slice(4))
        : null,
      author = h.person(p.author, p.roleId);
    const mark = system
      ? '<img class="publisher-mark" src="assets/telegram-mark.svg" alt="">'
      : space
        ? h.spaceMark(space)
        : avatar(author);
    const name = system ? "Telegram" : space?.name || author.name,
      caption = system
        ? i18nText("Обновления")
        : space
          ? space.members + i18nText(" участников")
          : p.time;
    const label = `${mark}<span><strong>${esc(name)}${system ? icon("check") : ""}</strong>${ui.shortImmersive ? "" : `<small>${esc(caption)}</small>`}</span>`;
    return `<header class="short-source ${system ? "update-publisher" : ""}">${system ? `<span class="card-link">${label}</span>` : i18nTemplate`<button class="card-link" data-action="short-author" data-id="${esc(p.id)}" aria-label="Открыть ${space ? i18nText("пространство") : i18nText("профиль")}: ${esc(name)}">${label}</button>`}${ui.shortImmersive ? "" : ibtn("more", i18nText("Меню публикации"), "short-menu", { id: p.id })}</header>`;
  }
  function publicationThumbnail(src) {
    return src
      ? `<img src="${esc(src)}" alt="" loading="lazy">`
      : `<i class="publication-placeholder" aria-hidden="true">${icon("note")}</i>`;
  }
  function shortChapters(p) {
    if (p.short.format === "update") return tutorialChapters(p);
    if (p.short.slides.length < 2) return "";
    const step = h.step(p);
    if (["perspectives", "collection", "guide"].includes(p.short.format))
      return i18nTemplate`<nav class="short-chapters short-pagination" aria-label="Слайды публикации">${p.short.slides.map((slide, i) => `<button type="button" data-action="short-step" data-id="${esc(p.id)}" data-step="${i}" aria-label="${esc(i + 1 + ": " + slide.title)}" aria-pressed="${i === step}"></button>`).join("")}</nav>`;
    return `<nav class="short-chapters" aria-label="${p.short.format === "serial" ? i18nText("Эпизоды") : i18nText("Слайды публикации")}">${p.short.slides.map((slide, i) => `<button data-action="short-step" data-id="${esc(p.id)}" data-step="${i}" aria-label="${esc(slide.label || i18nText("Слайд ") + (i + 1))}" aria-pressed="${i === step}">${publicationThumbnail(slide.cover || p.short.cover)}</button>`).join("")}</nav>`;
  }

  function shortFooter(p) {
    if (p.short.format === "collection" && h.step(p) === 0) return "";
    return p.short.slides.length > 1
      ? `<footer class="short-footer">${shortChapters(p)}</footer>`
      : "";
  }
  function tutorialChapters(p) {
    const step = h.step(p);
    return i18nTemplate`<nav class="short-chapters tutorial-chapters" aria-label="Знакомство с форматами">${p.short.slides.map((slide, i) => `<button data-action="short-step" data-id="${esc(p.id)}" data-step="${i}" aria-label="${esc(slide.label)}" aria-pressed="${i === step}"><img src="${esc(slide.cover.replace(".webp", "-thumb.webp"))}" alt="" loading="lazy"></button>`).join("")}</nav>`;
  }
  function updateShortCard(p) {
    const step = h.step(p),
      slide = p.short.slides[step],
      opening = step === 0,
      spec = shortFormats.find((f) => f[0] === slide.format);
    return i18nTemplate`<article class="short-card short-update poster-update" data-short="${esc(p.id)}" data-format="update" data-opening="${opening}" tabindex="0" aria-label="Новые форматы публикаций: обучающее обновление"><div class="short-paper"><div class="update-poster-art"><img src="${esc(slide.cover)}" alt="${esc(opening ? i18nText("Девять интерфейсов новых форматов публикаций") : i18nText("Рекламный мокап интерфейса: ") + slide.label)}" loading="${opening ? "eager" : "lazy"}"></div>${ui.shortImmersive ? "" : shortSource(p)}<div class="update-poster-copy" data-short-id="${esc(p.id)}"><span class="poster-update-kicker">${icon(opening ? "send" : spec?.[2] || "note")}${opening ? i18nText("Обновление Telegram") : esc(slide.label)}</span><h2>${opening ? i18nText("<strong>9 новых</strong><br>форматов в ленте") : esc(slide.title)}</h2><p>${esc(slide.body)}</p>${opening ? i18nText("<small>Для каждой идеи — свой.<br>Листайте, чтобы найти ваш.</small>") : `<small>${esc(slide.usage)}</small>`}</div>${ui.shortImmersive ? "" : shortActionRail(p)}${shortFooter(p)}</div></article>`;
  }

  function publicationList(items, style = "checks") {
    const letters = i18nText("АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЩЭЮЯ");
    return `<ol class="publication-list" data-list-style="${esc(style)}">${items.map((item, i) => `<li><span class="list-mark" aria-hidden="true">${style === "numbers" ? i + 1 + "." : style === "letters" ? (letters[i] || String(i + 1)) + "." : style === "checks" ? icon("check") : "•"}</span><span>${esc(item)}</span></li>`).join("")}</ol>`;
  }
  function perspectiveVoteControl(p, index) {
    const result = perspectiveResults(p.short),
      side = index - 1,
      selected = result.choice === side;
    return `<div class="perspective-ballot"><button type="button" class="perspective-vote" data-action="perspective-vote" data-id="${esc(p.id)}" data-side="${side}" aria-pressed="${selected}" aria-disabled="${h.votePending(p.id)}"><i class="perspective-radio" aria-hidden="true">${selected ? icon("check") : ""}</i><span>${selected ? i18nText("Ваш выбор") : i18nText("Мне ближе этот взгляд")}</span></button><span class="perspective-result" aria-live="polite">${result.choice !== null ? `${result.percentages[side]}%` : ""}</span></div>`;
  }
  function publicationSources(sources = []) {
    const links = sources.flatMap((source) => {
      try {
        const url = new URL(source.url);
        return ["https:", "http:"].includes(url.protocol)
          ? [
              `<a href="${esc(url.href)}" target="_blank" rel="noopener noreferrer">${esc(source.title)}</a>`,
            ]
          : [];
      } catch {
        return [];
      }
    });
    return links.length
      ? i18nTemplate`<details class="publication-sources"><summary>Источники</summary>${links.join("")}</details>`
      : "";
  }
  function publicationHeading(post, title, preview) {
    return preview
      ? `<button class="publication-title" data-action="open-publication" data-id="${esc(post.id)}">${esc(title)}</button>`
      : esc(title);
  }
  function eventShortContent(p, slide, preview = false) {
    const event = p.event || {},
      date = new Date(event.date),
      valid = Number.isFinite(date.getTime());
    const day = valid
        ? date.toLocaleDateString(i18nLocale, { day: "numeric", month: "long" })
        : event.date || "",
      weekday = valid
        ? date.toLocaleDateString(i18nLocale, { weekday: "long" })
        : "",
      time = valid
        ? date.toLocaleTimeString(i18nLocale, {
            hour: "2-digit",
            minute: "2-digit",
          })
        : "";
    let url = "";
    try {
      const parsed = new URL(event.location);
      if (["https:", "http:"].includes(parsed.protocol)) url = parsed.href;
    } catch {}
    const zone =
      event.timeZone === "Europe/Moscow"
        ? i18nText("мск")
        : event.timeZone || "";
    return i18nTemplate`<div class="short-step-content event-poster-content"><div class="short-format">${icon("calendar")}Афиша</div><h2>${publicationHeading(p, slide.title, preview)}</h2>${slide.subtitle ? `<p class="event-lineup">${esc(slide.subtitle)}</p>` : ""}<time class="event-when" datetime="${esc(event.date || "")}"><span><strong>${esc(day)}</strong><small>${esc(weekday)}</small></span><span><strong>${esc(time)}</strong><small>${esc(zone)}</small></span></time>${event.location ? `<div class="event-place">${icon("pin")}${url ? i18nTemplate`<a href="${esc(url)}" data-action="external" data-url="${esc(url)}" target="_blank" rel="noopener noreferrer">Онлайн · подключиться</a>` : `<span>${esc(event.location)}</span>`}</div>` : ""}${slide.body ? `<p class="short-prose">${esc(slide.body)}</p>` : ""}${p.event ? `<button class="event-ticket" data-action="hub-rsvp" data-id="${esc(p.id)}" aria-pressed="${!!event.attending}">${icon(event.attending ? "check" : "plus")}${event.attending ? i18nText("Вы идёте") : i18nText("Я пойду")}</button>` : ""}</div>`;
  }
  function shortSlide(p, index = h.step(p), preview = false) {
    const sl = p.short.slides[index],
      selected = p.short.answers?.[index],
      format = p.short.format;
    if (format === "event") return eventShortContent(p, sl, preview);
    if (format === "collection" && index > 0) {
      const book = p.short.slides[0].books?.[index - 1],
        meta = book?.meta || "",
        description =
          book?.description ||
          book?.detail ||
          (meta && sl.body?.startsWith(meta)
            ? sl.body.slice(meta.length).trim()
            : sl.body || "");
      return i18nTemplate`<div class="short-step-content"><div class="collection-detail-header">${sl.cover ? i18nTemplate`<img class="collection-detail-cover" src="${esc(sl.cover)}" alt="Обложка книги ${esc(sl.title)}">` : ""}<div><div class="short-format">${icon("bookmark")}Подборка</div><h2>${esc(sl.title)}</h2>${meta ? `<p class="collection-detail-meta">${esc(meta)}</p>` : ""}</div></div>${description ? `<p class="short-prose">${esc(description)}</p>` : ""}</div>`;
    }
    if (
      format === "thought" ||
      (format === "record" && p.short.presentation === "quote")
    )
      return `<div class="short-step-content thought-content"><div class="short-format">${icon("sparkle")}${format === "record" ? i18nText("Цитата") : i18nText("Мысль")}</div><figure class="thought-quote"><blockquote><h2>${publicationHeading(p, sl.title || sl.body, preview)}</h2></blockquote>${sl.title && sl.body ? `<p class="short-prose">${esc(sl.body)}</p>` : ""}${sl.quote ? `<p class="thought-afterword">${esc(sl.quote)}</p>` : ""}</figure></div>`;
    if (format === "record")
      return `<div class="short-step-content record-content">${sl.title ? `<h2>${publicationHeading(p, sl.title, preview)}</h2>` : preview ? i18nTemplate`<button class="record-open" data-action="open-publication" data-id="${esc(p.id)}" aria-label="Открыть публикацию">${icon("note")}Запись</button>` : ""}${sl.body ? `<p class="short-prose">${esc(sl.body)}</p>` : ""}${!preview && p.images?.length > 1 ? `<div class="record-attachments">${p.images.map((src) => i18nTemplate`<button data-action="photo" data-src="${esc(src)}" aria-label="Открыть фотографию"><img src="${esc(src)}" alt=""></button>`).join("")}</div>` : ""}</div>`;
    let body = sl.body ? `<p class="short-prose">${esc(sl.body)}</p>` : "";
    if (sl.quote && format !== "perspectives")
      body += `<blockquote>${esc(sl.quote)}</blockquote>`;
    if (sl.sections?.length)
      body += `<div class="perspective-article">${sl.sections.map((section) => `<section><h3>${esc(section.title)}</h3><p>${esc(section.text)}</p></section>`).join("")}</div>`;
    if (sl.items && !sl.sections?.length)
      body += publicationList(
        sl.items,
        format === "perspectives" ? "bullets" : p.short.listStyle || "checks",
      );
    if (sl.dialogue)
      body += `<div class="short-dialogue">${sl.dialogue.map(([name, text]) => `<p><span>${esc(name)}</span>${esc(text)}</p>`).join("")}</div>`;
    if (sl.points)
      body += `<div class="short-points">${sl.points.map((point) => `<div>${icon(point.icon)}<p><b>${esc(point.label)}:</b> ${esc(point.text)}</p></div>`).join("")}</div>`;
    if (sl.steps)
      body += publicationList(
        sl.steps.map((x) => x.number + " — " + x.text),
        "bullets",
      );
    if (sl.books)
      body += `<div class="short-books">${sl.books.map((book, i) => `<button data-action="short-collection-item" data-id="${esc(p.id)}" data-step="${i + 1}">${publicationThumbnail(book.image || p.short.cover)}<span><strong>${esc(book.title)}</strong><small>${esc(book.meta || "")}</small></span>${icon("arrow")}</button>`).join("")}</div>`;
    if (format === "perspectives") {
      if (sl.argument) body += `<p class="short-prose">${esc(sl.argument)}</p>`;
      if (sl.quote && !sl.sections?.length)
        body += `<p class="perspective-takeaway">${esc(sl.quote)}</p>`;
      if (index > 0) body += perspectiveVoteControl(p, index);
      else
        body += i18nTemplate`<p class="perspective-hint">Два мнения. Какое ближе вам?</p>`;
    } else if (sl.choices) {
      const total = sl.choices.reduce((n, c) => n + (c.votes || 0), 0);
      body += i18nTemplate`<div class="short-choices">${sl.choices
        .map((choice, i) => {
          const percent = total
            ? Math.round(((choice.votes || 0) / total) * 100)
            : 0;
          return `<button data-action="short-choice" data-id="${esc(p.id)}" data-step="${index}" data-choice="${i}" aria-pressed="${selected === i}" style="--vote:${percent}%"><strong>${esc(choice.text)}</strong><span class="vote-count">${percent}% ${selected === i ? icon("check") : ""}</span></button>`;
        })
        .join(
          "",
        )}</div><p class="short-voters">${(p.short.votes || 0).toLocaleString(i18nLocale)} голосов${selected !== undefined ? i18nText(" · ваш учтён") : ""}</p>`;
    }
    if (format === "serial")
      body += i18nTemplate`<button class="serial-read button" data-action="serial-read" data-id="${esc(p.id)}" data-step="${index}">${icon("note")}Читать полностью</button>`;
    if (format === "guide" && index === 0)
      body += `<div class="guide-outline">${p.short.slides
        .slice(1)
        .map(
          (item, i) =>
            `<button data-action="short-step" data-id="${esc(p.id)}" data-step="${i + 1}"><b>${i + 1}</b><span>${esc(item.title)}</span></button>`,
        )
        .join("")}</div>`;
    if (preview) body += publicationSources(sl.sources);
    const heading =
      format === "guide" && index > 0 ? index + ". " + sl.title : sl.title;
    return `<div class="short-step-content"><div class="short-format">${icon(shortFormat(p)?.[2] || "note")}${esc(format === "perspectives" && index > 0 ? (index === 1 ? i18nText("Первый взгляд") : i18nText("Второй взгляд")) : shortFormat(p)?.[1] || i18nText("Лонгрид"))}${p.short.duration ? `<span>· ${esc(p.short.duration)}</span>` : ""}</div>${format === "serial" ? `<p class="serial-series-name">${esc(p.short.title)}</p>` : ""}<h2>${publicationHeading(p, heading, preview)}</h2>${format === "serial" ? i18nTemplate`<p class="serial-chapter-meta">Глава ${index + 1} из ${p.short.slides.length}${sl.readingTime ? ` · ${esc(sl.readingTime)}` : ""}</p>` : ""}${body}</div>`;
  }
  function shortActionRail(p) {
    const saved = state().bookmarks.includes(p.id);
    return i18nTemplate`<aside class="short-actions" aria-label="Действия с публикацией"><button data-action="like" data-id="${esc(p.id)}" aria-label="Нравится" aria-pressed="${!!p.liked}"><span>${icon("heart")}</span><small>${shortCount(p.likes)}</small></button><button data-action="comments" data-id="${esc(p.id)}" aria-label="Перейти к обсуждению"><span>${icon("chat")}</span><small>${shortCount(p.comments.length)}</small></button><button data-action="short-share" data-id="${esc(p.id)}" aria-label="Переслать публикацию"><span>${icon("forward")}</span></button><button data-action="bookmark" data-id="${esc(p.id)}" aria-label="${saved ? i18nText("Выбрать список для сохранённой публикации") : i18nText("Сохранить публикацию")}" aria-pressed="${saved}"><span>${icon("bookmark")}</span></button></aside>`;
  }
  function shortCard(p, active = ui.shortActive) {
    if (p.short.format === "update") return updateShortCard(p);
    if (p.short.format === "perspectives") return perspectiveCard(p, active);
    const step = h.step(p),
      format = p.short.format,
      cover =
        format === "collection" && step > 0
          ? p.short.cover
          : p.short.slides[step].cover || p.short.cover,
      reading = format === "longread" && step > 0,
      content = shortSlide(p),
      footer = shortFooter(p);
    const frost =
      cover && !(format === "collection" && step === 0)
        ? '<div class="short-frost" aria-hidden="true"></div>'
        : "";
    return `<article class="short-card caption-card" data-short="${esc(p.id)}" data-format="${esc(format)}" data-presentation="${esc(p.short.presentation || "plain")}" data-opening="${step === 0}" tabindex="0" aria-label="${esc(p.short.title)}"><div class="short-paper"><div class="short-art">${cover ? i18nTemplate`<img class="short-cover" decoding="async" src="${esc(cover)}" alt="Обложка: ${esc(p.short.title)}" loading="${p.id === active ? "eager" : "lazy"}">` : ""}</div>${ui.shortImmersive ? "" : shortSource(p)}<div class="short-stage" data-short-id="${esc(p.id)}"><div class="short-caption${reading ? " short-reading" : ""}">${frost}${content}${format === "collection" ? "" : footer}</div></div>${format === "collection" ? footer : ""}${ui.shortImmersive ? "" : shortActionRail(p)}</div></article>`;
  }
  function perspectiveCard(p, active = ui.shortActive) {
    const step = h.step(p),
      cover = step === 0 ? p.short.cover : "";
    return `<article class="short-card perspective-card" data-short="${esc(p.id)}" data-format="perspectives" data-opening="${step === 0}" data-tone="${step === 0 ? "question" : step === 1 ? "first" : "second"}" tabindex="0" aria-label="${esc(p.short.title)}"><div class="short-paper">${cover ? `<div class="short-art"><img class="perspective-illustration" decoding="async" src="${esc(cover)}" alt="${esc(p.short.title)}" loading="${p.id === active ? "eager" : "lazy"}"></div>` : ""}${ui.shortImmersive ? "" : shortSource(p)}<div class="short-stage perspective-stage" data-short-id="${esc(p.id)}"><div class="perspective-copy">${shortSlide(p)}</div></div><footer class="short-footer perspective-footer">${shortChapters(p)}</footer>${ui.shortImmersive ? "" : shortActionRail(p)}</div></article>`;
  }
  function shortFeedView() {
    const posts = h.posts(),
      active = ui.shortActive || posts[0]?.id;
    return i18nTemplate`<div class="short-feed" role="feed" aria-label="Лента коротких историй" tabindex="0">${posts.map((p) => shortCard(p, active)).join("")}</div>`;
  }
  function postCard(post) {
    if (!h.canView(post)) return "";
    const author = h.person(post.author, post.roleId),
      space = post.author?.startsWith("hub:")
        ? state().spaces.find((s) => s.id === post.spaceId)
        : null,
      saved = state().bookmarks.includes(post.id),
      format = post.short?.format;
    const photos = post.images?.length
      ? `<div class="post-media ${post.images.length > 1 ? "multiple" : ""}">${post.images.map((src) => i18nTemplate`<button data-action="photo" data-src="${esc(src)}" aria-label="Открыть фотографию"><img src="${esc(src)}" alt="Фотография к публикации" loading="lazy"></button>`).join("")}</div>`
      : "";
    const body = format
      ? `<div class="post-publication" data-format="${esc(format)}" data-presentation="${esc(post.short.presentation || "plain")}" data-action="open-publication" data-id="${esc(post.id)}">${format !== "record" && format !== "thought" && post.short.cover ? i18nTemplate`<button class="publication-cover" data-action="open-publication" data-id="${esc(post.id)}" aria-label="Открыть публикацию"><img src="${esc(post.short.cover)}" alt="" loading="lazy"></button>` : ""}${shortSlide(post, 0, true)}${["record", "thought"].includes(format) ? photos : ""}</div>`
      : `<p class="post-text">${esc(post.text)}</p>${photos}`;
    return i18nTemplate`<article class="card post glass-panel" data-post="${esc(post.id)}"><div class="row">${space ? h.spaceMark(space) : avatar(author)}<div class="grow"><h3>${esc(author.name)}${space || (post.roleId && post.roleId !== "personal") ? "" : h.giftStatus(post.author, { interactive: false })}</h3><small class="muted">${esc(post.time)}${h.audience(post) === "private" ? i18nText(" · Только я") : h.audience(post) === "members" ? i18nText(" · Участникам") : ""}</small></div>${ibtn("more", i18nText("Действия с публикацией"), "post-menu", { id: post.id })}</div>${body}<div class="post-footer"><button class="pill" data-action="like" data-id="${esc(post.id)}" aria-label="Нравится" aria-pressed="${!!post.liked}">${icon("heart")}<span>${post.likes}</span></button><button class="pill" data-action="comments" data-id="${esc(post.id)}" aria-label="Комментарии">${icon("chat")}<span>${post.comments.length}</span></button><button class="pill" data-action="bookmark" data-id="${esc(post.id)}" aria-label="${saved ? i18nText("Выбрать список для сохранённой публикации") : i18nText("Сохранить публикацию")}" aria-pressed="${saved}">${icon("bookmark")}</button><button class="pill" data-action="share-post" data-id="${esc(post.id)}" aria-label="Переслать публикацию">${icon("forward")}</button><span class="post-views">${icon("eye")}${esc(post.views || "1")}</span></div></article>`;
  }
  return {
    view: renderShorts,
    slide: shortSlide,
    card: shortCard,
    source: shortSource,
    rail: shortActionRail,
    feed: shortFeedView,
    voteControl: perspectiveVoteControl,
    sources: publicationSources,
    postCard,
  };
}
