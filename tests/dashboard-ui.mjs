import assert from "node:assert/strict";
import { createDashboard } from "../web/dashboard.js";
const release = {
  id: "release",
  author: "telegram",
  short: {
    format: "update",
    title: "Новые возможности",
    contentRevision: 2,
    slides: [{}],
  },
};
const chats = [
  {
    id: "a",
    name: "Анна",
    kind: "direct",
    unread: 3,
    order: 20,
    last: { text: "Привет", time: "12:00", order: 20 },
  },
  {
    id: "b",
    name: "Команда",
    kind: "group",
    order: 30,
    last: { text: "План", time: "12:01", order: 30 },
  },
];
const state = {
  profile: { id: "lina" },
  posts: [release],
  spaces: [{ id: "space", name: "Пространство" }],
  collections: [{ id: "list", name: "Идеи" }],
  settings: {
    dashboard: {
      pinnedApps: ["legacy"],
      overview: { sections: { recent: false, events: true } },
    },
    installedApps: ["wallet"],
  },
};
let fail = false,
  opened = "",
  sheet = "",
  route;
chats.push({
  id: "design-feedback",
  name: "Обновления",
  kind: "channel",
  spaceId: "space",
  unread: 3,
});
const dashboard = createDashboard({
  getState: () => state,
  getChats: () => chats,
  getDashboardChats: () => chats,
  getCatalog: () => [
    { id: "wallet", type: "miniapps", name: "Wallet", icon: "box" },
    { id: "other", type: "bots", name: "Other" },
  ],
  openAssistant: () => {
    opened = "helper";
  },
  openChat: ({ id }) => {
    opened = "channel:" + id;
  },
  openDashboardChat: async (id) => {
    opened = "chat:" + id;
  },
  openSpace: (id) => {
    opened = "space:" + id;
  },
  openList: (id) => {
    opened = "list:" + id;
  },
  openTool: ({ id }) => {
    opened = "tool:" + id;
  },
  esc: (x) => String(x ?? ""),
  icon: (name) => `<svg data-icon="${name}"></svg>`,
  ibtn: (name, label, action) =>
    `<button data-action="${action}" aria-label="${label}"></button>`,
  badge: (name) => `<span>${name}</span>`,
  avatar: () => '<span class="avatar"><img src="person.jpg"></span>',
  spaceMark: () => "<img>",
  conversationMark: () => '<span class="conversation-mark"></span>',
  title: (text) => `<h2>${text}</h2>`,
  card: (body, css = "") => `<div class="${css}">${body}</div>`,
  row: (name, text, action, icon, data = {}) =>
    `<button data-action="${action}" data-id="${data.id}">${name}</button>`,
  assets: () => "<section>Возможности Telegram</section>",
  persist: async () => {
    if (fail) throw new Error("offline");
  },
  closeSheet: () => {},
  render: () => {},
  toast: () => {},
  go: (section, params) => {
    route = { section, ...params };
  },
  showSheet: (title, body) => {
    sheet = body;
  },
  FormData: class {
    constructor(data) {
      this.data = data;
    }
    getAll(key) {
      return this.data[key] || [];
    }
  },
});
assert.equal(
  dashboard.candidates().some((c) => c.key === "tool:miniapps:wallet"),
  true,
);
assert.equal(
  dashboard.candidates().some((c) => c.key === "tool:bots:other"),
  false,
);
const html = dashboard.view();
assert.doesNotMatch(
  html,
  /class="grid metrics"|Продолжить работу|Мои расширения|data-id="past"/,
);
assert.doesNotMatch(
  html,
  /Последние сообщения|Быстрые действия|Ближайшее событие/,
);
assert.ok(
  html.indexOf("Быстрый доступ") < html.indexOf("Возможности Telegram"),
);
assert.ok(
  html.indexOf("Возможности Telegram") < html.indexOf("Маркет расширений"),
);
assert.match(html, /Открыть маркет расширений/);
assert.doesNotMatch(html, /dashboard-intro|Всё под рукой|market-banner-arrow/);
assert.match(html, /Непросмотренных обновлений: 3/);
assert.match(html, /src="person.jpg"/);
dashboard.customize();
assert.match(sheet, /name="shortcut"/);
assert.doesNotMatch(sheet, /name="section"|Блоки обзора/);
await dashboard.savePreferences({
  shortcut: ["updates", "tool:miniapps:wallet"],
  section: ["recent"],
});
assert.deepEqual(Array.from(state.settings.dashboard.overview.shortcuts), [
  "updates",
  "tool:miniapps:wallet",
]);
assert.deepEqual(state.settings.dashboard.pinnedApps, ["legacy"]);
assert.equal(
  state.settings.dashboard.overview.sections.events,
  true,
  "old layout preferences survive the experiment",
);
assert.doesNotMatch(dashboard.view(), /Быстрые действия|Ближайшее событие/);
dashboard.openShortcut("updates");
assert.equal(opened, "channel:design-feedback");
chats.find((c) => c.id === "design-feedback").unread = 0;
assert.doesNotMatch(dashboard.view(), /Непросмотренных обновлений:/);
dashboard.openShortcut("assistant");
assert.equal(opened, "helper");
dashboard.openShortcut("spaces");
assert.deepEqual(route, { section: "chats", chatTab: "spaces" });
const previous = JSON.stringify(state.settings.dashboard);
fail = true;
await assert.rejects(
  () => dashboard.savePreferences({ shortcut: [], section: [] }),
  /offline/,
);
assert.equal(JSON.stringify(state.settings.dashboard), previous);
fail = false;
await dashboard.openShortcut("chat:a");
assert.equal(opened, "chat:a");
dashboard.openShortcut("space:space");
assert.equal(opened, "space:space");
dashboard.openShortcut("collection:list");
assert.equal(opened, "list:list");
dashboard.openShortcut("tool:miniapps:wallet");
assert.equal(opened, "tool:wallet");
dashboard.openShortcut("saved");
assert.deepEqual(route, {
  section: "saved",
  savedList: "all",
  organizerTab: "all",
});
await dashboard.savePreferences({ shortcut: [], section: [] });
assert.match(dashboard.view(), /Добавить ярлыки/);
console.log(
  "Dashboard UI: unified home, shortcut destinations, saved choices, update badges and rollback after failed saves passed.",
);

const unchanged = JSON.stringify({ state, opened, route });
dashboard.openShortcut("missing");
assert.equal(JSON.stringify({ state, opened, route }), unchanged);
state.settings.installedExternalAssistants = ["external"];
state.settings.assistants = { installed: ["local"] };
const assistantDashboard = createDashboard({
  getState: () => state,
  getChats: () => [],
  getDashboardChats: () => [],
  getCatalog: () => [
    { id: "local", name: "Local", type: "assistants" },
    { id: "external", name: "External", type: "assistants" },
    { id: "uninstalled", name: "Uninstalled", type: "assistants" },
    { id: "hidden-bot", type: "bots" },
  ],
  spaceMark: () => "",
  esc: String,
});
assert.deepEqual(
  assistantDashboard
    .candidates()
    .filter((c) => c.kind === "tool")
    .map((c) => c.id),
  ["local", "external"],
);
console.log(
  "Dashboard controller: installed assistant selection and unknown-shortcut no-op passed.",
);
