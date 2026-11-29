import {i18nText,i18nTemplate,i18nLocale,withLanguage} from '../web/i18n.js';
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import {
  chatContext,
  contextTint,
  conversationContext,
  matchesContext,
  matchesSpace,
  contextSpaces,
  contactContexts,
  contactInSpace,
  selectContacts,
  visibleStories,
  initializeCommunication,
} from "../web/communication-model.js";
import { isSpaceMember } from "../web/conversation-following.js";
const roles = [{ id: "work" }, { id: "hobby" }];
assert.equal(chatContext({ activeRole: "personal" }, roles), "personal");
assert.equal(chatContext({ activeRole: "work" }, roles), "work");
assert.equal(
  chatContext({ activeRole: "work", chatContext: "personal" }, roles),
  "personal",
);
assert.equal(
  chatContext({ activeRole: "missing", chatContext: "missing" }, roles),
  "personal",
);
const spaces = [
  { id: "office", roleId: "work", membership: "member" },
  { id: "club", roleId: "hobby", membership: "admin" },
  { id: "public", roleId: "personal", membership: "none" },
];
const people = [
  {
    id: "a",
    name: "Анна",
    roleId: "work",
    contextIds: ["personal", "work"],
    tags: ["Друзья", "Коллеги"],
    memberships: [{ spaceId: "office", role: "Дизайнер" }],
    status: "онлайн",
  },
  {
    id: "b",
    name: "Борис",
    roleId: "personal",
    contextIds: [],
    tags: [],
    status: "недавно",
  },
  {
    id: "c",
    name: "Вера",
    roleId: "work",
    saved: false,
    spaceIds: ["office"],
    status: "онлайн",
  },
  {
    id: "d",
    name: "Глеб",
    roleId: "work",
    tags: ["Коллеги"],
    status: "недавно",
  },
];
const before = JSON.stringify({ people, spaces });
assert.deepEqual(
  selectContacts(people, { context: "work" }).map((p) => p.id),
  ["a", "d"],
);
assert.deepEqual(
  selectContacts(people, { context: "personal" }).map((p) => p.id),
  ["a"],
);
assert.deepEqual(
  selectContacts(people, { context: "unassigned" }).map((p) => p.id),
  ["b"],
);
assert.deepEqual(
  selectContacts([...people, people[0]], { tag: "Коллеги", online: true }).map(
    (p) => p.id,
  ),
  ["a"],
);
assert.deepEqual(
  selectContacts(people, {
    space: "office",
    role: "Дизайнер",
    query: " АННА ",
  }).map((p) => p.id),
  ["a"],
);
assert.equal(
  contactInSpace(people[3], "office"),
  false,
  "a matching profile never implies membership",
);
assert.equal(
  contactInSpace(people[2], "office"),
  true,
  "unsaved people still appear as members",
);
assert.equal(JSON.stringify({ people, spaces }), before);
assert.deepEqual(contactContexts({ roleId: "work" }), ["work"]);
assert.deepEqual(
  contextSpaces(spaces, "all").map((s) => s.id),
  ["office", "club"],
);
assert.deepEqual(
  contextSpaces(spaces, "work").map((s) => s.id),
  ["office"],
);
assert.equal(
  chatContext({ chatContext: "all" }, roles),
  "personal",
  "legacy all maps to the main profile",
);
assert.deepEqual(
  contextSpaces(spaces, "personal").map((s) => s.id),
  ["office", "club"],
);
assert(
  matchesContext({ kind: "direct", roleId: "work" }, "personal", spaces),
  "main profile shows every chat",
);
const direct = {
  id: "a",
  kind: "direct",
  spaceId: "office",
  roleId: "personal",
};
assert.equal(conversationContext(direct, spaces), "personal");
assert.equal(matchesContext(direct, "work", spaces), false);
assert.equal(
  conversationContext(
    { kind: "group", spaceId: "office", roleId: "personal" },
    spaces,
  ),
  "work",
);
const state = {
  profile: { id: "self" },
  roles,
  contacts: structuredClone(people),
  spaces: structuredClone(spaces),
  chats: [direct],
  settings: { activeRole: "work" },
  stories: [
    { id: "person", roleId: "work", spaceId: "office", contactId: "a" },
    { id: "space", publisherType: "space", spaceId: "office" },
    { id: "outside", publisherType: "space", spaceId: "public" },
  ],
};
initializeCommunication(state);
const snapshot = JSON.stringify(state);
initializeCommunication(state);
assert.equal(JSON.stringify(state), snapshot);
assert.deepEqual(
  visibleStories(state, "work").map((s) => s.id),
  ["person"],
);
assert.deepEqual(
  visibleStories(state, "work", "spaces").map((s) => s.id),
  ["space"],
);
assert.deepEqual(
  visibleStories(state, "personal", "spaces").map((s) => s.id),
  ["space"],
);
assert.equal(state.contacts[2].saved, false);
assert.notEqual(contextTint("personal"), contextTint("astra"));
// Mutations are exercised with a failed save as well as the successful path.
const source = fs.readFileSync(
  new URL("../web/app.js", import.meta.url),
  "utf8",
);
let fail = false,
  opened;
