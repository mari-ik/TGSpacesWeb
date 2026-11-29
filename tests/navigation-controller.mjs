import assert from "node:assert/strict";
import { createNavigation } from "../web/navigation.js";

const ui = {
  section: "home",
  homeTab: "overview",
  profile: "lina",
  guest: false,
  tab: "wall",
  space: null,
  chat: null,
  topic: "general",
  shortImmersive: false,
  shortContext: null,
  search: "",
};
const overlays = { childElementCount: 0 },
  listeners = new Map(),
  writes = [],
  scrolls = [];
let closes = 0,
  renders = 0,
  haptics = 0,
  backs = 0,
  cocoonOpens = 0,
  cocoonBacks = 0,
  handlesCocoonBack = false,
  chatKind = "group";
const win = {
  location: { href: "https://example.test/?view=home" },
  addEventListener: (name, listener) => listeners.set(name, listener),
  removeEventListener: (name, listener) => {
    assert.equal(listeners.get(name), listener);
    listeners.delete(name);
  },
  scrollTo: (options) => scrolls.push(options),
  history: { state: null, back: () => backs++ },
};
for (const method of ["pushState", "replaceState"])
  win.history[method] = (state, title, url) => {
    win.history.state = structuredClone(state);
    win.location.href = String(url);
    writes.push({ method, state: structuredClone(state), url: String(url) });
  };
const navigation = createNavigation({
  ui,
  overlays,
  window: win,
  getProfileId: () => "lina",
  currentSpace: () => (ui.space ? { id: ui.space } : null),
  chatKind: () => chatKind,
  profileRoleId: () =>
    ui.profile.startsWith("sub:") ? ui.profile.slice(4) : "personal",
  toolRoute: () => ({ toolId: "wallet", toolKind: "miniapps" }),
  openCocoon: () => cocoonOpens++,
  backCocoon: () => {
    cocoonBacks++;
    return handlesCocoonBack;
  },
  closeSheet: () => {
    closes++;
    overlays.childElementCount = 0;
  },
  render: (keep) => {
    assert.equal(keep, false);
    renders++;
  },
  haptic: () => haptics++,
});
const query = () => Object.fromEntries(new URL(win.location.href).searchParams);

navigation.installNavigationRoot();
assert.equal(writes[0].method, "replaceState");
assert.equal(writes[0].state.root, true);
assert.equal(writes[1].method, "pushState");
assert.equal(writes[1].state.route.section, "home");
navigation.syncRoute();
assert.equal(writes.at(-1).method, "replaceState");
ui.search = "not part of history";
ui.appearanceDraft = { private: "draft" };
assert(!Object.hasOwn(navigation.appRoute(), "search"));
assert(!Object.hasOwn(navigation.appRoute(), "appearanceDraft"));

ui.homeTab = "tools";
navigation.go("home");
assert.equal(ui.homeTab, "overview");
assert.deepEqual(query(), { view: "home" });
assert.equal(ui.search, "");
assert.equal(renders, 1);
assert.equal(haptics, 1);
assert.equal(closes, 1);
const sourceChanges = { homeTab: "spaces" };
navigation.go("home", sourceChanges);
assert.equal(ui.section, "chats");
assert.equal(ui.chatTab, "spaces");
assert.deepEqual(sourceChanges, { homeTab: "spaces" });
assert.deepEqual(query(), { view: "chats", tab: "spaces" });
for (const [section, changes] of [
  ["home", { homeTab: "organizer" }],
  ["profile", { tab: "saved" }],
]) {
  navigation.go(section, { ...changes, profile: "someone-else", guest: true });
  assert.equal(ui.section, "saved");
  assert.equal(ui.profile, "lina");
  assert.equal(ui.guest, false);
}
navigation.go("saved", { profile: "someone-else", guest: true });
assert.equal(ui.profile, "lina");
assert.equal(ui.guest, false);
navigation.go("studio");
assert.equal(ui.section, "home");
assert.equal(ui.homeTab, "tools");
assert.equal(ui.toolKind, "miniapps");
navigation.go("home", { homeTab: "assistants" });
assert.equal(ui.homeTab, "tools");
assert.equal(ui.toolKind, "assistants");
navigation.go("home", { homeTab: "apps" });
assert.equal(ui.homeTab, "tools");
assert.equal(ui.toolKind, "miniapps");

