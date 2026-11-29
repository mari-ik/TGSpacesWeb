import { i18nText, i18nLocale } from "./i18n.js?v=233";
import { initializePerspectives } from "./publication-perspectives.js?v=233";

export const updatePoster = "assets/shorts/update-posters/title.webp";
export const shortFormats = [
  [
    "longread",
    i18nText("Лонгрид"),
    "note",
    i18nText("Один материал, несколько страниц"),
    "worlds",
  ],
  [
    "checklist",
    i18nText("Чек-лист"),
    "check",
    i18nText("Всё важное в одном списке с галочками"),
    "china",
  ],
  [
    "poll",
    i18nText("Опрос"),
    "list",
    i18nText("Один голос и общие результаты"),
    "library",
  ],
  [
    "perspectives",
    i18nText("Два взгляда"),
    "compass",
    i18nText("Тема, два взгляда и выбор читателя"),
    "ai-debate",
  ],
  [
    "serial",
    i18nText("Сериал"),
    "layers",
    i18nText("Отдельные эпизоды одной истории"),
    "serial",
  ],
  [
    "collection",
    i18nText("Подборка"),
    "bookmark",
    i18nText("Обзор и страница каждого элемента"),
    "books",
  ],
  [
    "thought",
    i18nText("Мысль"),
    "sparkle",
    i18nText("Одна законченная страница"),
    "focus",
  ],
  [
    "guide",
    i18nText("Гайд"),
    "compass",
    i18nText("Маршрут из последовательных шагов"),
    "worlds",
  ],
  [
    "event",
    i18nText("Мероприятие"),
    "calendar",
    i18nText("Дата, время, место и описание встречи"),
    "friday-dj-night",
  ],
];

export const publicationFormats = [
  ["record", i18nText("Запись"), "note", i18nText("Текст и фотографии"), ""],
  ...shortFormats.filter((f) => f[0] !== "thought"),
];
export const shortFormat = (p) =>
  [...publicationFormats, shortFormats.find((f) => f[0] === "thought")].find(
    (f) => f[0] === p.short.format,
  );
export const shortCount = (n) =>
  n >= 1000
    ? (n / 1000).toLocaleString(i18nLocale, { maximumFractionDigits: 1 }) + "K"
    : String(n);

