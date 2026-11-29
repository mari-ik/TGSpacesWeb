import assert from "node:assert/strict";
import { createLiveController } from "../web/live-controller.js";

const ui = {
    section: "shorts",
    shortSteps: {},
    shortActive: "one",
    shortContext: null,
    shortImmersive: false,
  },
  listeners = new Map(),
  trace = [],
  observers = [];
const posts = [
  {
    id: "one",
    short: {
      format: "longread",
      title: "Первый",
      type: "Лонгрид",
      slides: [
        { title: "Начало", body: "Текст" },
        { title: "Продолжение", body: "Ещё текст" },
      ],
    },
  },
  {
    id: "two",
    short: {
      format: "serial",
      title: "Сериал",
      slides: [
        {
          label: "Глава 1",
          title: "Глава первая",
          detail: "Один абзац\n\nДругой абзац",
        },
      ],
    },
  },
  {
    id: "ballot",
    short: {
      format: "perspectives",
      title: "Вопрос",
      slides: [{ title: "Вопрос" }, { title: "Да" }, { title: "Нет" }],
      perspectiveVotes: [20, 30],
    },
  },
];
const getPost = (id) => posts.find((post) => post.id === id),
  articles = posts.map((post, index) => ({
    dataset: { short: post.id },
    offsetTop: index * 800,
    setPointerCapture: (id) => trace.push(["capture", id]),
    outerHTML: "",
  }));
const source = { innerHTML: "" },
  rail = { innerHTML: "" },
  feed = {
    children: articles,
    firstElementChild: articles[0],
    querySelector: (selector) =>
      articles.find((article) =>
        selector.includes(`"${article.dataset.short}"`),
      ),
    scrollTo: (options) => trace.push(["scroll", options]),
  };
const app = {
  querySelector: (selector) =>
    selector === ".short-feed"
      ? feed
      : selector === ".short-fixed-source"
        ? source
        : selector === ".short-fixed-actions"
          ? rail
          : articles.find((article) =>
              selector.includes(`"${article.dataset.short}"`),
            ),
};
const editorBack = {
    innerHTML: "",
    setAttribute: (...args) => trace.push(["editor-attribute", ...args]),
  },
  editorPanel = { scrollTop: 0 };
const overlays = {
  childElementCount: 0,
  children: [],
  querySelector: (selector) =>
    selector === ".editor-header button"
      ? editorBack
      : selector === ".editor-panel"
        ? editorPanel
        : null,
};
const doc = {
  addEventListener: (name, handler) => listeners.set(name, handler),
  removeEventListener: (name, handler) => {
    assert.equal(listeners.get(name), handler);
    listeners.delete(name);
  },
  querySelectorAll: () => [],
};
const win = {
  location: {
    href: "https://example.test/?view=shorts",
    origin: "https://example.test",
  },
  CSS: { escape: (value) => value },
  history: { state: null, back: () => trace.push(["history-back"]) },
  IntersectionObserver: class {
    constructor(callback, options) {
      this.callback = callback;
      this.options = options;
      this.observed = [];
      this.disconnected = false;
      observers.push(this);
    }
    observe(element) {
      this.observed.push(element);
    }
    disconnect() {
      this.disconnected = true;
    }
  },
};
for (const method of ["pushState", "replaceState"])
  win.history[method] = (state, title, url) => {
    win.history.state = structuredClone(state);
    win.location.href = String(url);
    trace.push([method, structuredClone(state), String(url)]);
  };
let persist = async () => {},
  writes = 0;
const controller = createLiveController({
  ui,
  app,
  overlays,
  window: win,
  document: doc,
  getPost,
  canView: (post) => !!post && !post.denied,
  feed: {
    posts: () => posts,
    step: (post) =>
      Math.min(
        post.short.slides.length - 1,
        Math.max(0, ui.shortSteps[post.id] || 0),
      ),
  },
  renderer: {
    card: (post) => `<article>${post.id}</article>`,
    source: (post) => "source:" + post.id,
    rail: (post) => "rail:" + post.id,
    sources: () => "",
    voteControl: () => "",
  },
  navigation: {
    go: (section, changes) => {
      Object.assign(ui, { section }, changes);
      trace.push(["go", section, changes]);
    },
    back: () => trace.push(["back"]),
    snapshot: () => structuredClone(ui),
    sync: () => trace.push(["sync"]),
  },
  render: (keep) => trace.push(["render", keep]),
  haptic: () => trace.push(["haptic"]),
  toast: (text) => trace.push(["toast", text]),
  persist: async () => {
    writes++;
    await persist();
  },
  showEditor: (...args) => trace.push(["editor", ...args]),
  showSheet: (...args) => trace.push(["sheet", ...args]),
  person: () => ({ name: "Автор" }),
  eventDetails: () => "<time>Событие</time>",
});

