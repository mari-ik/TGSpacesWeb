import {i18nLocale,i18nText,i18nTemplate} from './i18n.js?v=233';
import {avatar, esc, icon, ibtn} from './ui-kit.js?v=233';

export function initializeDemoDiscussions(posts, kits) {
 for (const kit of kits) {
  const post = posts.find(p => p.id === kit.id);
  if (!post?.short || !kit.demoComments || post.short.discussionInitialized) continue;
  post.comments ||= [];
  if (!post.comments.length) post.comments.push(...structuredClone(kit.demoComments));
  post.short.discussionInitialized = true;
 }
}

export function createPublicationDiscussion(h) {
 const drafts = new Map();
 function commentRow(comment, compact = false) {
  const person = comment.authorId ? h.person(comment.authorId) : null;
  const name = comment.name || person?.name || i18nText('Участник');
  const mark = avatar({name, avatar:comment.avatar || person?.avatar}, 'avatar-sm');
  if (compact) return `<article class="publication-comment discussion-entry">${comment.authorId && !comment.own ? `<button type="button" class="discussion-author-avatar" data-action="visitor" data-id="${esc(comment.authorId)}" aria-label="${esc(name)}">${mark}</button>` : mark}<div class="grow"><div class="discussion-entry-meta"><strong>${esc(name)}</strong>${comment.time ? `<time>${esc(comment.time)}</time>` : ''}</div><p>${esc(comment.text)}</p></div></article>`;
  return `<article class="publication-comment room-message ${comment.own ? 'own' : ''}">${comment.own ? '' : comment.authorId ? `<button type="button" class="discussion-author-avatar" data-action="visitor" data-id="${esc(comment.authorId)}" aria-label="${esc(name)}">${mark}</button>` : mark}<div class="grow"><div class="bubble ${comment.own ? 'own' : ''}">${comment.own ? '' : `<strong class="message-author">${esc(name)}</strong>`}<p>${esc(comment.text)}</p>${comment.time || comment.own ? `<small>${esc(comment.time || '')}${comment.own ? icon('checks') : ''}</small>` : ''}</div></div></article>`;
 }
 function view(id, full = true) {
  const post = h.post(id);
  if (!h.canView(post)) return '';
  const comments = post.comments || [], source = h.source(post);
  const title = post.short?.title || post.text?.split('\n')[0] || i18nText('Публикация');
  const cover = post.short?.cover || post.images?.[0];
  const postPreview = i18nTemplate`<button type="button" class="discussion-post-preview" data-action="publication-source" data-id="${esc(id)}" aria-label="Открыть публикацию: ${esc(title)}">${cover ? `<img src="${esc(cover)}" alt="">` : source?.mark || ''}<span class="grow">${source ? `<small>${esc(source.name)}</small>` : ''}<strong>${esc(title)}</strong></span>${icon('arrow')}</button>`;
  const identity = i18nTemplate`${source?.mark || ''}<span class="grow"><strong>${esc(source?.name || i18nText('Обсуждение'))}</strong><small>Комментарии к публикации</small></span>`;
  const header = full ? `<header class="conversation-header room-chat-header">${ibtn('back',i18nText('Назад'),'app-back',{},'glass')}${source ? `<button type="button" class="conversation-person glass" data-action="publication-source" data-id="${esc(id)}" aria-label="${esc(source.name)}">${identity}</button>` : `<div class="conversation-person glass">${identity}</div>`}</header>` : i18nTemplate`<header class="discussion-preview-header"><h2>Комментарии <span class="discussion-count">${comments.length}</span></h2><button type="button" class="discussion-open" data-action="publication-discussion-open" data-id="${esc(id)}" aria-label="Перейти в обсуждение"><span>В чат</span>${icon('arrow-up-right')}</button>${ibtn('close',i18nText('Закрыть комментарии'),'close-sheet',{},'glass')}</header>`;
  const tag = full ? 'main' : 'section';
  return i18nTemplate`<${tag} class="chat-screen publication-discussion ${full ? 'discussion-full' : 'discussion-preview'}" data-publication="${esc(id)}">${header}${postPreview}<div class="chat-messages discussion-messages" id="${full ? 'messages' : 'publication-messages'}" role="log" aria-label="Комментарии к публикации" aria-live="polite">${comments.length ? comments.map(comment => commentRow(comment, !full)).join('') : i18nText('<p class="discussion-empty">Комментариев пока нет</p>')}</div><form class="message-input glass" id="publication-comment-form" data-id="${esc(id)}"><label class="sr-only" for="publication-comment">Комментарий</label><textarea id="publication-comment" name="comment" rows="1" maxlength="3000" placeholder="Комментарий…" required>${esc(drafts.get(id) || '')}</textarea><button type="submit" class="icon-button message-send" aria-label="Отправить комментарий">${icon('send')}</button><p class="form-error" role="alert"></p></form></${tag}>`;
 }
 function resizeField(field) {
  if (!field) return;
  field.style.height = 'auto';
  field.style.height = Math.min(field.scrollHeight, 160) + 'px';
 }
 function afterRender() {
  const log = document.querySelector('.publication-discussion .discussion-messages');
  if (log) log.scrollTop = log.closest('.discussion-preview') ? 0 : log.scrollHeight;
  resizeField(document.querySelector('#publication-comment'));
 }
 function open(id) {
  const content = view(id, false);
  if (!content) return;
  h.showEditor(i18nText('Комментарии'), content);
  const panel = document.querySelector('.editor-panel');
  const source = h.source(h.post(id));
  if (source?.palette) panel.dataset.hubPalette = source.palette;
  afterRender();
  panel.querySelector('.discussion-preview-header > .icon-button')?.focus({preventScroll:true});
 }
 function openFull(id) {
  const post = h.post(id);
  if (h.canView(post)) h.openDiscussion(id);
 }
 function onInput(event) {
  if (event.target.id !== 'publication-comment') return;
  const id = event.target.form?.dataset.id;
  if (id) drafts.set(id, event.target.value);
  resizeField(event.target);
 }
 function openSource(id) {
  const post = h.post(id);
  if (h.canView(post)) h.openSource(post);
 }
 async function onSubmit(event) {
  if (event.target.id !== 'publication-comment-form') return false;
  event.preventDefault();
  const form = event.target, post = h.post(form.dataset.id);
  if (!h.canView(post)) return true;
  const field = form.elements.comment, submitted = field.value, text = submitted.trim();
  if (!text || text.length > 3000) return true;
  const submit = form.querySelector('[type="submit"]'), error = form.querySelector('.form-error');
  if (submit.disabled) return true;
  submit.disabled = true; error.textContent = '';
  const profile = h.profile(), comment = {id:h.uid(), authorId:profile.id, name:profile.name, avatar:profile.avatar, text, own:true,time:new Date().toLocaleTimeString(i18nLocale,{hour:'2-digit',minute:'2-digit'})};
  post.comments ||= []; post.comments.push(comment);
  try {
   await h.persist();
   h.updateCount(post);
   if (drafts.get(post.id) === submitted || !drafts.has(post.id)) drafts.delete(post.id);
   const log = form.closest('.publication-discussion')?.querySelector('.discussion-messages');
   if (form.isConnected && log) {
    log.querySelector('.discussion-empty')?.remove();
    log.insertAdjacentHTML('beforeend', commentRow(comment, !!form.closest('.discussion-preview')));
    const count = form.closest('.publication-discussion').querySelector('.discussion-count');
    if (count) count.textContent = post.comments.length;
    if (field.value === submitted) field.value = '';
    resizeField(field);
    log.scrollTop = log.scrollHeight;
   }
  } catch (e) {
   post.comments = post.comments.filter(c => c.id !== comment.id);
   h.updateCount(post);
   error.textContent = e.message || i18nText('Не удалось сохранить комментарий');
  } finally { submit.disabled = false; }
  return true;
 }
 return {open, openFull, view, afterRender, openSource, onInput, onSubmit};
}
