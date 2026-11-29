import assert from "node:assert/strict";
import { createProfileIdentity } from "../web/profile-identity.js";
import { createProfilePages } from "../web/profile-view.js";

const person = (name, extra = {}) => ({
  name,
  username: "example",
  occupation: "Дизайнер",
  bio: "Описание",
  about: "О себе",
  city: "Казань",
  avatar: "assets/avatar-lina.jpg",
  website: "https://example.test",
  experience: [{ title: "Дизайнер", company: "Studio", period: "2024" }],
  skills: ["UX"],
  openToWork: true,
  ...extra,
});
const state = {
  profile: person("Лина Орлова", { id: "lina" }),
  roles: [
    {
      id: "astra",
      label: "Работа",
      profile: person("Лина Орлова", {
        avatar: "assets/avatar-anna.jpg",
        occupation: "Сценограф",
        preferences: {
          showMainProfile: false,
          profileAccess: { audience: "everyone" },
        },
      }),
    },
    {
      id: "creator",
      label: "Клуб",
      profile: person("Лина Орлова", {
        avatar: "assets/avatar-eva.jpg",
        preferences: { profileAccess: { audience: "nobody" } },
      }),
    },
    { id: "retired", demoHidden: true, profile: person("Скрытая роль") },
  ],
  contacts: [
    person("Анна", {
      id: "anna",
      saved: true,
      spaceIds: ["club"],
      privacy: { showCareer: false, showSpaces: true },
    }),
    {
      id: "received",
      name: "Секретное основное имя",
      avatar: "secret-main.jpg",
      about: "Секретная биография",
      saved: false,
      presentation: {
        ref: "sub:reader",
        kind: "subprofile",
        name: "Аня из клуба",
        occupation: "Читательница",
        avatar: "reader.jpg",
        spaceIds: ["club"],
      },
    },
  ],
  settings: {
    activeRole: "personal",
    profileAccess: { audience: "everyone" },
    profileNotifications: { personal: false },
  },
  following: [],
  spaces: [
    {
      id: "club",
      name: "Книжный клуб",
      description: "Обсуждения",
      visibility: "public",
      roleId: "astra",
      membership: "member",
    },
    {
      id: "private",
      name: "Рабочие секреты",
      description: "Только для команды",
      visibility: "private",
      roleId: "astra",
      membership: "member",
    },
    {
      id: "retired",
      demoHidden: true,
      name: "Скрытое пространство",
      visibility: "public",
      membership: "member",
    },
  ],
};
const visitor = person("Артём", { id: "artem", about: "Пример профиля" });
const ui = {
  section: "profile",
  profile: "lina",
  tab: "wall",
  guest: false,
  profilePreview: false,
  profilePair: "",
  settingsRole: "personal",
};
const identity = createProfileIdentity({ getState: () => state, ui, visitor });
const posts = [
  { id: "own", author: "lina", images: ["own.jpg"] },
  { id: "work", author: "lina", roleId: "astra", images: ["work.jpg"] },
  { id: "club-post", author: "lina", spaceId: "club" },
  { id: "anna-post", author: "anna" },
  { id: "hidden-post", author: "lina", hidden: true },
];
let sheet, assistantContext, spaceSelection;
const pages = createProfilePages({
  getState: () => state,
  ui,
  identity,
  showPopover: (title, html) => {
    sheet = { title, html };
  },
  postCard: (post) => `<article data-post="${post.id}"></article>`,
  canViewPublication: (post) => !post.hidden,
  allPosts: () => posts,
  personaSpaces: (id) => state.spaces.filter((s) => s.roleId === id),
  spaceMark: () => '<i class="space-mark"></i>',
  renderSpaceDirectory: (spaces, own) => {
    spaceSelection = { ids: spaces.map((s) => s.id), own };
    return '<div class="directory"></div>';
  },
  notificationsMuted: () =>
    state.settings.profileNotifications[identity.profileRoleId()] === false,
  assistantView: (context) => {
    assistantContext = context;
    return '<div class="assistant-view"></div>';
  },
  giftStatus: (id, options = {}) =>
    `<i data-gift="${id}:${options.placement || "name"}"></i>`,
  giftShelf: (context) =>
    `<div data-gift-shelf="${context.type}:${context.id}"></div>`,
  contextMark: (id) => `<i data-context="${id}"></i>`,
  colleague: () => state.contacts[0],
});

const before = JSON.stringify(state);
assert.deepEqual(identity.identityContexts(), ["personal", "astra", "creator"]);
assert.equal(identity.roles()[1].profile.name, "Лина О.");
assert.equal(
  identity.roles()[1].profile.avatar,
  "assets/lina-production-designer.webp",
);
assert.equal(identity.roles()[2].profile.name, "Lina");
assert.equal(identity.roles()[2].profile.avatar, "assets/lina-book-club.webp");
assert.equal(identity.lookupPerson("hub:club").name, "Книжный клуб");
assert.equal(identity.lookupPerson("missing").id, "lina");
assert.equal(identity.lookupPerson("artem"), visitor);
assert.equal(identity.lookupPerson("sub:missing").name, "Профиль недоступен");
assert.equal(identity.lookupPerson("received").name, "Аня из клуба");
assert.equal(identity.lookupPerson("received").about, undefined);
assert.equal(identity.owner(), true);
assert.equal(identity.ownsViewedProfile(), true);
assert.equal(identity.profileView("astra"), "sub:astra");
assert.equal(identity.profileView("personal"), "lina");
assert.equal(identity.selectedIdentity().roleId, "personal");
state.settings.activeRole = "missing";
assert.equal(identity.activeRole().id, "personal");
state.settings.activeRole = "astra";
assert.equal(identity.activeProfile().occupation, "Сценограф");
assert.equal(identity.profileView(), "sub:astra");
state.settings.activeRole = "personal";

