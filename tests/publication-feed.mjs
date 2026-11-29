import assert from "node:assert/strict";
import fs from "node:fs";
import {
  createPublicationFeed,
  publicationFormats,
  shortFormats,
  shortCount,
} from "../web/publication-model.js";
import { createPublicationRenderer } from "../web/publication-view.js";

const kits = JSON.parse(
  fs.readFileSync(new URL("../web/shorts.json", import.meta.url), "utf8"),
);
const state = {
  profile: { id: "lina" },
  posts: [
    {
      id: "plain",
      author: "lina",
      text: "Моя запись",
      images: ["image.jpg"],
      comments: [],
      likes: 0,
    },
  ],
  spaces: [...new Set(kits.map((kit) => kit.spaceId).filter(Boolean))].map(
    (id) => ({
      id,
      name: id,
      members: 12,
      roleId: "personal",
      hub: { posts: [] },
    }),
  ),
  bookmarks: [],
};
const ui = {
  section: "shorts",
  shortSteps: {},
  shortActive: null,
  shortContext: null,
  shortImmersive: false,
};
const allPosts = () => [
  ...state.posts,
  ...state.spaces.flatMap((space) => space.hub?.posts || []),
];
const getPost = (id) => allPosts().find((post) => post.id === id);
let eventInitializations = 0,
  viewportSyncs = 0;
const feed = createPublicationFeed({
  getState: () => state,
  ui,
  getKits: () => kits,
  getPost,
  getPosts: allPosts,
  canView: (post) => !!post && !post.denied,
  audience: (post) => post.audience || "public",
  initializeEvents: () => eventInitializations++,
  createHub: () => ({ posts: [] }),
});
feed.initialize();
feed.initializePublications();
assert.equal(eventInitializations, 1);
assert.equal(getPost("plain").short.format, "record");
assert.equal(getPost("plain").short.slides[0].body, "Моя запись");
assert.equal(getPost("plain").allowRecommendations, false);
assert.equal(
  new Set(allPosts().map((post) => post.id)).size,
  allPosts().length,
);
const update = feed.posts()[0];
assert.equal(update.short.format, "update");
assert(
  feed
    .posts()
    .every(
      (post) =>
        post.allowRecommendations &&
        post.audience === "public" &&
        !post.short.demoArchived,
    ),
);
const snapshot = JSON.stringify(state);
feed.initialize();
feed.initializePublications();
assert.equal(JSON.stringify(state), snapshot);
assert.equal(publicationFormats[0][0], "record");
assert(!publicationFormats.some(([id]) => id === "thought"));
assert(shortFormats.some(([id]) => id === "thought"));
assert.equal(shortCount(999), "999");
assert.equal(shortCount(1200), "1,2K");

const post = feed
  .posts()
  .find(
    (item) => item.short.slides.length > 1 && item.short.format !== "update",
  );
ui.shortSteps[post.id] = 999;
assert.equal(feed.step(post), post.short.slides.length - 1);
ui.shortSteps[post.id] = -2;
assert.equal(feed.step(post), 0);
ui.shortSteps[post.id] = 0;
ui.shortContext = post.id;
assert.deepEqual(
  feed.posts().map((item) => item.id),
  [post.id],
);
post.denied = true;
assert.deepEqual(feed.posts(), []);
delete post.denied;
ui.shortContext = "missing";
assert.deepEqual(feed.posts(), []);
ui.shortContext = null;

const renderer = createPublicationRenderer({
  getState: () => state,
  ui,
  posts: feed.posts,
  step: feed.step,
  person: (id) => ({ name: id || "Автор", avatar: "assets/avatar-lina.jpg" }),
  spaceMark: (space) => `<i>${space.id}</i>`,
  canView: (post) => !!post && !post.denied,
  audience: (post) => post.audience || "public",
  votePending: (id) => id === "pending",
  giftStatus: (id) => `<i data-gift="${id}"></i>`,
  sectionHeader: (label, controls) => `<header>${label}${controls}</header>`,
  syncViewport: () => viewportSyncs++,
});
let cards = 0;
for (const post of allPosts()) {
  const before = JSON.stringify(post);
  for (let step = 0; step < post.short.slides.length; step++) {
    ui.shortSteps[post.id] = step;
    for (const immersive of [false, true]) {
      ui.shortImmersive = immersive;
      const card = renderer.card(post, post.id);
      assert(card.includes(`data-short="${post.id}"`));
      assert.match(card, /class="short-paper"/);
      assert.equal(card.includes('class="short-source '), !immersive);
      assert.doesNotMatch(card, /undefined|null/);
      cards++;
    }
    const preview = renderer.slide(post, step, true);
    assert.match(preview, /short-step-content/);
  }
  assert.equal(
    JSON.stringify(post),
    before,
    "rendering never modifies publication data",
  );
}
assert(cards > 50);
ui.shortContext = post.id;
ui.shortActive = post.id;
ui.shortImmersive = true;
assert.match(renderer.view(), /short-reader-frame/);
assert.equal(viewportSyncs, 1);
ui.shortImmersive = false;
assert.match(renderer.view(), /Live/);
ui.shortContext = "missing";
assert.match(renderer.view(), /Публикация недоступна/);
ui.shortContext = null;
assert.match(
  renderer.sources([
    { title: "Безопасная ссылка", url: "https://example.test/?a=1&b=2" },
    { title: "Нельзя", url: "javascript:alert(1)" },
    { url: "broken" },
  ]),
  /a=1&amp;b=2/,
);
assert.doesNotMatch(
  renderer.sources([{ title: "Нельзя", url: "javascript:alert(1)" }]),
  /Нельзя|javascript/,
);
assert.equal(renderer.sources([]), "");
const ballot = {
  id: "pending",
  short: {
    format: "perspectives",
    perspectiveVotes: [20, 30],
    perspectiveVote: 0,
  },
};
assert.match(
  renderer.voteControl(ballot, 1),
  /aria-pressed="true" aria-disabled="true"/,
);
assert.match(renderer.voteControl(ballot, 1), /40%/);
const imagePost = getPost("plain");
state.bookmarks.push(imagePost.id);
const html = renderer.postCard(imagePost);
assert.match(html, /data-gift="lina"/);
assert.match(html, /data-action="bookmark"[^>]+aria-pressed="true"/);
assert.match(html, /data-action="photo"/);
imagePost.denied = true;
assert.equal(renderer.postCard(imagePost), "");
console.log(
  `Publication feed: immutable rendering of ${cards} format/slide states, idempotent initialization, access filtering, scoped reading, safe sources, ballot accessibility and shared post cards passed.`,
);