ui.focusMessage = "kept";
navigation.go("chat");
assert.equal(ui.focusMessage, "kept");
navigation.go("chat", { chat: "room" });
assert.equal(ui.focusMessage, "");
ui.focusMessage = "clear";
navigation.go("chat", { topic: "topic" });
assert.equal(ui.focusMessage, "");
navigation.go("shorts", { shortContext: "publication", shortImmersive: true });
assert.equal(ui.shortImmersive, true);
assert.equal(ui.shortContext, "publication");
navigation.go("shorts");
assert.equal(ui.shortImmersive, false);
assert.equal(ui.shortContext, null);
navigation.go("contacts");
assert.equal(ui.shortImmersive, false);
assert.equal(ui.shortContext, null);

navigation.go("space", { space: "club", spaceTab: "feed" });
assert.deepEqual(query(), { space: "club", tab: "feed" });
navigation.go("chat", { space: "club", chat: "discussion", topic: "ideas" });
assert.deepEqual(query(), {
  space: "club",
  room: "discussion",
  topic: "ideas",
});
navigation.go("chat", { space: null, chat: "anna", topic: "general" });
assert.deepEqual(query(), { view: "chats", chat: "anna" });
chatKind = "direct";
navigation.go("chat", { space: "club", chat: "direct" });
assert.deepEqual(query(), { view: "chats" });
chatKind = "group";
navigation.go("settings", { settingsRole: "work" });
assert.deepEqual(query(), { view: "settings", identity: "work" });
navigation.go("profile", {
  profile: "sub:work",
  guest: false,
  profilePreview: false,
  tab: "about",
});
assert.deepEqual(query(), { view: "profile", tab: "about", identity: "work" });
navigation.go("profile", {
  profile: "sub:work",
  guest: true,
  profilePreview: true,
  profilePair: "lina",
  tab: "wall",
});
assert.deepEqual(query(), {
  profile: "sub:work",
  tab: "wall",
  preview: "1",
  related: "lina",
});
navigation.go("tool", { toolId: "", toolKind: "" });
assert.deepEqual(query(), { view: "tool", id: "wallet", kind: "miniapps" });
navigation.go("assistant", {
  assistantId: "mira",
  assistantContext: "space",
  assistantTarget: "club",
  assistantPage: "setup",
});
assert.deepEqual(query(), {
  view: "assistant",
  id: "mira",
  context: "space",
  target: "club",
  page: "setup",
});
navigation.go("gifts", {
  giftContext: "profile",
  giftTarget: "lina",
  giftPage: "gift",
  giftId: "swan",
  giftGuest: true,
});
assert.deepEqual(query(), {
  view: "gifts",
  context: "profile",
  target: "lina",
  page: "gift",
  id: "swan",
  guest: "1",
});
for (const key of [
  "giftContext",
  "giftTarget",
  "giftPage",
  "giftId",
  "giftGuest",
])
  assert.equal(win.history.state.route[key], ui[key]);
navigation.go("discussion", { discussionPost: "publication" });
assert.deepEqual(query(), { view: "discussion", post: "publication" });
navigation.go("following", { followingSpace: "club" });
assert.deepEqual(query(), { view: "following", target: "club" });

overlays.childElementCount = 1;
navigation.appBack();
assert.equal(overlays.childElementCount, 0);
assert.equal(backs, 0);
navigation.go("cocoon");
assert.equal(cocoonOpens, 1);
handlesCocoonBack = true;
navigation.appBack();
assert.equal(cocoonBacks, 1);
assert.equal(backs, 0);
handlesCocoonBack = false;
navigation.appBack();
assert.equal(backs, 1);
navigation.go("home", { homeTab: "tools" });
navigation.appBack();
assert.equal(ui.homeTab, "overview");
navigation.appBack();
assert.deepEqual(scrolls.at(-1), { top: 0, behavior: "smooth" });
navigation.go("contacts");
navigation.appBack();
assert.equal(backs, 2);

listeners.get("popstate")({
  state: {
    app: true,
    route: { section: "profile", profile: "lina", tab: "career" },
  },
});
assert.equal(ui.section, "profile");
assert.equal(ui.tab, "career");
listeners.get("popstate")({
  state: {
    app: true,
    shortPreview: true,
    route: { section: "shorts", shortImmersive: true },
  },
});
assert.equal(ui.section, "shorts");
assert.equal(ui.shortImmersive, false);
listeners.get("popstate")({
  state: {
    app: true,
    root: true,
    route: { section: "home", homeTab: "tools" },
  },
});
assert.equal(ui.section, "home");
assert.equal(ui.homeTab, "overview");
assert.deepEqual(query(), { view: "home" });
listeners.get("popstate")({ state: null });
assert.equal(ui.section, "home");
assert.equal(ui.space, null);
assert.equal(ui.chat, null);
navigation.destroy();
assert.equal(listeners.size, 0);
console.log(
  "Navigation controller: legacy routes, destination privacy, history snapshots, deep-link URLs, back handling and listener cleanup passed.",
);
