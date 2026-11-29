import {i18nText} from './i18n.js?v=233';
const copy = value => structuredClone(value);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const known = (value, candidates) => value === undefined || candidates.some(old => same(value, old));
const legacyRooms = {
  'personal-notes': [i18nText('Команда фотоателье')],
  'astra-product': [i18nText('Команда продукта')],
  'north-project': [i18nText('Сайт · согласование')],
  'travel-planning': [i18nText('Ближайшая поездка')],
  'travel-places': [i18nText('Маршруты и выезды')],
  'design-general': [i18nText('Обсуждение Telegram')],
  'design-feedback': [i18nText('Обновления Telegram'), i18nText('Telegram · Обновления'), i18nText('Обновления')],
  'creator-editorial': [i18nText('Практика фотографии')],
  'creator-channel': [i18nText('Объявления школы')],
  'creator-sketches': [i18nText('После работы')],
};

function legacyRoomRecords(recipe, previous = {}) {
  return [...recipe.before.space.chats, ...recipe.target.chats, ...recipe.generatedChats || [], ...previous.chats || []];
}

function patchKnown(item, candidates, next) {
  for (const [key, value] of Object.entries(next)) {
    if (key !== 'id' && known(item[key], candidates.map(old => old?.[key]))) item[key] = copy(value);
  }
}

const recipeMessageTexts = new WeakMap();
function authoredMessage(message, kit) {
  if (/^(scenario-|example-|indicator-example-)/.test(message.id || '')) return false;
  let texts = recipeMessageTexts.get(kit);
  if (!texts) {
    texts = new Set([...kit.legacyMessageTexts, ...kit.spaces.flatMap(space => Object.values(space.target.messages || {}).flat()).filter(text => typeof text === 'string')]);
    recipeMessageTexts.set(kit, texts);
  }
  return !kit.legacyMessageIds.includes(message.id) || !texts.has(message.text);
}

function installMessages(state, space, key, rows, kit, revision = 1) {
  const previous = state.messages[key] || [];
  const profile = state.roles.find(role => role.id === space.roleId)?.profile || state.profile;
  const messages = rows.map((row, index) => {
    const [person, text] = Array.isArray(row) ? row : [null, row.text];
    const contact = state.contacts.find(p => p.id === person);
    const message = {
      id: `scenario-world-${key}${revision > 1 ? '-r' + revision : ''}-${index}`,
      own: person === 'self',
      sender: person === 'self' ? profile.name : contact?.name || space.name,
      ...(person ? {contactId: person === 'self' ? state.profile.id : person} : {}),
      time: `10:${String(5 + index * 3).padStart(2, '0')}`,
      order: Date.UTC(2026, 10, 23, 10, 5 + index * 3),
      ...(Array.isArray(row) ? {text} : row),
    };
    if (contact && space.id) {
      contact.spaceIds ||= [];
      if (!contact.spaceIds.includes(space.id)) contact.spaceIds.push(space.id);
      contact.memberships ||= [];
      if (!contact.memberships.some(m => m.spaceId === space.id)) contact.memberships.push({spaceId: space.id, role: i18nText('Участник')});
    }
    return message;
  });
  const ids = new Set(messages.map(m => m.id));
  state.messages[key] = [
    ...previous.filter(m => !ids.has(m.id)).map(m => authoredMessage(m, kit) ? m : {...m, demoHidden: true}),
    ...messages,
  ];
}

function installLibrary(hub, key, next, previous) {
  const existing = hub[key] || [], oldIds = new Set(previous.map(item => item.id));
  for (const item of existing) {
    const keys = ['title', 'text', 'content', 'items', 'description', 'date'];
    if (oldIds.has(item.id) && previous.some(old => old.id === item.id && keys.filter(k => old[k] !== undefined).every(k => same(old[k], item[k])))) item.demoHidden = true;
  }
  for (const item of next) {
    const current = existing.find(old => old.id === item.id);
    if (!current) existing.push(copy(item));
    else {
      const text = current.text, record = current.short;
      patchKnown(current, previous.filter(old => old.id === item.id), item);
      if (key === 'posts' && current.text !== text && record?.format === 'record' && record.slides?.length === 1 && record.slides[0].title === '' && record.slides[0].body === text) {
        record.slides[0].body = current.text;
        if (record.title === text?.split('\n')[0].slice(0, 80)) record.title = current.text.split('\n')[0].slice(0, 80);
      }
      delete current.demoHidden;
    }
  }
  hub[key] = existing;
}

