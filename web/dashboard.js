import { i18nText, i18nTemplate } from "./i18n.js?v=233";
import { overviewPreferences } from "./dashboard-model.js?v=233";
import {
  TELEGRAM_UPDATES_CHAT,
  TELEGRAM_UPDATES_TITLE,
} from "./conversation-examples.js?v=233";

export function createDashboard(h) {
  const {
    esc,
    icon,
    ibtn,
    avatar,
    conversationMark,
    title,
    persist,
    go,
    showSheet,
    closeSheet,
    render,
    toast,
  } = h;
  const state = h.getState;
  function dashboardCandidates() {
    const updates = h.getChats().find((c) => c.id === TELEGRAM_UPDATES_CHAT);
    const settings = state().settings,
      installedAssistants = [
        ...(settings.assistants?.installed || []),
        ...(settings.installedExternalAssistants || []),
      ];
    const tools = h
      .getCatalog()
      .filter((a) =>
        a.type === "assistants"
          ? installedAssistants.includes(a.id)
          : (
              settings[a.type === "bots" ? "installedBots" : "installedApps"] ||
              []
            ).includes(a.id),
      );
    return [
      {
        key: "saved",
        kind: "system",
        name: i18nText("Сохранённое"),
        subtitle: i18nText("Заметки и списки"),
        icon: "bookmark",
      },
      {
        key: "updates",
        kind: "system",
        name: updates?.name || TELEGRAM_UPDATES_TITLE,
        subtitle: updates?.space?.name || "Telegram",
        icon: "send",
        art: updates ? conversationMark(updates) : "",
      },
      {
        key: "assistant",
        kind: "system",
        name: i18nText("Мой ассистент"),
        subtitle: i18nText("Личный помощник"),
        icon: "bot",
      },
      {
        key: "spaces",
        kind: "system",
        name: i18nText("Мои пространства"),
        subtitle: i18nText("Все мои пространства"),
        icon: "layers",
      },
      ...h
        .getDashboardChats()
        .map((c) => ({
          key: "chat:" + c.id,
          kind: "chat",
          chatKind: c.kind,
          id: c.id,
          name: c.name,
          subtitle: c.space?.name || i18nText("Личный чат"),
          icon: c.kind === "channel" ? "send" : "chat",
          art:
            c.kind === "direct" ? avatar(c, "avatar-sm") : conversationMark(c),
          unread: c.unread,
        })),
      ...state()
        .spaces.filter((s) => !s.demoHidden)
        .map((space) => ({
          key: "space:" + space.id,
          kind: "space",
          id: space.id,
          name: space.name,
          subtitle: i18nText("Пространство"),
          icon: "layers",
          art: h.spaceMark(space),
        })),
      ...state().collections.map((c) => ({
        key: "collection:" + c.id,
        kind: "collection",
        id: c.id,
        name: c.name,
        subtitle: i18nText("Список сохранённого"),
        icon: "folder",
      })),
      ...tools.map((a) => ({
        key: "tool:" + a.type + ":" + a.id,
        kind: "tool",
        id: a.id,
        type: a.type,
        name: a.name,
        subtitle: {
          miniapps: i18nText("Мини-апп"),
          bots: i18nText("Бот"),
          assistants: i18nText("Ассистент"),
        }[a.type],
        icon: a.icon || "box",
        art: a.logo ? `<img src="${esc(a.logo)}" alt="" loading="lazy">` : "",
      })),
    ];
  }
  function dashboardPreferences(candidates = dashboardCandidates()) {
    return overviewPreferences(
      candidates,
      state().settings.dashboard?.overview,
    );
  }
  function dashboardQuickCard(item) {
    const unread =
      item.key === "updates"
        ? h.getDashboardChats().find((c) => c.id === TELEGRAM_UPDATES_CHAT)
            ?.unread || 0
        : Number(item.unread) || 0;
    return `<button type="button" class="dashboard-quick-card" data-action="dashboard-shortcut" data-key="${esc(item.key)}" aria-label="${esc(item.name)}, ${esc(item.subtitle)}"><span class="dashboard-quick-art">${item.art || icon(item.icon)}${unread > 0 ? `<span class="dashboard-quick-badge" aria-label="${item.key === "updates" ? i18nText("Непросмотренных обновлений") : i18nText("Непрочитанных сообщений")}: ${unread}">${unread > 99 ? "99+" : unread}</span>` : ""}</span><strong>${esc(item.name)}</strong></button>`;
  }
  function dashboardMarket() {
    const categories = [
      [i18nText("Боты"), "chat", "bots", ""],
      [i18nText("Мини-аппы"), "grid", "miniapps", ""],
      [i18nText("Ассистенты"), "sparkle", "assistants", ""],
      [i18nText("Работа"), "briefcase", "bots", i18nText("Планирование")],
    ];
    return i18nTemplate`<section class="dashboard-market-section"><div class="dashboard-market-heading"><h2>Маркет расширений</h2>${ibtn("arrow", i18nText("Открыть маркет расширений"), "dashboard-market", {}, "market-open-trigger")}</div><div class="market-banner"><span class="market-banner-copy"><strong>Telegram под ваши задачи</strong><small>Боты, мини-аппы и ассистенты</small></span><img class="market-banner-art" src="assets/home/puzzle.svg" width="180" height="144" alt="" aria-hidden="true" loading="lazy" decoding="async"></div><div class="market-shortcuts" role="group" aria-label="Направления маркета">${categories.map(([name, mark, kind, tag]) => `<button type="button" class="market-shortcut" data-action="dashboard-market" data-kind="${kind}" data-tag="${esc(tag)}">${icon(mark)}<span>${name}</span></button>`).join("")}</div></section>`;
  }
  function dashboardOverview() {
    const candidates = dashboardCandidates(),
      prefs = dashboardPreferences(candidates),
      selected = prefs.shortcuts.map((key) =>
        candidates.find((c) => c.key === key),
      );
    return i18nTemplate`<div class="stack-lg dashboard-overview"><section class="dashboard-quick-section">${title(i18nText("Быстрый доступ"), "dashboard-customize", i18nText("Настроить"), "sliders")}<div class="dashboard-quick-strip" aria-label="Быстрый доступ">${selected.map((item) => dashboardQuickCard(item)).join("") || i18nTemplate`<button type="button" class="dashboard-add-shortcut" data-action="dashboard-customize">${icon("plus")}<span>Добавить ярлыки</span></button>`}</div></section>${h.assets()}${dashboardMarket()}</div>`;
  }
  function dashboardCustomize() {
    const candidates = dashboardCandidates(),
      prefs = dashboardPreferences(candidates);
    const option = (item) =>
      `<label class="dashboard-choice"><span class="dashboard-choice-art">${item.art || icon(item.icon)}</span><span class="grow"><strong>${esc(item.name)}</strong><small>${esc(item.subtitle)}</small></span><input type="checkbox" name="shortcut" value="${esc(item.key)}" ${prefs.shortcuts.includes(item.key) ? "checked" : ""}></label>`;
    const groups = [
      ["system", i18nText("Основное")],
      ["chat", i18nText("Чаты и каналы")],
      ["space", i18nText("Пространства")],
      ["collection", i18nText("Списки сохранённого")],
      ["tool", i18nText("Мои расширения")],
    ];
    showSheet(
      i18nText("Быстрый доступ"),
      i18nTemplate`<form id="dashboard-preferences-form" class="stack-lg"><p class="caption muted">Выберите, что держать под рукой на главной.</p><div class="dashboard-choice-group">${candidates
        .filter((c) => c.kind === "system")
        .map(option)
        .join("")}</div>${groups
        .slice(1)
        .map(([kind, label]) => {
          const items = candidates.filter((c) => c.kind === kind);
          return items.length
            ? `<details class="dashboard-choice-details"><summary>${label}${icon("down")}</summary><div class="dashboard-choice-group">${items.map(option).join("")}</div></details>`
            : "";
        })
        .join(
          "",
        )}<p class="form-error" role="alert"></p><button class="button button-primary button-block" type="submit">Сохранить</button></form>`,
    );
  }
  async function saveDashboardPreferences(form) {
    const candidates = dashboardCandidates(),
      prefs = dashboardPreferences(candidates),
      data = new (h.FormData || FormData)(form),
      selected = new Set(data.getAll("shortcut"));
    const ordered = [
      ...prefs.shortcuts,
      ...candidates.map((c) => c.key),
    ].filter((key) => selected.has(key));
    const previous = state().settings.dashboard.overview;
    state().settings.dashboard.overview = {
      ...previous,
      ...prefs,
      shortcuts: [...new Set(ordered)],
    };
    try {
      await persist();
    } catch (error) {
      if (previous === undefined) delete state().settings.dashboard.overview;
      else state().settings.dashboard.overview = previous;
      throw error;
    }
    closeSheet();
    render();
    toast(i18nText("Главная настроена"));
  }
  function dashboardShowUpdates() {
    const chat = h.getChats().find((c) => c.id === TELEGRAM_UPDATES_CHAT);
    if (chat) return h.openChat({ id: chat.id, space: chat.spaceId });
  }
  function dashboardOpenShortcut(key) {
    const item = dashboardCandidates().find((c) => c.key === key);
    if (!item) return;
    if (key === "saved") go("saved", { savedList: "all", organizerTab: "all" });
    else if (key === "updates") return dashboardShowUpdates();
    else if (key === "assistant")
      h.openAssistant({ context: "profile", target: state().profile.id });
    else if (key === "spaces") go("chats", { chatTab: "spaces" });
    else if (item.kind === "chat") return h.openDashboardChat(item.id);
    else if (item.kind === "space") h.openSpace(item.id);
    else if (item.kind === "collection") h.openList(item.id);
    else if (item.kind === "tool") h.openTool({ id: item.id, type: item.type });
  }

  return {
    view: dashboardOverview,
    customize: dashboardCustomize,
    savePreferences: saveDashboardPreferences,
    openShortcut: dashboardOpenShortcut,
    candidates: dashboardCandidates,
    preferences: dashboardPreferences,
  };
}
