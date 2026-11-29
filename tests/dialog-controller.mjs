import assert from "node:assert/strict";
import { createDialogs } from "../web/dialogs.js";
import { esc, ibtn } from "../web/ui-kit.js";

const events = new Map(),
  visualEvents = new Map(),
  focus = [];
const eventHost = (registry) => ({
  addEventListener: (name, listener) => registry.set(name, listener),
  removeEventListener: (name, listener) => {
    assert.equal(registry.get(name), listener);
    registry.delete(name);
  },
});
const element = (
  name,
  box = { left: 0, top: 0, right: 360, bottom: 240, width: 360, height: 240 },
) => ({
  name,
  style: {},
  attrs: {},
  isConnected: true,
  scrollTop: 0,
  getBoundingClientRect: () => box,
  focus: (options) => focus.push({ name, options }),
  matches: () => false,
  setAttribute(key, value) {
    this.attrs[key] = value;
  },
  removeAttribute(key) {
    delete this.attrs[key];
  },
  contains: (child) => child?.parent === name,
  querySelector: () => element(name + "-button"),
});
let markup = "",
  sheet = null,
  menu = null,
  editor = null,
  lightbox = null;
const overlays = {
  childElementCount: 0,
  get innerHTML() {
    return markup;
  },
  set innerHTML(value) {
    markup = value;
    this.childElementCount = value ? 1 : 0;
    sheet = value.includes('class="sheet ') ? element("sheet") : null;
    menu = value.includes('class="context-menu ')
      ? element("menu", {
          left: 0,
          top: 0,
          right: 180,
          bottom: 120,
          width: 180,
          height: 120,
        })
      : null;
    editor = value.includes('class="editor-panel ') ? element("editor") : null;
    lightbox = value.includes('class="lightbox"') ? element("lightbox") : null;
  },
  querySelector: (selector) =>
    selector === ".sheet"
      ? sheet
      : selector === ".context-menu"
        ? menu
        : selector === ".editor-panel"
          ? editor
          : selector === "button"
            ? lightbox?.querySelector("button")
            : null,
};
const trigger = element("trigger"),
  doc = { activeElement: trigger, body: { style: {} } };
const win = {
  ...eventHost(events),
  innerWidth: 400,
  innerHeight: 800,
  visualViewport: {
    ...eventHost(visualEvents),
    width: 400,
    height: 800,
    offsetLeft: 0,
    offsetTop: 0,
  },
};
let actionAnchor = {
    action: "edit-career",
    element: trigger,
    rect: { left: 350, right: 390, top: 20, bottom: 56 },
  },
  draft = false,
  resets = 0,
  renders = 0;
const dialogs = createDialogs({
  app: { getBoundingClientRect: () => ({ left: 0, right: 400 }) },
  overlays,
  window: win,
  document: doc,
  viewportSizing: { toCssPixels: (n) => n, toCssRect: (r) => r },
  esc,
  ibtn,
  getActionAnchor: () => actionAnchor,
  hasAppearanceDraft: () => draft,
  resetAppearanceDraft: () => {
    draft = false;
    resets++;
  },
  render: () => renders++,
});
dialogs.closeSheet();
assert.equal(resets, 0);
dialogs.showSheet("Карьера", "<form><input></form>");
assert.match(markup, /role="dialog" aria-modal="true"/);
assert.doesNotMatch(markup, /sheet-compact/);
assert.equal(sheet.style.top, "66px");
assert.equal(sheet.style.left, "24px");
assert.equal(doc.body.style.overflow, "hidden");
assert.equal(focus.at(-1).name, "sheet");
win.visualViewport.height = 300;
visualEvents.get("resize")();
assert.equal(sheet.style.maxHeight, "268px");
win.visualViewport.height = 800;
actionAnchor = {
  ...actionAnchor,
  element: { parent: "sheet" },
  rect: { right: 300, top: 500, bottom: 550 },
};
dialogs.showSheet("Продолжение", "<form></form>");
assert.equal(
  sheet.style.top,
  "66px",
  "nested sheets preserve their original anchor",
);
dialogs.closeSheet();
assert.equal(doc.body.style.overflow, "");
assert.equal(focus.at(-1).name, "trigger");

actionAnchor = {
  action: "gift",
  element: trigger,
  rect: { right: 390, top: 20, bottom: 56 },
};
dialogs.showSheet("Подарок", "<p>Подарок</p>", {
  className: "gift-viewer-sheet",
  centered: true,
});
assert.match(markup, /sheet-compact gift-viewer-sheet/);
assert.equal(sheet.style.top, "280px");
dialogs.closeSheet();

actionAnchor = {
  action: "main-menu",
  element: trigger,
  rect: { right: 390, top: 20, bottom: 56 },
};
dialogs.showSheet("Меню", "<button>Язык</button>");
assert.ok(menu);
assert.equal(menu.style.left, "210px");
assert.equal(menu.style.top, "62px");
assert.equal(trigger.attrs["aria-expanded"], "true");
assert.equal(focus.at(-1).name, "menu-button");
draft = true;
dialogs.closeSheet();
assert.equal(trigger.attrs["aria-expanded"], undefined);
assert.equal(renders, 1);
assert.equal(draft, false);
actionAnchor = { ...actionAnchor, rect: { right: 390, top: 720, bottom: 760 } };
dialogs.showPopover("Меню", "<button>Язык</button>");
assert.equal(menu.style.top, "594px");
dialogs.closeSheet();

actionAnchor = null;
dialogs.showPopover("Без привязки", "<p>Информация</p>");
assert.ok(sheet);
assert.equal(sheet.style.top, "280px");
dialogs.closeSheet();
dialogs.showEditor("Публикация", "<input>");
assert.equal(focus.at(-1).name, "editor-button");
editor.scrollTop = 124;
const focused = focus.length;
dialogs.showEditor("Публикация", "<textarea></textarea>");
assert.equal(editor.scrollTop, 124);
assert.equal(focus.length, focused);
dialogs.closeSheet();
doc.activeElement = element("input");
doc.activeElement.matches = () => true;
dialogs.showSheet("Форма", "<form></form>");
const beforeClose = focus.length;
dialogs.closeSheet();
assert.equal(
  focus.length,
  beforeClose,
  "closing a dialog does not reopen the keyboard",
);
doc.activeElement = trigger;
dialogs.photo('assets/photo.jpg?x="&y=1');
assert.match(markup, /class="lightbox"/);
assert.match(markup, /x=&quot;&amp;y=1/);
assert.equal(focus.at(-1).name, "lightbox-button");
dialogs.closeSheet();
assert.equal(focus.at(-1).name, "trigger");
dialogs.destroy();
assert.equal(events.size, 0);
assert.equal(visualEvents.size, 0);
console.log(
  "Dialog controller: anchored and centered placement, nested forms, menu focus, editor scroll, photo escaping, keyboard-safe dismissal and listener cleanup passed.",
);