export function initializeDemoWorlds(state, kit) {
  const worlds = kit.worlds;
  if (!worlds) return;
  const profile = worlds.profile;
  if (profile && state.settings.demoProfileRevision !== profile.revision) {
    const defaultTags = state.profile.interestTags === undefined || same(state.profile.interestTags, profile.beforeInterestTags);
    const defaultInterests = known(state.profile.interests, [profile.before.interests]);
    patchKnown(state.profile, [profile.before], profile.target);
    if (defaultTags && defaultInterests) state.profile.interestTags = copy(profile.interestTags);
    state.settings.demoProfileRevision = profile.revision;
  }
  for (const target of worlds.spaces) {
    const space = state.spaces.find(s => s.id === target.id);
    const recipe = kit.spaces.find(s => s.id === target.id);
    const revision = target.revision || worlds.revision, history = [];
    for (let prior = target.previous; prior; prior = prior.previous) history.push(prior);
    const priorItems = key => history.flatMap(prior => prior[key] || []);
    if (space?.hub && [target.meta.name, ...target.legacyNames].includes(space.name) && space.headerActions === undefined && target.meta.headerActions) space.headerActions = copy(target.meta.headerActions);
    if (space?.hub?.demoWorldRevision === revision && target.legacyNames.includes(space.name)) space.name = target.meta.name;
    const persona = target.persona, role = state.roles.find(r => r.id === persona?.id);
    if (role && persona) {
      if (persona.legacyLabels.includes(role.label)) role.label = persona.label || target.meta.name;
      for (const [field, value] of Object.entries(persona.fields)) if (known(role.profile[field], persona.legacyFields[field] || [])) role.profile[field] = value;
      for (const job of role.profile.experience || []) if (persona.legacyLabels.includes(job.company)) job.company = target.meta.name;
    }
    if (!space?.hub || !recipe || space.hub.demoWorldRevision === revision) continue;
    if (![target.meta.name, ...target.legacyNames].includes(space.name)) continue;
    const hub = space.hub;
    patchKnown(space, [recipe.before.space, recipe.target.meta, ...history.map(prior => prior.meta)], target.meta);
    if (target.legacyNames.includes(space.name)) space.name = target.meta.name;
    if (known(hub.about, [recipe.before.hub.about, recipe.target.about, recipe.previousAbout, ...history.map(prior => prior.about)])) hub.about = target.about;
    hub.details ||= {};
    patchKnown(hub.details, [recipe.target.details, recipe.previousDetails, ...history.map(prior => prior.details)], target.details);
    if (!hub.appearance || target.legacyPalettes.includes(hub.appearance.palette)) hub.appearance = {...hub.appearance, palette: target.palette};

    for (const entry of target.contacts || []) {
      let person = state.contacts.find(p => p.id === entry.id);
      if (!person) { person = copy(entry); state.contacts.push(person); }
      else {
        const previous = [target.previousContacts?.[entry.id], ...priorItems('contacts').filter(p => p.id === entry.id)].filter(Boolean);
        if (previous.length) patchKnown(person, previous, entry);
      }
      person.spaceIds ||= [];
      if (!person.spaceIds.includes(space.id)) person.spaceIds.push(space.id);
      person.memberships ||= [];
      const member = person.memberships.find(m => m.spaceId === space.id);
      if (!member) person.memberships.push({spaceId: space.id, role: entry.occupation, accessRole: i18nText('Участник')});
      else if ([i18nText('Участник'), target.previousContacts?.[entry.id]?.occupation, ...priorItems('contacts').filter(p => p.id === entry.id).map(p => p.occupation)].includes(member.role)) member.role = entry.occupation;
    }
    const oldRooms = legacyRoomRecords(recipe, {chats: priorItems('chats')}), selected = new Set(target.chats.map(c => c.id));
    for (const room of space.chats) {
      const names = oldRooms.filter(old => old.id === room.id).map(old => old.name).concat(legacyRooms[room.id] || []);
      if (!selected.has(room.id) && names.includes(room.name)) {
        const authored = Object.entries(state.messages).some(([key, history]) => (key === room.id || key.startsWith(room.id + ':')) && history.some(m => !m.demoHidden && authoredMessage(m, kit)));
        if (!authored) room.demoHidden = true;
      }
    }
    const installed = new Set();
    for (const next of target.chats) {
      let room = space.chats.find(c => c.id === next.id);
      const old = oldRooms.filter(c => c.id === next.id), names = old.map(c => c.name).concat(legacyRooms[next.id] || [], next.name);
      if (room && !names.includes(room.name)) continue;
      const {topics, ...identity} = next;
      if (!room) { room = {id: next.id}; space.chats.push(room); }
      Object.assign(room, copy(identity), {demoHidden: false});
      if (topics) {
        const previous = room.topics || [], oldNames = {...recipe.target.topics?.[room.id], general: i18nText('Общее'), planning: i18nText('Планы'), ideas: i18nText('Идеи')};
        const curated = {general: i18nText('Общее'), planning: i18nText('Задачи релиза'), ideas: i18nText('Дизайн и обратная связь')};
        const previousTopics = priorItems('chats').filter(c => c.id === room.id).flatMap(c => c.topics || []);
        const telegram = {planning: i18nText('Вопросы по функциям'), ideas: i18nText('Предложения')};
        room.topics = topics.map(topic => {
          const oldTopic = previous.find(t => t.id === topic.id);
          return oldTopic && ![topic.name, oldNames[topic.id], curated[topic.id], telegram[topic.id], ...previousTopics.filter(t => t.id === topic.id).map(t => t.name)].includes(oldTopic.name) ? oldTopic : copy(topic);
        }).concat(previous.filter(t => !topics.some(topic => topic.id === t.id)).map(t => ({...t, demoHidden: t.demoHidden || [i18nText('Дизайн'), i18nText('Материалы'), i18nText('Вопросы'), i18nText('Архив')].includes(t.name)})));
      }
      let record = state.chats.find(c => c.id === room.id);
      if (!record) { record = {id: room.id, unread: 0}; state.chats.push(record); }
      Object.assign(record, {spaceId: space.id, roleId: space.roleId || 'personal', kind: room.kind, demoHidden: false});
      installed.add(room.id);
      for (const [key, rows] of Object.entries(target.messages)) {
        if (key !== room.id && !key.startsWith(room.id + ':')) continue;
        const messageRevision = target.messageRevisions?.[key] || revision;
        installMessages(state, space, key, rows, kit, messageRevision);
        if (target.messageRevisions?.[key]) (hub.demoMessageRevisions ||= {})[key] = messageRevision;
      }
    }
    const oldFolders = [{id: 'general', name: i18nText('Общие')}, ...recipe.before.hub.folders, ...recipe.target.folders, ...recipe.generatedFolders || [], ...priorItems('folders')];
    const oldFolderIds = new Set(oldFolders.map(f => f.id));
    const kept = (hub.folders || []).filter(f => f.access || f.private || !oldFolderIds.has(f.id) || !oldFolders.some(old => old.id === f.id && old.name === f.name));
    const customPlacement = new Set(kept.flatMap(f => f.chatIds || []));
    const folders = target.folders.filter(f => !kept.some(old => old.id === f.id)).map(f => ({...copy(f), chatIds: f.chatIds.filter(id => installed.has(id) && !customPlacement.has(id))}));
    for (const folder of hub.folders || []) {
      if (!oldFolderIds.has(folder.id) || kept.includes(folder)) continue;
      const customIds = folder.chatIds.filter(id => !installed.has(id) && !space.chats.find(c => c.id === id)?.demoHidden);
      if (customIds.length) {
        const destination = folders.find(f => f.id === folder.id);
        if (destination) destination.chatIds.push(...customIds);
        else kept.push({...folder, chatIds: customIds});
      }
    }
    hub.folders = [...folders, ...kept];
    installLibrary(hub, 'materials', target.materials, [...recipe.before.hub.materials, ...recipe.target.materials, ...priorItems('materials')]);
    installLibrary(hub, 'posts', target.posts.map(p => ({...p, spaceId: space.id, roleId: space.roleId || 'personal', author: 'hub:' + space.id})), [...recipe.before.hub.posts, ...recipe.target.posts, ...priorItems('posts')]);
    for (const post of hub.posts) if (post.id.startsWith('event-' + space.id + '-') && !post.id.startsWith('event-' + space.id + '-world-')) post.demoHidden = true;
    const oldEvents = [...recipe.before.hub.events, ...recipe.target.events, ...priorItems('events')];
    installLibrary(hub, 'events', target.events, oldEvents);
    for (const poll of hub.polls || []) if (recipe.before.hub.polls?.some(old => old.id === poll.id)) poll.demoHidden = true;
    hub.gallery = (hub.gallery || []).filter(src => !recipe.before.hub.gallery.includes(src));
    hub.pins ||= {};
    const oldPins = [recipe.before.hub.pins, recipe.target.pins, ...history.map(prior => prior.pins || {})];
    for (const [id, pin] of Object.entries(hub.pins)) if (!target.pins[id] && oldPins.some(pins => same(pin, pins[id]))) delete hub.pins[id];
    for (const [id, pin] of Object.entries(target.pins)) if (known(hub.pins[id], oldPins.map(pins => pins[id]))) hub.pins[id] = copy(pin);
    if (!hub.announcementId || [...recipe.before.hub.posts, ...recipe.target.posts, ...priorItems('posts')].some(p=>p.id === hub.announcementId)) hub.announcementId = target.posts[0]?.id || '';
    for (const c of state.settings.assistants?.connections || []) {
      const oldIds = new Set([...recipe.before.hub.materials, ...recipe.target.materials, ...priorItems('materials')].map(m => m.id));
      if (c.id === `directory-${space.id}-orbit` && c.directory && (c.materialIds || []).every(id => oldIds.has(id))) c.materialIds = target.materials.filter(m => m.pinned).map(m => m.id);
    }
    hub.demoWorldRevision = revision;
  }

  for (const target of worlds.spaces) {
    const space = state.spaces.find(s => s.id === target.id);
    if (!space?.hub?.demoWorldRevision) continue;
    for (const [key, revision] of Object.entries(target.messageRevisions || {})) {
      if (space.hub.demoMessageRevisions?.[key] === revision || !space.chats.some(c => c.id === key && !c.demoHidden)) continue;
      installMessages(state, space, key, target.messages[key], kit, revision);
      (space.hub.demoMessageRevisions ||= {})[key] = revision;
    }
  }
  for (const id of worlds.retired) {
    const space = state.spaces.find(s => s.id === id), recipe = kit.spaces.find(s => s.id === id);
    if (space && [recipe.target.meta.name, recipe.previousName, ...recipe.previousNames || [], ...recipe.oldNames].includes(space.name)) space.demoHidden = true;
  }
  for (const entry of worlds.retiredPersonas || []) {
    const role = state.roles.find(r => r.id === entry.id);
    if (role && !role.presentationEdited && entry.labels.includes(role.label) && !state.spaces.some(s => !s.demoHidden && s.roleId === role.id)) role.demoHidden = true;
  }
  for (const key of ['activeRole', 'chatContext']) if (state.roles.some(r => r.demoHidden && r.id === state.settings[key])) state.settings[key] = 'personal';

  for (const [id, author] of Object.entries(worlds.editorialAuthors || {})) {
    for (const space of state.spaces) {
      const index = space.hub?.posts.findIndex(p => p.id === id && p.author === 'hub:' + space.id) ?? -1;
      if (index < 0) continue;
      const [post] = space.hub.posts.splice(index, 1);
      post.author = author; post.roleId = 'personal'; delete post.spaceId;
      state.posts.push(post);
    }
  }
  const club = state.spaces.find(s => s.id === 'creator-studio' && s.name === i18nText('Ещё главу') && !s.demoHidden);
  const bookChat = state.chats.find(c => c.id === 'ivan' && c.kind === 'direct' && c.spaceId === 'north-team' && c.roleId === 'north');
  if (club?.hub?.demoWorldRevision && bookChat) {
    Object.assign(bookChat, {spaceId: club.id, roleId: club.roleId, demoHidden: false});
    const contact = state.contacts.find(c => c.id === bookChat.id);
    if (contact) {
      patchKnown(contact, [{roleId: 'north', occupation: i18nText('North Studio · арт-директор'), bio: i18nText('North Studio · арт-директор')}], {roleId: club.roleId, occupation: i18nText('Участник книжного клуба'), bio: i18nText('Читаю, обсуждаю, обмениваюсь книгами')});
      for (const key of ['contextIds', 'spaceIds']) if (Array.isArray(contact[key])) contact[key] = [...new Set(contact[key].map(id => id === (key === 'contextIds' ? 'north' : 'north-team') ? (key === 'contextIds' ? club.roleId : club.id) : id))];
      for (const member of contact.memberships || []) if (member.spaceId === 'north-team') Object.assign(member, {spaceId: club.id, role: i18nText('Участник книжного клуба')});
    }
  }
  for (const record of state.chats) {
    const space = state.spaces.find(s => s.id === record.spaceId);
    const nested = space?.chats.find(c => c.id === record.id);
    if (space?.demoHidden || nested?.demoHidden) record.demoHidden = true;
  }

  state.settings.demoWorldDialogs ||= {};
  for (const [id, rows] of Object.entries(worlds.directMessages)) {
    const revision = worlds.dialogRevisions?.[id] || worlds.revision;
    if (state.settings.demoWorldDialogs[id] === revision) continue;
    installMessages(state, {name: '', roleId: 'personal'}, id, rows, kit, revision);
    state.settings.demoWorldDialogs[id] = revision;
  }
}