const ctx = {
  state,
  ui: { section: "chats", folder: "all" },
  roles: () =>
    [{ id: "personal" }, ...roles].map((r) => ({
      ...r,
      profile: { name: r.id },
    })),
  contactContexts,
  isSpaceMember,
  viewingContext: () => chatContext(state.settings, roles),
  persist: async () => {
    if (fail) throw Error("offline");
  },
  go: (section, data) => {
    opened = { section, ...data };
  },
  closeSheet: () => {},
  render: () => {},
  contactContextPicker: () => {},
  actions: {
    chat: (el) => {
      opened = { existing: el.dataset.id };
    },
  },
  person: () => people[0],
  esc: (x) => x,
  contextMark: () => "",
  actionAnchor: null,
};
Object.assign(ctx,{i18nText,i18nTemplate,i18nLocale,withLanguage});
vm.createContext(ctx);
for (const name of [
  "chatListFilters",
  "selectRole",
  "toggleContactContext",
  "setContactSaved",
  "openPersonChat",
]) {
  const a = source.search(new RegExp("(?:async )?function " + name + "\\("));
  assert(a >= 0, name);
  const next = /\n(?:async )?function /.exec(source.slice(a + 1));
  vm.runInContext(source.slice(a, next ? a + 1 + next.index : undefined), ctx);
}
const filterValue = () => JSON.parse(JSON.stringify(ctx.chatListFilters()));
assert.deepEqual(filterValue(), {
  mainOnly: false,
  awaitingReply: false,
  spaceIds: [],
});
state.settings.chatFilters = {
  mainOnly: "true",
  awaitingReply: 1,
  spaceIds: "office",
};
assert.deepEqual(filterValue(), {
  mainOnly: false,
  awaitingReply: false,
  spaceIds: [],
});
state.spaces.push({ id: "hidden-office", membership: "member", demoHidden: true });
state.settings.chatFilters = {
  mainOnly: true,
  awaitingReply: true,
  spaceIds: ["office", "club", "public", "hidden-office", "missing"],
};
const savedFilters = state.settings.chatFilters;
const savedFilterSnapshot = JSON.stringify(savedFilters);
assert.deepEqual(filterValue(), {
  mainOnly: true,
  awaitingReply: true,
  spaceIds: ["office", "club"],
});
assert.equal(JSON.stringify(savedFilters), savedFilterSnapshot);
state.spaces.pop();
const chats = JSON.stringify(state.chats);
await ctx.selectRole("personal");
assert.equal(state.settings.chatContext, "personal");
assert.equal(state.settings.activeRole, "work");
assert.deepEqual(filterValue(), {
  mainOnly: false,
  awaitingReply: true,
  spaceIds: [],
});
assert.notEqual(state.settings.chatFilters, savedFilters);
assert.equal(JSON.stringify(savedFilters), savedFilterSnapshot);
assert.equal(JSON.stringify(state.chats), chats);
await ctx.toggleContactContext("a", "hobby");
assert(state.contacts[0].contextIds.includes("hobby"));
assert.equal(JSON.stringify(state.chats), chats);
await ctx.setContactSaved("a", false);
assert(!selectContacts(state.contacts).some((p) => p.id === "a"));
assert(state.contacts.some((p) => p.id === "a"));
assert.equal(JSON.stringify(state.chats), chats);
await ctx.setContactSaved("a", true);
assert(selectContacts(state.contacts).some((p) => p.id === "a"));
await ctx.selectRole("all");
await ctx.openPersonChat("a", "hobby");
assert.equal(opened.existing, "a");
assert.equal(JSON.stringify(state.chats), chats);
await ctx.openPersonChat("b");
assert.equal(state.chats.at(-1).roleId, "personal");
await ctx.openPersonChat("c", "hobby");
assert.equal(state.chats.at(-1).roleId, "hobby");
assert.equal(state.contacts[1].saved, true);
assert.deepEqual(Array.from(state.contacts[1].contextIds), []);
fail = true;
state.settings.chatFilters = {
  mainOnly: true,
  awaitingReply: true,
  spaceIds: ["office", "club"],
};
const priorFilters = state.settings.chatFilters;
const prior = JSON.stringify(state);
await assert.rejects(() => ctx.selectRole("work"), /offline/);
assert.equal(JSON.stringify(state), prior);
assert.equal(state.settings.chatFilters, priorFilters);
await assert.rejects(() => ctx.toggleContactContext("a", "work"), /offline/);
assert.equal(JSON.stringify(state), prior);
await assert.rejects(() => ctx.setContactSaved("a", false), /offline/);
assert.equal(JSON.stringify(state), prior);
await assert.rejects(() => ctx.openPersonChat("d", "work"), /offline/);
assert.equal(JSON.stringify(state), prior);
delete state.settings.chatFilters;
const withoutFilters = JSON.stringify(state);
await assert.rejects(() => ctx.selectRole("work"), /offline/);
assert.equal(JSON.stringify(state), withoutFilters);
assert.equal(Object.hasOwn(state.settings, "chatFilters"), false);
console.log(
  "Communication contexts: saved contacts vs members, multiple contexts without duplicates, independent filters, sender preservation, story publishers, legacy defaults and failed-save recovery passed.",
);

assert(matchesSpace({ spaceId: "personal" }, "personal"));
assert(!matchesSpace({ spaceId: "personal" }, "none"));
assert(matchesSpace({ spaceId: "" }, "none"));
