import {i18nLocale,i18nText,i18nTemplate} from './i18n.js?v=233';
const copy=value=>structuredClone(value);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function patchFixture(item,before,after,keys=Object.keys(after)) {
 for(const key of keys)if(key!=='id'&&(item[key]===undefined||same(item[key],before?.[key])))item[key]=copy(after[key]);
}
export function applyDemoScenarios(state,kit) {
 const oldTexts=new Set(kit.legacyMessageTexts),oldIds=new Set(kit.legacyMessageIds);
 const autoMessage=m=>oldTexts.has(m.text)&&(oldIds.has(m.id)||m.id.startsWith('example-'))||m.id.startsWith('example-')&&(/^Здесь собираем обсуждения: /.test(m.text)||/^Обсуждения по теме «.+»\. Здесь можно собрать сообщения и материалы, чтобы они не терялись в общем потоке\.$/.test(m.text));
 for(const recipe of kit.spaces){
  const space=state.spaces.find(s=>s.id===recipe.id);if(!space)continue;
  if(space.hub?.demoWorldRevision)continue;

  if(kit.revision===2&&space.hub?.demoScenarioRevision===1&&(space.name===recipe.target.meta.name||space.name===recipe.previousName)){
   if(space.id==='personal'&&space.visibility==='public'&&recipe.before.space.visibility==='private')space.visibility='private';
   space.hub.demoScenarioRevision=2;
  }
  if(space.hub?.demoScenarioRevision===kit.revision||!recipe.oldNames.includes(space.name))continue;
  const before=recipe.before,target=recipe.target,hub=space.hub;
  if(!hub)continue;
  const meta={...target.meta};if(space.membership!=='owner'){delete meta.membership;delete meta.role;}
  patchFixture(space,before.space,meta);

  if(recipe.oldNames.includes(space.name))space.name=target.meta.name;
  if(hub.about===before.hub.about||hub.about===undefined)hub.about=target.about;
  for(const next of target.chats){
   let chat=space.chats.find(c=>c.id===next.id),old=before.space.chats.find(c=>c.id===next.id)||recipe.generatedChats?.find(c=>c.id===next.id);
   if(!chat){chat=copy(next);space.chats.push(chat);}else if(old)patchFixture(chat,old,next);
   if(!state.chats.some(c=>c.id===chat.id))state.chats.push({id:chat.id,spaceId:space.id,roleId:space.roleId||'personal',kind:'group',unread:0,order:0});
   const sequence=target.messages[chat.id]||[],history=state.messages[chat.id]||=[];
   const fixtures=history.filter(autoMessage);for(const [n,message]of fixtures.entries())if(sequence.length)message.text=sequence[n===fixtures.length-1?sequence.length-1:Math.min(n,sequence.length-2)];
   if(!history.length)history.push(...sequence.slice(0,4).map((text,i)=>({id:`scenario-${chat.id}-${i}`,text,own:false,sender:i%2?i18nText('Лина'):i18nText('Команда'),time:`10:${String(10+i*2).padStart(2,'0')}`,order:i+1})));
   const topics=target.topics[chat.id];
   for(const topic of chat.topics||[]){
    if(topics?.[topic.id]&&[i18nText('Общее'),i18nText('Планы'),i18nText('Идеи'),i18nText('Дизайн'),i18nText('Материалы'),i18nText('Вопросы'),i18nText('Архив')].includes(topic.name))topic.name=topics[topic.id];
    const key=topic.id==='general'?chat.id:chat.id+':'+topic.id;
    if(key===chat.id)continue;
    let i=0;for(const message of state.messages[key]||[])if(autoMessage(message))message.text=i++===0?i18nTemplate`Тема «${topic.name}»: обсуждаем ${chat.name.toLocaleLowerCase(i18nLocale)}.`:(sequence[(i-1)%sequence.length]||i18nText('Важные решения сохраняем в материалах пространства.'));
   }
  }
  hub.folders||=[];
  for(const next of target.folders){
   let folder=hub.folders.find(f=>f.id===next.id);const old=before.hub.folders.find(f=>f.id===next.id)||recipe.generatedFolders?.find(f=>f.id===next.id);
   if(!folder){folder={...copy(next),chatIds:[]};hub.folders.push(folder);}else if(old)patchFixture(folder,old,next,['name']);
   for(const id of next.chatIds)if(!hub.folders.some(f=>f.chatIds.includes(id)))folder.chatIds.push(id);
  }
  hub.materials||=[];
  for(const next of target.materials){
   const item=hub.materials.find(m=>m.id===next.id),old=before.hub.materials.find(m=>m.id===next.id);
   if(!item)hub.materials.push(copy(next));
   else if(old){patchFixture(item,old,next,['title','content']);if(next.items&&old.items&&Array.isArray(item.items)&&same(item.items.map(i=>i.text),old.items.map(i=>i.text)))item.items=next.items.map((i,n)=>({...copy(i),done:!!item.items[n]?.done}));}
  }
  hub.posts||=[];
  for(const next of target.posts){
   const old=before.hub.posts.find(p=>p.id===next.id),post=hub.posts.find(p=>p.id===next.id);
   if(!post)hub.posts.unshift({...copy(next),roleId:space.roleId||'personal'});
   else if(old&&post.text===old.text){post.text=next.text;patchFixture(post,old,next,['images']);if(post.short?.format==='record'){post.short.title=next.text.split('\n')[0];post.short.slides=[{label:i18nText('Запись'),body:next.text}];post.short.cover=post.images?.[0]||'';}}
  }
  if(target.posts.length&&(!hub.announcementId||hub.announcementId===before.hub.announcementId))hub.announcementId=target.posts[0].id;
  hub.events||=[];
  for(const next of target.events){
   const old=before.hub.events.find(e=>e.id===next.id),item=hub.events.find(e=>e.id===next.id);
   if(!item)hub.events.push(copy(next));else if(old&&item.title===old.title)Object.assign(item,copy(next),{attending:!!item.attending});
   const eventPost=hub.posts.find(p=>p.id===`event-${space.id}-${next.id}`);
   if(eventPost&&old&&eventPost.event?.description===old.description){eventPost.event={...copy(next),attending:!!eventPost.event.attending};eventPost.text=next.title+'\n'+next.description;if(eventPost.short){eventPost.short.title=next.title;eventPost.short.slides=[{label:i18nText('Мероприятие'),title:next.title,body:next.description}];}}
  }
  hub.pins||={};
  for(const [id,pin]of Object.entries(target.pins))if(!hub.pins[id]||same(hub.pins[id],before.hub.pins[id]))hub.pins[id]=copy(pin);
  hub.demoScenarioRevision=kit.revision;
 }

 for(const recipe of kit.spaces){
  const space=state.spaces.find(s=>s.id===recipe.id);
  if(space?.hub?.demoWorldRevision)continue;
  if([recipe.previousName,...recipe.previousNames||[]].includes(space?.name))space.name=recipe.target.meta.name;
  if(space?.name!==recipe.target.meta.name||!space.hub||!recipe.target.details)continue;
  if(recipe.previousAbout&&space.hub.about===recipe.previousAbout)space.hub.about=recipe.target.about;
  if(space.hub.details===undefined)space.hub.details=copy(recipe.target.details);
  else patchFixture(space.hub.details,recipe.previousDetails,recipe.target.details,['links','tags','contactId']);
 }

 for(const [id,targetId]of Object.entries(kit.shortRelocations)){
  const destination=state.spaces.find(s=>s.id===targetId);if(!destination?.hub)continue;
  for(const source of state.spaces){
   if(source.id===targetId||source.hub?.demoScenarioRevision!==kit.revision)continue;
   const index=source.hub?.posts.findIndex(p=>p.id===id&&p.author==='hub:'+source.id)??-1;
   if(index<0)continue;
   const [post]=source.hub.posts.splice(index,1);Object.assign(post,{spaceId:targetId,author:'hub:'+targetId,roleId:destination.roleId||'personal'});destination.hub.posts.push(post);
  }
 }
}
