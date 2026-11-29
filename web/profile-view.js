import { i18nText, i18nTemplate } from "./i18n.js?v=233";
import {
  canViewProfile,
  identityDescription,
  receivedPresentation,
} from "./profile-model.js?v=233";
import {
  profileInterestTags,
  interestOptions,
} from "./profile-interests.js?v=233";
import {
  contextSpaces,
  contextTint,
  contextGradient,
} from "./communication-model.js?v=233";
import {
  icon,
  esc,
  btn,
  ibtn,
  headerMenuButton,
  avatar,
  badge,
  toggle,
  card,
  title,
  empty,
  row,
} from "./ui-kit.js?v=233";

export function createProfilePages(h) {
  const { getState: state, ui, showPopover } = h;
  const {
    roles,
    activeProfile,
    profileView,
    profileRoleId,
    person,
    ownAuthor,
    owner,
    profileSettings,
    visibleSetting,
    ownsViewedProfile,
    identityContexts,
    relatedProfile,
  } = h.identity;
  function profileAvatar(p, self) {
    const primary = self
      ? i18nTemplate`<button type="button" class="profile-avatar-picker" data-action="profile-identity-picker" aria-label="Выбрать профиль" aria-haspopup="dialog">${avatar(p, "avatar-lg")}<span class="profile-avatar-chevron">${icon("down")}</span></button>`
      : avatar(p, "avatar-lg");
    const related = relatedProfile();
    if (!related) return primary;
    const label = related.main
      ? i18nText("Открыть основной профиль")
      : i18nText("Вернуться к субпрофилю");
    const rear = related.profile
      ? avatar(related.profile, "avatar-lg")
      : `<span class="profile-avatar-private" aria-hidden="true">${icon("user")}</span>`;
    const layers = `<span class="profile-avatar-rear">${rear}</span><span class="profile-avatar-front">${primary}${related.allowed && !self ? `<span class="profile-avatar-chevron">${icon("swap")}</span>` : ""}</span>`;
    return related.allowed && !self
      ? `<button type="button" class="profile-avatar-stack" data-action="profile-pair-switch" data-id="${esc(related.id)}" aria-label="${label}" title="${label}">${layers}</button>`
      : `<div class="profile-avatar-stack">${layers}</div>`;
  }
  function identityPicker(mode = "profile") {
    const selected = mode === "settings" ? ui.settingsRole : profileRoleId(),
      items = roles();
    const item = (r) =>
      `<button type="button" class="list-row" data-action="profile-identity-select" data-mode="${mode}" data-id="${esc(r.id)}" aria-pressed="${selected === r.id}">${h.contextMark(r.id)}<span class="grow"><h3>${esc(r.profile.name)}</h3><small>${esc(identityDescription(r.profile, r.id === "personal" ? i18nText("Основной профиль") : i18nText("Субпрофиль")))}</small></span>${selected === r.id ? icon("check", "accent") : ""}</button>`;
    showPopover(
      i18nText("Выбрать профиль"),
      `<div class="profile-identity-menu">${item(items[0])}${items.length > 1 ? i18nTemplate`<div class="profile-picker-divider"><span>Мои субпрофили</span>${ibtn("help", i18nText("Что такое субпрофили"), "subprofile-help", {}, "subprofile-help")}</div>` + items.slice(1).map(item).join("") : ""}${row(i18nText("Создать субпрофиль"), "", "new-role", "plus")}</div>`,
    );
  }
  function profilePreviewToolbar() {
    if (!ui.profilePreview || !ownAuthor(ui.profile)) return "";
    return i18nTemplate`<div class="profile-guest-toolbar"><span>${icon("eye")}Просмотр как гость</span>${btn(i18nText("Завершить"), "profile-preview-exit", "close", "button-ghost")}</div>`;
  }

  function profileTabs() {
    const tabs = [
      ["wall", i18nText("Стена")],
      ["about", i18nText("О себе")],
      ["career", i18nText("Карьера")],
    ];
    return i18nTemplate`<div class="tabs profile-tabs profile-tabs-compact" style="--profile-tab-count:${tabs.length}" role="tablist" aria-label="Разделы профиля">${tabs.map(([id, label]) => `<button type="button" class="tab" role="tab" id="tab-${id}" aria-controls="profile-content" aria-selected="${ui.tab === id}" data-action="profile-tab" data-tab="${id}">${label}</button>`).join("")}</div>`;
  }
  function profileShortcuts() {
    const cards = [];
    if (owner() || visibleSetting("showSpaces"))
      cards.push({
        id: "spaces",
        label: i18nText("Пространства"),
        name: "layers",
        action: "profile-tab",
        tab: "spaces",
      });
    if (owner())
      cards.push({
        id: "saved",
        label: i18nText("Сохранённое"),
        name: "bookmark",
        action: "open-saved",
      });
    cards.push({
      id: "media",
      label: i18nText("Медиа"),
      name: "image",
      action: "profile-tab",
      tab: "media",
    });
    if (owner())
      cards.push({
        id: "assistants",
        label: i18nText("Ассистент"),
        name: "bot",
        action: "profile-tab",
        tab: "assistants",
      });
    return i18nTemplate`<div class="profile-shortcuts" data-count="${cards.length}" style="--profile-shortcut-count:${cards.length}" aria-label="Быстрый доступ">${cards.map((c) => `<button type="button" class="profile-shortcut glass" id="profile-shortcut-${c.id}" data-action="${c.action}"${c.tab ? ` data-tab="${c.tab}" aria-pressed="${ui.tab === c.tab}"` : ""}><span class="profile-shortcut-art">${icon(c.name)}</span><strong>${c.label}</strong></button>`).join("")}</div>`;
  }
  function renderProfile() {
    const knownIdentity =
      ui.profile === state().profile.id ||
      roles().some((r) => profileView(r.id) === ui.profile) ||
      state().contacts.some((c) => c.id === ui.profile) ||
      ui.profile === "artem";
    if (!knownIdentity)
      return `<main class="page profile-page">${empty(i18nText("Профиль недоступен"), i18nText("Ссылка больше не действует или профиль не найден."), "lock")}</main>`;
    const prefs = profileSettings(),
      self = ownsViewedProfile(),
      p = person(),
      known = state().contacts.find((x) => x.id === ui.profile),
      received = known ? receivedPresentation(known) : null,
      sub = ui.profile.startsWith("sub:") || received?.kind === "subprofile",
      toolbar = profilePreviewToolbar();
    if (
      ui.guest &&
      ownAuthor(ui.profile) &&
      !canViewProfile(prefs, null, identityContexts())
    )
      return `<main class="page profile-page">${toolbar}${empty(i18nText("Профиль закрыт"), i18nText("Владелец ограничил доступ к этой карточке."), "lock")}</main>`;
    if (
      !owner() &&
      ["assistants", "saved", "personas", "notes", "files"].includes(ui.tab)
    )
      ui.tab = "wall";
    if (!self && ui.tab === "spaces" && !visibleSetting("showSpaces"))
      ui.tab = "wall";
    const avatarGift = sub
      ? ""
      : h.giftStatus(ui.profile, { placement: "avatar" });
    const picture = avatarGift
      ? `<div class="profile-gift-avatar">${profileAvatar(p, self)}${avatarGift}</div>`
      : profileAvatar(p, self);
    const colorRole = ui.profile.startsWith("sub:")
      ? roles().find((r) => r.id === profileRoleId())
      : null;
    const headerTheme = colorRole
      ? `style="--subprofile-tint:${contextTint(colorRole.id, state().roles)};--identity-gradient:${contextGradient(colorRole.id, state().roles)}"`
      : "";
    const muted = self && h.notificationsMuted();
    const quiet = muted
      ? ibtn(
          "bell-off",
          i18nText("Уведомления профиля отключены. Включить"),
          "profile-notifications",
          {},
          "profile-notifications-muted",
        )
      : "";
    const menu = self
      ? quiet +
        headerMenuButton(
          i18nText("Меню профиля"),
          "main-menu",
          "profile-utility",
        )
      : "";
    const nameMarks = sub ? "" : h.giftStatus(ui.profile);
    const header = `<header class="profile-header profile-centered${colorRole ? " profile-subprofile-header" : ""}" ${headerTheme}><div class="profile-identity">${picture}<div class="grow"><h1><span class="profile-name-label"><span class="profile-name-text">${esc(p.name)}</span>${nameMarks ? `<span class="profile-name-marks">${nameMarks}</span>` : ""}</span></h1>${p.occupation ? `<div class="profile-subtitle">${esc(p.occupation)}</div>` : ""}${sub ? (known ? "" : i18nText('<span class="profile-kind-chip">Субпрофиль</span>')) : `<div class="caption muted">@${esc(p.username)}</div>`}</div>${menu}</div>${p.bio && p.bio.trim() !== (p.occupation || "").trim() && (sub || !ownAuthor(ui.profile)) ? `<p class="profile-bio">${esc(p.bio)}</p>` : ""}${received ? `<div class="profile-received-identity">${icon("user")}${known.saved === false ? "" : i18nText("В контактах · ")}${received.kind === "subprofile" ? i18nText("Субпрофиль") : i18nText("Основной профиль")}</div>` : ""}<div class="profile-actions">${self ? btn(i18nText("Редактировать"), "edit-profile", "edit", "button-primary profile-edit") + ibtn("share", i18nText("Поделиться профилем"), "share", {}, "glass") : btn(i18nText("Сообщение"), "write-person", "chat", "button-primary") + ibtn("video", i18nText("Видеозвонок"), "call", { kind: "video" }, "glass") + ibtn("phone", i18nText("Позвонить"), "call", { kind: "phone" }, "glass") + (known ? ibtn(state().following.includes(p.id) ? "check" : "adduser", state().following.includes(p.id) ? i18nText("Вы подписаны") : i18nText("Подписаться"), "follow", {}, "glass") : "")}</div>${!self && known?.saved === false ? btn(i18nText("Добавить в контакты"), "contact-save", "adduser", "button-ghost", { id: known.id }) : ""}</header>`;
    if (sub) {
      const ownSpaces = ownAuthor(ui.profile)
        ? h.personaSpaces(profileRoleId())
        : state().spaces.filter(
            (space) =>
              (p.spaceIds || []).includes(space.id) ||
              (p.memberships || []).some((m) => m.spaceId === space.id),
          );
      const spaces =
        visibleSetting("showSpaces") || self
          ? ownSpaces.filter((space) => self || space.visibility === "public")
          : [];
      const listing = spaces.length
        ? i18nTemplate`<section><h2>Пространства</h2><div class="subprofile-spaces-grid">${spaces.map((space) => `<button type="button" class="list-row" data-action="space" data-id="${esc(space.id)}">${h.spaceMark(space)}<span class="grow"><h3>${esc(space.name)}</h3><small>${esc(space.description)}</small></span>${icon("arrow", "chevron")}</button>`).join("")}</div></section>`
        : "";
      return `<main class="page profile-page">${toolbar}${header}<div class="content subprofile-content">${listing}${p.about && p.about !== p.bio ? i18nTemplate`<section class="subprofile-info"><h2>О себе</h2><p>${esc(p.about)}</p></section>` : ""}</div></main>`;
    }
    const content =
      {
        wall: renderWall,
        about: renderAbout,
        career: renderCareer,
        spaces: renderSpaces,
        media: renderMedia,
        assistants: renderProfileAgents,
      }[ui.tab] || renderWall;
    const panelLabel = ["media", "spaces", "assistants"].includes(ui.tab)
      ? "profile-shortcut-" + ui.tab
      : "tab-" + ui.tab;
    return `<main class="page profile-page">${toolbar}${header}${profileShortcuts()}${profileTabs()}<section class="content" id="profile-content" role="tabpanel" aria-labelledby="${panelLabel}">${content()}</section></main>`;
  }
  function renderProfileAgents() {
    return h.assistantView({
      type: "profile",
      id: state().profile.id,
      readOnly: !owner(),
    });
  }

  function renderWall() {
    if (!owner() && ownAuthor(ui.profile) && !visibleSetting("publicProfile"))
      return empty(
        i18nText("Это личное пространство"),
        i18nText("Владелец ограничил просмотр стены."),
        "lock",
      );
    let html = "";
    if (owner()) {
      html += card(
        i18nTemplate`<button class="composer" data-action="new-post" aria-label="Что нового?">${avatar(person(), "avatar-sm")}<span>Что нового?</span>${icon("image")}</button>`,
        "wall-composer glass-panel",
      );
    }
    const posts = profilePosts();
    return (
      html +
      h.giftShelf({ type: "profile", id: ui.profile }) +
      `<div class="stack">${posts.length ? posts.map(h.postCard).join("") : owner() ? empty(i18nText("Здесь начинается ваша история"), i18nText("Поделитесь первой мыслью или фотографией."), "edit") : empty(i18nText("Пока нет публикаций"), i18nText("Опубликованные записи появятся здесь."), "note")}</div>`
    );
  }
  function renderAbout() {
    const p = person();
    return `<div class="stack">${card(i18nTemplate`<div class="row row-top">${icon("info")}<div><h3>О себе</h3><p class="text-body muted mt-sm">${esc(p.about)}</p></div></div>`)}${card(i18nTemplate`<div class="info-row">${icon("pin")}<span class="muted">Город</span><span>${esc(p.city)}</span></div><div class="info-row">${icon("briefcase")}<span class="muted">Занятие</span><span>${esc(p.occupation)}</span></div>`, "card-tight")}${card(`${title(i18nText("Ссылки"))}${row(i18nText("Личный сайт"), p.website, "external", "globe", { url: p.website })}${row(i18nText("Поделиться профилем"), i18nText("Ссылка на профиль"), "share", "link")}`)}${profileInterestsCard(p)}</div>`;
  }
  function profileInterestsCard(p) {
    const tags = profileInterestTags(p);
    if (!tags.length) return "";
    return card(
      i18nTemplate`<h3>Интересы</h3><div class="profile-interest-tags" aria-label="Интересы">${tags.map((tag) => `<span class="chip" data-interest="${esc(tag.id)}">${esc(tag.label)}</span>`).join("")}</div>`,
      "profile-interests-card",
    );
  }
  function interestFields(p) {
    const selected = new Set(profileInterestTags(p).map((tag) => tag.id));
    return i18nTemplate`<fieldset class="profile-interest-field"><legend>Интересы</legend><div class="interest-options">${interestOptions(
      p,
    )
      .map(
        (tag) =>
          `<label class="interest-choice"><input type="checkbox" name="interest" value="${esc(tag.id)}" ${selected.has(tag.id) ? "checked" : ""}><span>${icon("check")}${esc(tag.label)}</span></label>`,
      )
      .join("")}</div></fieldset>`;
  }
  function renderCareer() {
    if (!owner() && !visibleSetting("showCareer")) {
      const requested =
        state().settings.accessRequests?.[ui.profile]?.includes("career");
      return card(
        i18nTemplate`<div class="stack"><h3>Карьера доступна по запросу</h3><p class="muted">Владелец ограничил доступ к этому разделу.</p>${btn(requested ? i18nText("Доступ запрошен") : i18nText("Запросить доступ"), "request-career", "lock", "button-block", { id: ui.profile })}</div>`,
      );
    }
    const p = person(),
      job = p.experience[0];
    return `<div class="stack">${card(`${title(i18nText("Текущая работа"), owner() ? "edit-career" : "", "", owner() ? "edit" : "")}<div class="row">${badge("briefcase")}<div><h3>${esc(job.title)}</h3><p class="muted caption mt-xs">${esc(job.company)} · ${esc(job.period)}</p></div></div>`)}${card(
      `${title(i18nText("Опыт работы"))}<div class="timeline">${
        p.experience
          .slice(1)
          .map(
            (j) =>
              `<div class="timeline-item"><h3>${esc(j.title)}</h3><p>${esc(j.company)} · ${esc(j.period)}</p></div>`,
          )
          .join("") ||
        i18nText(
          '<p class="muted">Здесь начинается ваша профессиональная история.</p>',
        )
      }</div>`,
    )}${card(`${title(i18nText("Навыки"), owner() ? "edit-career" : "", "", "edit")}<div class="chips">${p.skills.map((s) => `<span class="chip">${esc(s)}</span>`).join("")}</div>`)}${card(`${title(i18nText("Портфолио / проекты"))}${profileProjects()}`)}${card(i18nTemplate`<div class="row">${icon("briefcase")}<div class="grow"><h3>${p.openToWork ? i18nText("Открыта к сотрудничеству") : i18nText("Сейчас в команде")}</h3><p class="muted caption mt-xs">Интересные проекты и новые знакомства</p></div>${owner() ? toggle(p.openToWork, i18nText("Открыта к сотрудничеству"), "open-to-work") : ""}</div>`)}${card(i18nTemplate`<button class="card-link" data-action="recommendations">${icon("users")}<span class="grow"><h3>Рекомендации</h3><small class="muted">Отзывы коллег и партнёров</small></span><span class="avatar-pile">${avatar(h.colleague(), "avatar-sm")}${avatar(activeProfile(), "avatar-sm")}</span>${icon("arrow", "chevron")}</button>`)}${btn(owner() ? i18nText("Поделиться карьерой") : i18nText("Предложить сотрудничество"), owner() ? "share" : "collaborate", "briefcase", "button-primary button-block")}</div>`;
  }
  function profilePosts() {
    return h
      .allPosts()
      .filter(
        (p) =>
          h.canViewPublication(p) &&
          (ownAuthor(ui.profile)
            ? p.author === state().profile.id &&
              (p.roleId || "personal") === "personal" &&
              !p.spaceId
            : p.author === person().id),
      );
  }
  function spacesForProfile() {
    if (owner()) return contextSpaces(state().spaces, "personal");
    if (ownAuthor(ui.profile))
      return state().spaces.filter(
        (s) => !s.demoHidden && s.visibility === "public",
      );
    const p = person(),
      ids = new Set([
        ...(p.spaceIds || []),
        ...(p.memberships || []).map((m) => m.spaceId),
      ]);
    return state().spaces.filter(
      (s) =>
        !s.demoHidden &&
        (ids.has(s.id) ||
          (!ids.size &&
            s.visibility === "public" &&
            (s.roleId || "personal") === (p.roleId || "personal"))),
    );
  }
  function profileProjects() {
    const role = roles().find((r) => r.id === profileRoleId());
    if (!role || role.id === "personal")
      return i18nTemplate`<div class="grid"><button class="project-tile" data-action="project" data-id="nova"><img src="assets/workspace.jpg" alt="Дизайн цифрового продукта" loading="lazy"><span>Nova — трекер привычек<small>Дизайн · Продукт · 2024</small></span></button><button class="project-tile" data-action="project" data-id="trail"><img src="assets/cover.jpg" alt="Горы на закате" loading="lazy"><span>Trail — путешествия<small>Исследования · 2023</small></span></button></div>`;
    return (
      spacesForProfile()
        .filter((s) => s.roleId === role.id)
        .map((s) =>
          row(s.name, s.description, "space", s.icon, {
            id: s.id,
            color: s.color,
          }),
        )
        .join("") || i18nText('<p class="muted">Пока нет проектов</p>')
    );
  }
  function renderSpaces() {
    return h.renderSpaceDirectory(spacesForProfile(), owner());
  }

  function renderMedia() {
    const photos = profilePosts().flatMap((p) => p.images || []);
    return `${title(i18nText("Медиа"), "profile-tab", i18nText("На стену"), "back")}<div class="media-grid">${photos.map((src) => i18nTemplate`<button data-action="photo" data-src="${esc(src)}" aria-label="Открыть фотографию"><img src="${esc(src)}" alt="Фотография из профиля" loading="lazy"></button>`).join("")}</div>`;
  }
  return {
    view: renderProfile,
    identityPicker,
    interestFields,
    spaces: renderSpaces,
  };
}
