import {i18nLocale,i18nText} from './i18n.js?v=233';
const memberRoles = new Set(["owner", "admin", "member"]);
const tones = {
  all: "#a4acb1",
  personal: "#99d6e8",
  astra: "#b69af2",
  north: "#8bc3a7",
  creator: "#d69cc5",
};
export function contextTint(id, roles = []) {
  const color = roles.find(role => role.id === id)?.gradientColor;
  return /^#[0-9a-f]{6}$/i.test(color || '') ? color : tones[id] || "#bda0f4";
}
export function contextGradient(id, roles = []) {
  if (id === 'personal') return 'none';
  return `linear-gradient(155deg, var(--profile-accent-strong), ${contextTint(id, roles)})`;
}
export function conversationNeedsReply(state, chat) {
  if (chat.kind === 'channel') return false;
  const profile = state.roles.find(role => role.id === chat.roleId)?.profile || state.profile;
  const names = new Set([profile.name, state.profile.name].filter(Boolean).map(name => name.split(' ')[0].toLocaleLowerCase(i18nLocale)));
  const handles = new Set([profile.username, state.profile.username].filter(Boolean).map(name => '@' + name.replace(/^@/, '').toLocaleLowerCase(i18nLocale)));
  const histories = Object.entries(state.messages).filter(([key]) => key === chat.id || key.startsWith(chat.id + ':'));
  return histories.some(([, history]) => {
    const messages = history.filter(message => !message.demoHidden);
    let lastOwn = -1;
    for (let i = 0; i < messages.length; i++) if (messages[i].own) lastOwn = i;
    return messages.slice(lastOwn + 1).some(message => {
      if (message.own) return false;
      if (chat.kind === 'direct') return true;
      if (message.mentions?.some(mention => (typeof mention === 'string' ? mention : mention.id) === state.profile.id)) return true;
      const replyId = typeof message.replyTo === 'string' ? message.replyTo : message.replyTo?.id;
      if (replyId && messages.some(original => original.id === replyId && original.own)) return true;
      const text = (message.text || '').toLocaleLowerCase(i18nLocale);
      const words = text.match(/@?[\p{L}\p{N}_]+/gu) || [];
      return words.some(word => handles.has(word)) || [...names].some(name => text.startsWith(name) && /^[\s,!?»:]/.test(text.slice(name.length)));
    });
  });
}
export function chatContext(settings, roles) {
  const valid = (id) => id === "personal" || roles.some((r) => !r.demoHidden && r.id === id);
  if (settings.chatContext === "all") return "personal";
  if (valid(settings.chatContext)) return settings.chatContext;
  return settings.activeRole !== "personal" && valid(settings.activeRole)
    ? settings.activeRole
    : "personal";
}
export function conversationContext(item, spaces) {

  if (item.kind === "direct") return item.roleId || "personal";
  return (
    spaces.find((s) => s.id === item.spaceId)?.roleId ||
    item.roleId ||
    "personal"
  );
}
export function matchesContext(item, context, spaces) {
  return (
    context === "all" ||
    context === "personal" ||
    conversationContext(item, spaces) === context
  );
}
export function matchesSpace(item, space = "all") {
  return (
    space === "all" ||
    (space === "none" ? !item.spaceId : item.spaceId === space)
  );
}
export function contextSpaces(spaces, context) {
  return spaces.filter(
    (s) =>
      !s.demoHidden &&
      memberRoles.has(s.membership) &&
      (context === "all" ||
        context === "personal" ||
        (s.roleId || "personal") === context),
  );
}
export function contactContexts(person) {
  return [
    ...new Set(
      Array.isArray(person.contextIds)
        ? person.contextIds
        : [person.roleId || "personal"],
    ),
  ];
}
export function contactInSpace(person, id) {
  return !!(
    person.memberships?.some((m) => m.spaceId === id) ||
    person.spaceIds?.includes(id)
  );
}
export function selectContacts(people, filters = {}) {
  const {
    context = "all",
    space = "all",
    tag = "all",
    role = "",
    online = false,
    query = "",
  } = filters;
  const seen = new Set(),
    needle = query.trim().toLocaleLowerCase("ru");
  return people
    .filter((p) => {
      if (p.saved === false || seen.has(p.id)) return false;
      seen.add(p.id);
      const contexts = contactContexts(p);
      return (
        (context === "all" ||
          (context === "unassigned"
            ? !contexts.length
            : contexts.includes(context))) &&
        (space === "all" || contactInSpace(p, space)) &&
        (tag === "all" || p.tags?.includes(tag)) &&
        (!role ||
          p.memberships?.some(
            (m) => (space === "all" || m.spaceId === space) && m.role === role,
          )) &&
        (!online || p.status === i18nText("онлайн")) &&
        [p.name, p.username, p.occupation]
          .filter(Boolean)
          .join(" ")
          .toLocaleLowerCase("ru")
          .includes(needle)
      );
    })
    .sort((a, b) => a.name.localeCompare(b.name, i18nLocale));
}
function spaceStoryExamples(state) {
  const worlds = state.spaces.filter(s => !s.demoHidden && s.hub?.demoWorldRevision);
  if (worlds.length) return worlds.map(s => ({
    id: 'context-story-' + s.id, publisherType: 'space', spaceId: s.id,
    image: s.logo, text: s.description, time: i18nText('Сегодня'),
    seen: !!state.settings.spaceStorySeen?.['context-story-' + s.id],
  }));
  return [
    [
      "travel",
      "assets/lake.jpg",
      i18nText("Выбираем маршрут на выходные. Детали — в чатах пространства."),
    ],
    [
      "astra-team",
      "assets/astra-logo.svg",
      i18nText("Сегодня собираем обратную связь по новому сценарию."),
    ],
    [
      "creator-blog",
      "assets/cover.jpg",
      i18nText("Новые идеи и разборы в нашем пространстве."),
    ],
  ]
    .filter(([id]) => state.spaces.some((s) => s.id === id))
    .map(([spaceId, image, text]) => ({
      id: "context-story-" + spaceId,
      publisherType: "space",
      spaceId,
      image,
      text,
      time: i18nText("Сегодня"),
      seen: !!state.settings.spaceStorySeen?.["context-story-" + spaceId],
    }));
}
export function visibleStories(state, context, tab = "conversations") {
  const spaces = contextSpaces(state.spaces, context);
  const stories =
    tab === "spaces"
      ? [
          ...state.stories,
          ...spaceStoryExamples(state).filter(
            (s) => !state.stories.some((p) => p.id === s.id),
          ),
        ]
      : state.stories;
  return stories.filter((story) =>
    tab === "spaces"
      ? story.publisherType === "space" &&
        spaces.some((s) => s.id === story.spaceId)
      : story.publisherType !== "space" &&
        matchesContext(story, context, state.spaces),
  );
}
export function initializeCommunication(state) {
  state.settings.chatContext = chatContext(state.settings, state.roles);
  for (const person of state.contacts) {
    person.saved ??= true;
    person.contextIds ??= contactContexts(person);
  }
}
