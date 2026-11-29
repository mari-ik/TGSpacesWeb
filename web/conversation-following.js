import {i18nLocale,i18nText,i18nTemplate} from './i18n.js?v=233';
import {spaceRoomGroups} from './space-chat-model.js?v=233';

const memberRoles=new Set(['owner','admin','member']);
export const isSpaceMember=space=>memberRoles.has(space?.membership);
export const conversationType=room=>room.kind==='direct'?i18nText('Личный чат'):room.kind==='channel'?i18nText('Канал'):room.topics?.some(t=>!t.demoHidden)?i18nText('Группа с темами'):i18nText('Группа');
export function conversationRecords(state) {
 const items=new Map(state.chats.map(c=>[c.id,{...c}]));
 for(const space of state.spaces)for(const room of space.chats) {
  const old=items.get(room.id)||{};
  items.set(room.id,{...old,...room,id:room.id,spaceId:space.id,roleId:space.roleId||'personal',kind:room.kind||old.kind||'group',unread:old.unread||0,muted:old.muted??room.muted??false,demoHidden:space.demoHidden||(room.demoHidden??old.demoHidden)});
 }
 return [...items.values()];
}
export function canReadConversation(state,room) {
 if(room.kind==='direct')return true;
 const space=state.spaces.find(s=>s.id===room.spaceId);
 if(!space)return room.visibility!=='private'||memberRoles.has(room.membership);
 if(!isSpaceMember(space)&&space.visibility!=='public')return false;
 if(['owner','admin'].includes(space.membership))return true;
 const nested=space.chats.find(c=>c.id===room.id)||room;
 if(nested.visibility==='private'||nested.access?.audience==='roles') {
  if(!isSpaceMember(space))return false;
  const allowed=nested.access?.roles||[];
  if(!allowed.includes(space.role)&&!allowed.includes(i18nText('Участник')))return false;
 }
 const folders=space.hub?.folders||[],pending=folders.filter(f=>f.chatIds?.includes(room.id)),seen=new Set();
 while(pending.length) {
  const folder=pending.pop();if(seen.has(folder.id))continue;seen.add(folder.id);
  if(folder.private||folder.access?.audience==='roles') {
   if(!isSpaceMember(space))return false;
   const allowed=folder.access?.roles||[];
   if(!allowed.includes(space.role)&&!allowed.includes(i18nText('Участник')))return false;
  }
  const parent=folders.find(f=>f.id===folder.parentId);if(parent)pending.push(parent);
 }
 return true;
}
const preferences=state=>state.settings.chatFollowing||{};
export const followingMode=(state,id)=>preferences(state).spaces?.[id]||{mode:'none',ids:[]};
export function hasWrittenInConversation(state,room) {
 if(room.kind!=='group')return false;
 const keys=[room.id,...(room.topics||[]).filter(topic=>!topic.demoHidden&&!topic.hidden&&!topic.deleted).map(topic=>room.id+':'+topic.id)];
 return keys.some(key=>(state.messages?.[key]||[]).some(message=>message.own===true&&!message.demoHidden&&!message.hidden&&!message.deleted));
}
export function followsConversation(state,room) {
 if(room.demoHidden||!canReadConversation(state,room))return false;
 if(room.kind==='direct')return true;
 if(!room.spaceId)return preferences(state).standalone?.[room.id]!==false;
 if(!isSpaceMember(state.spaces.find(s=>s.id===room.spaceId)))return false;
 const choice=followingMode(state,room.spaceId);
 return choice.mode==='all'||choice.mode==='written'&&hasWrittenInConversation(state,room)||choice.mode==='selected'&&choice.ids?.includes(room.id)===true;
}
export function participatesInGroup(state,room) {
 if(room.kind!=='group'||!canReadConversation(state,room))return false;
 if(room.spaceId)return isSpaceMember(state.spaces.find(s=>s.id===room.spaceId));
 const explicit=preferences(state).groups?.[room.id];
 return explicit===undefined?(room.membership?memberRoles.has(room.membership):!room.spaceId):explicit===true;
}
export function canWriteConversation(state,room) {
 if(!participatesInGroup(state,room))return false;
 const space=state.spaces.find(s=>s.id===room.spaceId);
 if(!space||['owner','admin'].includes(space.membership))return true;
 if(room.access?.write==='admins')return false;
 const folders=space.hub?.folders||[],pending=folders.filter(f=>f.chatIds?.includes(room.id)),seen=new Set();
 while(pending.length) {
  const folder=pending.pop();if(seen.has(folder.id))continue;seen.add(folder.id);
  if(folder.access?.write==='admins')return false;
  const parent=folders.find(f=>f.id===folder.parentId);if(parent)pending.push(parent);
 }
 return true;
}
export function folderConversations(state,spaceId,folderId) {
 const space=state.spaces.find(s=>s.id===spaceId),folders=space?.hub?.folders||[];
 if(!folders.some(f=>f.id===folderId))return [];
 const included=new Set([folderId]);let size;
 do{size=included.size;for(const f of folders)if(included.has(f.parentId))included.add(f.id);}while(size!==included.size);
 const ids=new Set(folders.filter(f=>included.has(f.id)).flatMap(f=>f.chatIds||[]));
 return conversationRecords(state).filter(c=>c.spaceId===spaceId&&!c.demoHidden&&ids.has(c.id)&&canReadConversation(state,c));
}
export function initializeFollowing(state) {
 if(state.settings.chatFollowing?.revision===3)return;
 const existing=state.settings.chatFollowing||{},rooms=conversationRecords(state);
 for(const space of state.spaces)if(existing.revision!==2&&!isSpaceMember(space)&&space.visibility==='public') {
  const choice=existing.spaces?.[space.id];
  if(existing.observedSpaces?.includes(space.id)||choice?.mode==='all'||choice?.mode==='selected'&&choice.ids?.length||rooms.some(c=>c.spaceId===space.id&&existing.groups?.[c.id]===true)){space.membership='member';space.role=i18nText('Участник');}
 }
 const defaults={personal:['personal-notes'],'astra-team':['astra-product','example-folder-astra-team-0-0'],'north-team':['north-project'],travel:['travel-planning'],design:['design-feedback'],'creator-blog':['creator-editorial'],'creator-studio':['creator-sketches','book-announcements']};
 const choice={...existing.spaces};
 for(const space of state.spaces) {
  const oldEmptyClub=existing.revision===2&&space.id==='creator-studio'&&space.name===i18nText('Ещё главу')&&space.roleId==='creator'&&space.hub?.demoWorldRevision&&choice[space.id]?.mode==='none'&&!choice[space.id].ids?.length;
  if(choice[space.id]&&!oldEmptyClub)continue;
  const available=rooms.filter(c=>c.spaceId===space.id&&c.kind!=='direct'&&!c.demoHidden&&canReadConversation(state,c));
  const ids=isSpaceMember(space)?available.filter(c=>!space.hub?.demoWorldRevision||!Object.hasOwn(defaults,space.id)||defaults[space.id].includes(c.id)).map(c=>c.id):[];
  choice[space.id]={mode:ids.length?'selected':'none',ids};
 }
 const groups=Object.fromEntries(Object.entries(existing.groups||{}).filter(([id])=>!rooms.some(c=>c.id===id&&c.spaceId)));
 state.settings.chatFollowing={...existing,revision:3,spaces:choice,groups,standalone:existing.standalone||{}};
 delete state.settings.chatFollowing.observedSpaces;
}
export function setFollowingMode(state,id,mode,ids=[]) {
 const space=state.spaces.find(s=>s.id===id);if(!space||!['all','selected','written','none'].includes(mode)||!isSpaceMember(space))return false;
 const allowed=new Set(conversationRecords(state).filter(c=>c.spaceId===id&&c.kind!=='direct'&&!c.demoHidden&&canReadConversation(state,c)).map(c=>c.id));
 const selected=mode==='selected'?[...new Set(ids)].filter(id=>allowed.has(id)):[];
 preferences(state).spaces[id]={mode:mode==='selected'&&!selected.length?'none':mode,ids:selected};return true;
}
export function setConversationFollowing(state,id,value) {
 const room=conversationRecords(state).find(c=>c.id===id);if(!room||room.kind==='direct'||room.demoHidden||!canReadConversation(state,room))return false;
 if(!room.spaceId){preferences(state).standalone[id]=!!value;return true;}
 const ids=conversationRecords(state).filter(c=>c.spaceId===room.spaceId&&followsConversation(state,c)).map(c=>c.id);
 return setFollowingMode(state,room.spaceId,'selected',value?[...ids,id]:ids.filter(x=>x!==id));
}
export function setGroupParticipation(state,id,value) {
 const room=conversationRecords(state).find(c=>c.id===id);if(!room||room.spaceId||room.kind!=='group'||!canReadConversation(state,room))return false;
 preferences(state).groups[id]=!!value;setConversationFollowing(state,id,value);return true;
}
export function createConversationFollowing(h) {
 const {esc,icon,btn,ibtn,toggle}=h;
 const label=i18nText('Настройка видимости чатов');
 const state=()=>h.getState(),space=id=>state().spaces.find(s=>s.id===id),room=id=>h.getRooms().find(c=>c.id===id);
 const available=id=>h.getRooms().filter(c=>c.spaceId===id&&c.kind!=='direct'&&!c.demoHidden&&canReadConversation(state(),c));
 let draft=null,busy=false;
 async function change(mutator,after) {
  if(busy)return false;busy=true;
  const backup=structuredClone(state().settings.chatFollowing),chats=structuredClone(state().chats),memberships=state().spaces.map(s=>[s.id,s.membership,s.role]);
  try{if(mutator()===false)return false;await h.persist();h.closeSheet();after?.();h.render();return true;}
  catch(error){state().settings.chatFollowing=backup;state().chats=chats;for(const [id,membership,role]of memberships){const s=space(id);if(s){s.membership=membership;s.role=role;}}h.toast(error.message||i18nText('Не удалось сохранить настройки'));return false;}
  finally{busy=false;}
 }
 function open(id) {
  const s=space(id);if(!s||!isSpaceMember(s))return;
  const choice=followingMode(state(),id);draft={space:id,mode:choice.mode,ids:available(id).filter(c=>followsConversation(state(),c)).map(c=>c.id)};
  h.go('following',{followingSpace:id});
 }
 function page() {
  const id=h.getRoute().followingSpace,s=space(id);if(!s||!isSpaceMember(s))return i18nTemplate`<main class="page">${ibtn('back',i18nText('Назад'),'following-back')}<section class="content"><h1>Доступ по приглашению</h1></section></main>`;
  if(!draft||draft.space!==id){const c=followingMode(state(),id);draft={space:id,mode:c.mode,ids:available(id).filter(c=>followsConversation(state(),c)).map(c=>c.id)};}
  const modes=[['all',i18nText('Все чаты'),i18nText('Все доступные чаты, включая новые.')],['selected',i18nText('Выбранные'),i18nText('Только те, которые вы отметите ниже.')],['written',i18nText('С моими сообщениями'),i18nText('Группы, где вы уже писали, в том числе в темах.')],['none',i18nText('Не показывать'),i18nText('Открывать чаты только внутри пространства.')]];
  const rooms=available(id),sections=new Map(spaceRoomGroups(rooms,s.hub?.folders||[]).flatMap(({folder,items})=>items.map(c=>[c.id,folder.name])));
  return i18nTemplate`<main class="page following-page"><header class="helper-page-header">${ibtn('back',i18nText('Назад'),'following-back',{},'glass')}<strong>Показ чатов</strong></header><section class="content following-content"><div><h1>Какие чаты показывать</h1><p class="muted following-caption">В общем списке «Чаты». Доступ к пространству и его чатам сохраняется.</p></div><form id="following-form" class="stack"><fieldset class="following-modes"><legend class="sr-only">Какие чаты пространства показывать в списке «Чаты»</legend>${modes.map(([mode,title,description])=>`<label class="following-mode"><input type="radio" name="followingMode" value="${mode}" ${draft.mode===mode?'checked':''}><span><strong>${title}</strong><small>${description}</small></span></label>`).join('')}</fieldset><div class="following-selection" ${draft.mode==='selected'?'':'hidden'}><div class="section-heading"><h2>Выберите чаты</h2>${btn(i18nText('Выбрать все'),'following-select-all','','button-ghost')}</div><label class="search-field">${icon('search')}<input type="search" id="following-search" placeholder="Название или раздел" aria-label="Поиск чатов и разделов"></label><div class="following-options">${rooms.map(c=>{const section=sections.get(c.id)||i18nText('Без раздела');return `<label class="following-option" data-name="${esc((c.name+' '+section).toLocaleLowerCase(i18nLocale))}">${h.mark(c)}<span class="grow"><strong>${esc(c.name)}</strong><small class="muted">${esc(section)}</small></span><input type="checkbox" name="roomId" value="${esc(c.id)}" ${draft.ids.includes(c.id)?'checked':''}></label>`;}).join('')||i18nText('<p class="muted">Пока нет доступных чатов.</p>')}</div><p class="caption muted following-search-empty" hidden>Ничего не найдено.</p></div><p class="form-error" role="alert"></p><button class="button button-primary button-block" type="submit">Сохранить</button></form></section></main>`;
 }
 function menu(c) {
  const followed=followsConversation(state(),c);
  if(c.spaceId&&!isSpaceMember(space(c.spaceId)))return '';
  return i18nTemplate`<div class="list-row following-control">${icon('list')}<span class="grow"><h3>В общем списке чатов</h3></span>${toggle(followed,i18nText('Показывать в общем списке чатов'),'following-room',{id:c.id})}</div><div class="list-row following-control">${icon(c.muted?'bell-off':'bell')}<span class="grow"><h3>Уведомления</h3></span>${toggle(!c.muted,i18nText('Уведомления'),'following-notifications',{id:c.id})}</div>`;
 }
 function folderMenu(id,folderId) {
  if(!isSpaceMember(space(id)))return '';
  const rooms=folderConversations(state(),id,folderId);if(!rooms.length)return '';
  const count=rooms.filter(c=>followsConversation(state(),c)).length,checked=count===rooms.length?'true':count?'mixed':'false';
  return i18nTemplate`<button type="button" class="list-row" data-action="following-folder" data-id="${esc(id)}" data-folder="${esc(folderId)}" role="checkbox" aria-checked="${checked}">${icon('list')}<span class="grow"><h3>Чаты раздела в общем списке</h3></span>${icon(count===rooms.length?'check':count?'minus':'square')}</button>`;
 }
 function footer(c) {
  const s=space(c.spaceId);
  if(s&&!isSpaceMember(s))return `<div class="channel-footer glass">${btn(i18nText('Вступить в пространство'),'space-join','plus','button-ghost',{id:s.id})}</div>`;
  if(c.kind==='group'&&participatesInGroup(state(),c)&&!canWriteConversation(state(),c))return i18nText('<div class="channel-footer glass"><span>Писать могут только администраторы</span></div>');
  if(!s&&c.kind==='group'&&!participatesInGroup(state(),c))return `<div class="channel-footer glass">${btn(i18nText('Вступить в группу'),'following-participate','adduser','button-primary',{id:c.id})}</div>`;
  return '';
 }
 const actions={
  'following-open':el=>open(el.dataset.id),'following-back':()=>{draft=null;h.back();},
  'following-select-all':()=>{if(!draft)return;draft.ids=available(draft.space).map(c=>c.id);h.render();},
  'following-room':el=>{const c=room(el.dataset.id);if(c)return change(()=>setConversationFollowing(state(),c.id,!followsConversation(state(),c)));},
  'following-participate':el=>{const c=room(el.dataset.id);if(c)return change(()=>setGroupParticipation(state(),c.id,!participatesInGroup(state(),c)));},
  'following-notifications':el=>{const c=room(el.dataset.id);if(!c||!canReadConversation(state(),c)||c.spaceId&&!isSpaceMember(space(c.spaceId)))return;return change(()=>{let item=state().chats.find(x=>x.id===c.id);if(!item){item={id:c.id,spaceId:c.spaceId,kind:c.kind};state().chats.push(item);}item.muted=!c.muted;});},
  'following-folder':el=>{const s=space(el.dataset.id);if(!isSpaceMember(s))return;const rooms=folderConversations(state(),s.id,el.dataset.folder);if(!rooms.length)return;const value=!rooms.every(c=>followsConversation(state(),c)),ids=new Set(available(s.id).filter(c=>followsConversation(state(),c)).map(c=>c.id));for(const c of rooms){if(value)ids.add(c.id);else ids.delete(c.id);}return change(()=>setFollowingMode(state(),s.id,'selected',[...ids]));},
  'following-leave-menu':el=>{const s=space(el.dataset.id);if(!isSpaceMember(s)||s.membership==='owner')return;h.showPopover(i18nText('Выйти из пространства?'),`<p class="muted">${esc(s.name)}</p>${btn(i18nText('Выйти'),'following-leave','logout','button-block',{id:s.id})}${btn(i18nText('Отмена'),'close-sheet','','button-ghost button-block')}`);},
  'following-leave':el=>{const s=space(el.dataset.id);if(!isSpaceMember(s)||s.membership==='owner')return;return change(()=>{s.membership='none';s.role='';preferences(state()).spaces[s.id]={mode:'none',ids:[]};},()=>h.go('chats',{chatTab:'spaces',space:null,chat:null}));},
 };
 function onChange(event) {
  if(!draft||!event.target.closest?.('#following-form'))return false;
  if(event.target.name==='followingMode'){draft.mode=event.target.value;h.render();return true;}
  if(event.target.name==='roomId'){const {value,checked}=event.target;draft.ids=checked?[...new Set([...draft.ids,value])]:draft.ids.filter(id=>id!==value);return true;}
  return false;
 }
 function onInput(event) {
  if(event.target.id!=='following-search')return false;
  const query=event.target.value.trim().toLocaleLowerCase(i18nLocale),form=event.target.closest('form');let count=0;
  for(const el of form.querySelectorAll('.following-option')){el.hidden=!el.dataset.name.includes(query);if(!el.hidden)count++;}
  form.querySelector('.following-search-empty').hidden=!!count;return true;
 }
 async function onSubmit(event) {
  if(event.target.id!=='following-form')return false;event.preventDefault();if(!draft)return true;
  const form=event.target,submit=form.querySelector('[type=submit]');submit.disabled=true;
  try{const saved=await change(()=>setFollowingMode(state(),draft.space,draft.mode,draft.ids),()=>{draft=null;h.back();});if(!saved&&form.isConnected)form.querySelector('.form-error').textContent=i18nText('Не удалось сохранить. Попробуйте ещё раз.');}
  finally{if(form.isConnected)submit.disabled=false;}return true;
 }
 return {label,initialize:()=>initializeFollowing(state()),open,page,menu,folderMenu,footer,actions,onChange,onInput,onSubmit};
}