let html = pages.view();
assert.match(html, /data-gift="lina:avatar"/);
assert.match(html, /data-gift="lina:name"/);
assert.match(html, /data-gift-shelf="profile:lina"/);
assert.match(html, /profile-notifications-muted/);
assert.match(html, /data-action="edit-profile"/);
assert.match(html, /data-action="new-post"/);
assert.match(html, /data-post="own"/);
assert.doesNotMatch(
  html,
  /data-post="(?:work|club-post|anna-post|hidden-post)"/,
);
assert.equal((html.match(/role="tab" /g) || []).length, 3);
assert.doesNotMatch(
  html.match(/role="tablist"[\s\S]*?<\/div>/)[0],
  /gift-|Подарки/,
);
assert(
  html.indexOf("profile-shortcut-spaces") <
    html.indexOf("profile-shortcut-saved"),
);
ui.tab = "media";
html = pages.view();
assert.match(html, /src="own.jpg"/);
assert.doesNotMatch(html, /work.jpg/);
ui.tab = "assistants";
assert.match(pages.view(), /assistant-view/);
assert.deepEqual(assistantContext, {
  type: "profile",
  id: "lina",
  readOnly: false,
});
ui.tab = "spaces";
pages.view();
assert.deepEqual(spaceSelection, { ids: ["club", "private"], own: true });
ui.tab = "about";
html = pages.view();
assert.match(html, /О себе/);
assert.match(html, /https:\/\/example.test/);
ui.tab = "career";
html = pages.view();
assert.match(html, /Studio/);
assert.match(html, /data-action="edit-career"/);
pages.identityPicker();
assert.equal(sheet.title, "Выбрать профиль");
assert.match(sheet.html, /data-id="astra"/);
assert.doesNotMatch(sheet.html, /Скрытая роль/);
assert.equal(
  JSON.stringify(state),
  before,
  "profile lookup and rendering do not modify identity data",
);

Object.assign(ui, { profile: "sub:astra", tab: "wall", guest: false });
assert.equal(identity.owner(), false);
assert.equal(identity.ownsViewedProfile(), true);
assert.equal(identity.relatedProfile().allowed, true);
html = pages.view();
assert.match(html, /Сценограф/);
assert.match(html, /data-id="private"/);
assert.doesNotMatch(html, /data-gift=|profile-shortcut-saved/);
Object.assign(ui, { guest: true, profilePreview: true });
assert.equal(identity.relatedProfile().allowed, false);
html = pages.view();
assert.match(html, /profile-guest-toolbar/);
assert.match(html, /profile-avatar-private/);
assert.doesNotMatch(
  html,
  /data-id="private"|profile-notifications-muted|data-action="edit-profile"/,
);
state.roles[0].profile.preferences.showMainProfile = true;
assert.equal(identity.relatedProfile().allowed, true);
assert.match(pages.view(), /data-action="profile-pair-switch"/);
state.settings.profileAccess.audience = "nobody";
assert.equal(identity.relatedProfile().allowed, false);
state.settings.profileAccess.audience = "everyone";
Object.assign(ui, { profile: "lina", profilePair: "sub:astra" });
assert.equal(identity.relatedProfile().id, "sub:astra");
assert.equal(identity.relatedProfile().main, false);
state.roles[0].profile.preferences.showMainProfile = false;
assert.equal(identity.relatedProfile(), null);
Object.assign(ui, { profile: "sub:creator", profilePreview: true });
html = pages.view();
assert.match(html, /Профиль закрыт/);
assert.doesNotMatch(html, /profile-header/);

Object.assign(ui, {
  profile: "anna",
  guest: true,
  profilePreview: false,
  tab: "assistants",
});
html = pages.view();
assert.equal(ui.tab, "wall");
assert.match(html, /data-post="anna-post"/);
assert.doesNotMatch(
  html,
  /profile-notifications-muted|profile-shortcut-saved|profile-shortcut-assistants/,
);
ui.tab = "career";
assert.match(pages.view(), /Карьера доступна по запросу/);
state.contacts[0].privacy.showSpaces = false;
ui.tab = "spaces";
pages.view();
assert.equal(ui.tab, "wall");
Object.assign(ui, { profile: "received", tab: "wall" });
html = pages.view();
assert.match(html, /Аня из клуба/);
assert.match(html, /data-action="contact-save"/);
assert.doesNotMatch(
  html,
  /Секретное основное имя|Секретная биография|secret-main.jpg/,
);
Object.assign(ui, { profile: "missing" });
assert.match(pages.view(), /Профиль недоступен/);
Object.assign(ui, {
  section: "settings",
  profile: "lina",
  settingsRole: "creator",
  guest: false,
});
assert.equal(identity.selectedIdentity().roleId, "creator");
assert.equal(
  identity.identityPreferences("creator").profileAccess.audience,
  "nobody",
);
console.log(
  "Profile controllers: role lookup, immutable presentations, shared shelves, owner controls, private subprofiles, main-profile links, scoped posts and contact isolation passed.",
);
