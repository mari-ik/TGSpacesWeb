import {i18nTemplate,i18nText,withLanguage} from './i18n.js?v=233';
export function createMessageTools(h){
 const {esc,row}=h;
 const state=()=>h.getState();
 let pending=null;
 function attributes(message,key,chatId){
  if(!message.id)return '';
  return i18nTemplate`data-action="message-actions-menu" data-id="${esc(message.id)}" data-key="${esc(key)}" data-chat="${esc(chatId)}" role="button" tabindex="0" aria-haspopup="dialog" aria-label="Действия с сообщением"`;
 }
 function messageData(el){
  const message=state().messages[el.dataset.key]?.find(m=>m.id===el.dataset.id);
  const chat=h.getChats().find(c=>c.id===el.dataset.chat);
  if(!message||!chat)return null;
  return {message,chat,key:el.dataset.key};
 }
 function sourceURL(chat,key,id){
  const url=withLanguage(new URL(location.origin));
  if(chat.spaceId){url.searchParams.set('space',chat.spaceId);url.searchParams.set('room',chat.id);}
  else {url.searchParams.set('view','chats');url.searchParams.set('chat',chat.id);}
  if(key!==chat.id)url.searchParams.set('topic',key.slice(chat.id.length+1));
  url.searchParams.set('message',id);return url.href;
 }
 function messageNote(el){
  const data=messageData(el);if(!data)return;
  const {message,chat,key}=data;
  chooseList({title:(message.text||i18nText('Сохранённое фото')).split('\n')[0].slice(0,80),text:message.text||'',images:message.image?[message.image]:[],sourceMessageId:message.id,sourceChatId:chat.id,sourceMessageKey:key,sourceLabel:chat.name,sourceUrl:sourceURL(chat,key,message.id)});
 }
 function postNote(el){
  const post=h.getPost(el.dataset.id);if(!post||!h.canViewPost(post))return;
  const source=state().spaces.find(s=>s.id===post.spaceId),url=withLanguage(new URL(location.origin));
  if(source){url.searchParams.set('space',source.id);url.searchParams.set('tab','feed');}
  else {if(post.author===state().profile.id)url.searchParams.set('view','profile');else url.searchParams.set('profile',post.author);url.searchParams.set('tab','wall');}
  url.searchParams.set('post',post.id);
  const text=post.text||post.short?.slides?.map(s=>[s.title,s.body,s.quote,...(s.items||[])].filter(Boolean).join('\n')).join('\n\n')||'';
  chooseList({title:(post.short?.title||text||i18nText('Сохранённая публикация')).split('\n')[0].slice(0,80),text,images:post.images||[],sourcePostId:post.id,sourceLabel:source?.name||i18nText('Публикация'),sourceUrl:url.href});
 }
 function chooseList(note,creating=false){
  pending=note;
  const create=creating?i18nTemplate`<form id="note-source-list-form" class="note-list-create"><label for="note-list-name">Новый список</label><input id="note-list-name" name="name" class="input" placeholder="Название списка" maxlength="80" required><p class="form-error" role="alert"></p><button type="submit" class="button">Создать и сохранить</button></form>`:row(i18nText('Новый список'),'','note-new-source-list','plus');
  h.showPopover(i18nText('Сохранить в заметки'),i18nTemplate`<div class="note-destination-picker"><p class="caption muted">В какой список сохранить?</p>${row(i18nText('Без списка'),'','note-save-source','bookmark',{list:''})}${state().collections.map(c=>row(c.name,'','note-save-source','folder',{list:c.id})).join('')}${create}</div>`);
 }
 async function saveNote(listId,collection=null){
  if(!pending)return;
  if(listId&&!collection&&!state().collections.some(c=>c.id===listId))return;
  const snapshot=pending;
  const existing=state().notes.find(n=>snapshot.sourcePostId?n.sourcePostId===snapshot.sourcePostId:snapshot.sourceMessageId&&n.sourceMessageId===snapshot.sourceMessageId&&n.sourceMessageKey===snapshot.sourceMessageKey);
  const note=existing||{...snapshot,id:h.uid(),roleId:'personal',updated:i18nText('Только что'),collectionId:listId};
  const before=structuredClone({notes:state().notes,lists:state().settings.savedLists||{},collections:state().collections});
  if(collection)state().collections.push(collection);
  if(!existing)state().notes.unshift(note);
  else if(listId){
   state().settings.savedLists||={};const links=state().settings.savedLists[listId]||=[];
   if(!links.includes('note:'+note.id)&&note.collectionId!==listId)links.push('note:'+note.id);
  }
  try{await h.persist();pending=null;h.closeSheet();h.toast(existing?i18nText('Заметка уже сохранена')+(listId?i18nText(' в выбранном списке'):''):i18nText('Сохранено в заметки'));return true;}
  catch(error){state().notes=before.notes;state().settings.savedLists=before.lists;state().collections=before.collections;h.toast(error.message||i18nText('Не удалось сохранить заметку'));return false;}
 }
 async function onSubmit(event){
  const form=event.target;
  if(form.id!=='note-source-list-form')return false;
  event.preventDefault();
  if(!pending)return true;
  const name=form.elements.name.value.trim(),error=form.querySelector('.form-error'),button=form.querySelector('[type="submit"]');
  if(!name){error.textContent=i18nText('Введите название');return true;}
  if(name.length>80){error.textContent=i18nText('Не больше 80 символов');return true;}
  button.disabled=true;error.textContent='';
  const existing=state().collections.find(c=>c.name.toLocaleLowerCase()===name.toLocaleLowerCase());
  const collection=existing||{id:h.uid(),roleId:'personal',name,image:'assets/books.jpg'};
  const saved=await saveNote(collection.id,existing?null:collection);
  if(!saved)error.textContent=i18nText('Не удалось сохранить. Попробуйте ещё раз.');
  button.disabled=false;return true;
 }
 function inactive(label,name){
  return row(label,'','message-inactive',name).replace('<button ','<button disabled aria-disabled="true" ');
 }
 const actions={
  'message-save-note':messageNote,
  'post-save-note':postNote,
  'note-save-source':el=>saveNote(el.dataset.list||''),
  'note-new-source-list':()=>{if(pending)chooseList(pending,true);},
  'message-inactive':()=>{},
  'message-forward':()=>{},
  'message-forward-to':()=>{},
  'message-reply':()=>{},
  'message-actions-menu':el=>{
   const data=messageData(el);if(!data)return;
   const attrs={id:data.message.id,key:data.key,chat:data.chat.id};
   h.showPopover(i18nText('Сообщение'),inactive(i18nText('Ответить'),'chat')+inactive(i18nText('Скопировать текст'),'copy')+inactive(i18nText('Переслать'),'forward')+row(i18nText('В заметки'),'','message-save-note','bookmark',attrs)+inactive(i18nText('Закрепить'),'pushpin')+inactive(i18nText('Удалить'),'trash'));
  },
 };
 return {attributes,actions,onSubmit};
}