controller.open("missing");
assert.deepEqual(trace.pop(), ["toast", "Публикация недоступна"]);
controller.open("one", 999);
assert.equal(ui.shortSteps.one, 1);
assert.equal(ui.shortImmersive, true);
assert.equal(win.history.state.publicationReader, true);
ui.section = "profile";
controller.showStep("one", 0);
assert.equal(ui.section, "shorts");
assert.equal(ui.shortSteps.one, 0);
controller.showStep("one", 999);
assert.equal(ui.shortSteps.one, 1);
assert.equal(articles[0].outerHTML, "<article>one</article>");
controller.setupFeed();
assert.equal(observers.at(-1).options.threshold, 0.6);
assert.equal(observers.at(-1).observed.length, 3);
observers.at(-1).callback([{ isIntersecting: true, target: articles[1] }]);
assert.equal(ui.shortActive, "two");
assert.equal(source.innerHTML, "source:two");
assert.equal(rail.innerHTML, "rail:two");
ui.shortImmersive = false;
ui.shortActive = "one";
overlays.childElementCount = 1;
controller.enter("one");
assert.equal(ui.shortImmersive, false);
overlays.childElementCount = 0;
controller.enter("one");
assert.equal(ui.shortImmersive, true);
assert.equal(win.history.state.shortImmersive, true);
assert.equal(new URL(win.location.href).searchParams.get("step"), "1");
controller.exit();
assert.deepEqual(trace.at(-1), ["history-back"]);
win.history.state = null;
controller.exit();
assert.equal(ui.shortImmersive, false);
assert.deepEqual(trace.slice(-2), [["sync"], ["render", false]]);
controller.exit();
assert.deepEqual(trace.at(-1), ["back"]);
assert.deepEqual(
  Object.fromEntries(new URL(controller.url("one")).searchParams),
  { view: "shorts", short: "one", step: "1" },
);

const target = (article, control = false) => ({
  closest: (selector) =>
    selector === ".short-card" ? article : control ? {} : null,
  matches: (selector) => selector === ".short-card",
});
const pointer = (type, extra = {}) =>
  listeners.get(type)({
    isPrimary: true,
    button: 0,
    pointerId: 1,
    clientX: 100,
    clientY: 100,
    target: target(articles[0]),
    ...extra,
  });
ui.shortSteps.one = 0;
pointer("pointerdown");
pointer("pointerup", { clientX: 40 });
assert.equal(ui.shortSteps.one, 1);
assert(ui.shortSuppressClick > Date.now());
pointer("pointerdown");
pointer("pointercancel");
assert(ui.shortSuppressClick > Date.now());
ui.shortSteps.one = 0;
pointer("pointerdown", { target: target(articles[0], true) });
pointer("pointerup", { clientX: 40 });
assert.equal(
  ui.shortSteps.one,
  0,
  "interactive controls do not initiate swipes",
);
let prevented = 0;
const key = (key, extra = {}) =>
  listeners.get("keydown")({
    key,
    target: target(articles[0]),
    preventDefault: () => prevented++,
    ...extra,
  });
ui.shortSuppressClick = 0;
key("ArrowRight");
assert.equal(ui.shortSteps.one, 1);
key("ArrowDown");
assert.deepEqual(trace.at(-1), ["scroll", { top: 800, behavior: "smooth" }]);
key("ArrowUp");
assert.deepEqual(trace.at(-1), ["scroll", { top: 1600, behavior: "smooth" }]);
assert.equal(prevented, 3);
overlays.children = [{}];
key("ArrowLeft");
assert.equal(ui.shortSteps.one, 1);
overlays.children = [];
ui.shortImmersive = false;
listeners.get("click")({ target: target(articles[0]) });
assert.equal(ui.shortImmersive, true);
controller.readSerial(getPost("two"), 0);
assert.equal(editorBack.innerHTML.includes("<svg"), true);
assert.equal(editorPanel.scrollTop, 0);
assert.match(
  trace.findLast((item) => item[0] === "editor")[2],
  /<p>Один абзац<\/p><p>Другой абзац<\/p>/,
);
controller.read(getPost("one"));
assert.match(trace.findLast((item) => item[0] === "sheet")[2], /short-reader/);

const vote = (side) => ({ dataset: { id: "ballot", side: String(side) } }),
  ballot = getPost("ballot");
await controller.votePerspective(vote(0));
assert.deepEqual(ballot.short.perspectiveVotes, [21, 30]);
assert.equal(ballot.short.perspectiveVote, 0);
assert.equal(controller.votePending("ballot"), false);
const before = JSON.stringify(ballot),
  beforeWrites = writes;
await controller.votePerspective(vote(0));
assert.equal(writes, beforeWrites);
assert.equal(JSON.stringify(ballot), before);
persist = async () => {
  throw Error("offline");
};
await assert.rejects(() => controller.votePerspective(vote(1)), /offline/);
assert.equal(JSON.stringify(ballot), before);
assert.equal(controller.votePending("ballot"), false);
let release;
persist = () =>
  new Promise((resolve) => {
    release = resolve;
  });
const pending = controller.votePerspective(vote(1));
assert.equal(controller.votePending("ballot"), true);
const pendingWrites = writes;
await controller.votePerspective(vote(0));
assert.equal(writes, pendingWrites);
release();
await pending;
assert.equal(controller.votePending("ballot"), false);
assert.deepEqual(ballot.short.perspectiveVotes, [20, 31]);
controller.destroy();
assert.equal(listeners.size, 0);
assert.equal(observers.at(-1).disconnected, true);
console.log(
  "Live controller: reader history, clamped slides, observer/chrome synchronization, swipe/control separation, keyboard navigation, serial reader, vote idempotence/rollback/concurrency and teardown passed.",
);