export function createPublicationFeed(h) {
  const { getState: state, ui } = h;
  function initializeShorts() {
    h.initializeEvents();
    for (const [order, kit] of h.getKits().entries()) {
      const existing = h.getPost(kit.id),
        revision = kit.contentRevision || 4;
      if (existing) {
        if (kit.id === "read-lake-weekend" && existing.short?.order === -999999)
          existing.short.order = kit.order;
        if (
          kit.format === "update" ||
          ((kit.contentRevision ||
            [
              "read-china",
              "read-dragons",
              "read-books",
              "read-focus",
              "read-chess",
              "read-guide",
              "read-event",
              "read-serial",
            ].includes(kit.id)) &&
            existing.short.contentRevision !== revision)
        ) {
          if (
            existing.images?.length === 1 &&
            existing.images[0] === existing.short.cover
          )
            existing.images = kit.cover ? [kit.cover] : [];
          const ballot = existing.short.perspectiveVotes
            ? {
                perspectiveVotes: existing.short.perspectiveVotes,
                perspectiveVote: existing.short.perspectiveVote,
              }
            : {};
          existing.short = {
            ...existing.short,
            ...structuredClone(kit),
            ...ballot,
            contentRevision: revision,
            ...(kit.format === "update" ? { cover: updatePoster } : {}),
          };
          existing.text = kit.article.join("\n\n");
          if (kit.event) {
            existing.event = {
              ...structuredClone(kit.event),
              attending: !!existing.event?.attending,
            };
            existing.images = [kit.cover];
          }
        }
        continue;
      }
      const post = {
        id: kit.id,
        author: kit.format === "update" ? "telegram" : "hub:" + kit.spaceId,
        roleId: "personal",
        time: kit.format === "update" ? i18nText("Новое") : i18nText("Сегодня"),
        text: kit.article.join("\n\n"),
        images: kit.cover ? [kit.cover] : [],
        likes: kit.likes ?? (kit.format === "update" ? 0 : 2900),
        comments: [],
        short: {
          ...structuredClone(kit),
          contentRevision: revision,
          order: kit.format === "update" ? -1000000 : (kit.order ?? order),
        },
      };
      if (kit.event) post.event = structuredClone(kit.event);
      if (kit.format === "update") {
        post.short.cover = updatePoster;
        state().posts.push(post);
        continue;
      }
      const space = state().spaces.find((s) => s.id === kit.spaceId);
      if (!space) continue;
      space.hub ||= h.createHub(space);
      post.roleId = space.roleId || "personal";
      post.spaceId = space.id;
      space.hub.posts.push(post);
    }
    for (const p of h.getPosts())
      if (p.short?.slides?.length) {
        const sh = p.short;
        if (p.id === "read-crow") {
          p.demoHidden = true;
          sh.demoArchived = true;
        }
        if (p.id.startsWith("short-")) sh.demoArchived = true;
        if (
          sh.format === "collection" &&
          sh.slides.length === 1 &&
          sh.slides[0].books?.length
        )
          sh.slides.push(
            ...sh.slides[0].books.map((b) => ({
              label: b.title,
              title: b.title,
              cover: b.image || sh.cover,
              body: [b.meta, b.description || b.detail]
                .filter(Boolean)
                .join("\n\n"),
            })),
          );
        if (!sh.format) {
          sh.format = "longread";
          sh.cover ||= "assets/shorts/focus.webp";
          sh.demoArchived = p.id.startsWith("short-");
        }
        if (sh.format === "breakdown") sh.format = "longread";
        if (sh.format === "blitz") {
          sh.previousSlides = structuredClone(sh.slides);
          sh.format = "thought";
          sh.slides = [
            {
              title: sh.title,
              label: i18nText("Мысль"),
              body: sh.slides
                .map((sl) =>
                  [
                    sl.body,
                    sl.quote,
                    ...(sl.steps || []).map((x) => x.number + " — " + x.text),
                  ]
                    .filter(Boolean)
                    .join("\n\n"),
                )
                .join("\n\n"),
            },
          ];
        }
        const spec = shortFormats.find((f) => f[0] === sh.format);
        if (spec) sh.type = spec[1];
      }
  }
  const shortFeedPriority = (p) => (p.short.format === "update" ? 0 : 1);
  const shortPosts = () => {
    if (ui.shortContext) {
      const post = h.getPost(ui.shortContext);
      return h.canView(post) && post.short ? [post] : [];
    }
    return h
      .getPosts()
      .filter(
        (p) =>
          !p.demoHidden &&
          !state().spaces.find((s) => s.id === p.spaceId)?.demoHidden &&
          p.short?.slides?.length &&
          h.canView(p) &&
          h.audience(p) === "public" &&
          p.allowRecommendations &&
          !p.short.demoArchived,
      )
      .sort(
        (a, b) =>
          shortFeedPriority(a) - shortFeedPriority(b) ||
          (a.short.order ?? 0) - (b.short.order ?? 0),
      );
  };
  const shortStep = (p) =>
    Math.min(p.short.slides.length - 1, Math.max(0, ui.shortSteps[p.id] || 0));
  function initializePublications() {
    for (const post of h.getPosts()) {
      initializePerspectives(post.short);
      const formatted = !!post.short;
      if (!formatted)
        post.short = {
          format: "record",
          type: i18nText("Запись"),
          title:
            post.text?.split("\n")[0].slice(0, 80) || i18nText("Фотографии"),
          cover: post.images?.[0] || "",
          slides: [
            { label: i18nText("Запись"), title: "", body: post.text || "" },
          ],
          order: 0,
        };
      post.audience ||= h.audience(post);
      if (post.allowRecommendations === undefined)
        post.allowRecommendations =
          formatted &&
          h.audience(post) === "public" &&
          !post.short.demoArchived &&
          (post.short.format !== "event" || post.short.inShorts === true);
    }
  }
  return {
    initialize: initializeShorts,
    initializePublications,
    posts: shortPosts,
    step: shortStep,
  };
}
