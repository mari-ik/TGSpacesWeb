import fs from 'node:fs';
import assert from 'node:assert/strict';
import {applyDemoScenarios} from '../web/demo-scenarios.js';
import {initializeConversations, visibleMessages} from '../web/conversation-examples.js';
import {initializeDemoWorlds} from '../web/demo-worlds.js';
import {contextSpaces, visibleStories} from '../web/communication-model.js';
import {conversationRecords, initializeFollowing, followsConversation, participatesInGroup} from '../web/conversation-following.js';
const read=name=>JSON.parse(fs.readFileSync(new URL('../web/'+name,import.meta.url),'utf8'));
const seed=read('seed.json'), hubs=read('hubs.json'), kit=read('scenario-content.json');
const worldRevision=(world,revision)=>{while(world.previous&&(world.revision||1)>revision)world=world.previous;return structuredClone(world);};
const make=()=>{
 const s=structuredClone(seed);
 for(const space of s.spaces){
  space.hub=structuredClone(hubs[space.id]||hubs._default);
  if(!space.hub.folders.length)space.hub.folders=[{id:'general',name:'Общие',parentId:'',chatIds:space.chats.map(c=>c.id)}];
 }
 applyDemoScenarios(s,kit);initializeConversations(s,kit);return s;
};
const state=make(), beforeNotes=JSON.stringify(state.notes), permissions=state.spaces.map(s=>[s.id,s.membership,s.role]);
initializeDemoWorlds(state,kit);initializeFollowing(state);
const clubSpace=state.spaces.find(s=>s.id==='creator-studio');
const clubConversations=()=>conversationRecords(state).filter(c=>(c.kind==='direct'?c.roleId:state.spaces.find(s=>s.id===c.spaceId)?.roleId)==='creator'&&followsConversation(state,c));
assert.deepEqual(new Set(clubConversations().map(c=>c.id)),new Set(['ivan','creator-sketches','book-announcements']));
assert.equal(state.contacts.find(c=>c.id==='ivan').roleId,clubSpace.roleId);
assert(state.contacts.find(c=>c.id==='ivan').contextIds?.includes('creator')??true);
const emptyClub=structuredClone(state);
emptyClub.settings.chatFollowing.revision=2;
emptyClub.settings.chatFollowing.spaces['creator-studio']={mode:'none',ids:[]};
emptyClub.settings.chatFollowing.spaces.design={mode:'none',ids:[]};
initializeFollowing(emptyClub);
assert.deepEqual(new Set(emptyClub.settings.chatFollowing.spaces['creator-studio'].ids),new Set(['creator-sketches','book-announcements']));
assert.deepEqual(emptyClub.settings.chatFollowing.spaces.design,{mode:'none',ids:[]});
emptyClub.settings.chatFollowing.spaces['creator-studio']={mode:'none',ids:[]};
initializeFollowing(emptyClub);
assert.deepEqual(emptyClub.settings.chatFollowing.spaces['creator-studio'],{mode:'none',ids:[]},'The repaired preset is not reapplied after the user hides the club chats');
assert.deepEqual(contextSpaces(state.spaces,'personal').map(s=>s.name).sort(),kit.worlds.spaces.map(s=>s.meta.name).sort());
assert.deepEqual(state.spaces.map(s=>[s.id,s.membership,s.role]),permissions,'Content does not grant new space permissions');
assert.equal(contextSpaces(state.spaces,'personal').filter(s=>s.membership==='owner').length,1);
for(const world of kit.worlds.spaces){
 const space=state.spaces.find(s=>s.id===world.id), visible=space.chats.filter(c=>!c.demoHidden);
 assert.equal(visible.length,world.chats.length);
 assert.equal(space.logo,world.meta.logo);
 assert(fs.existsSync(new URL('../web/'+space.logo,import.meta.url)));
 assert.equal(new Set(space.hub.folders.map(f=>f.id)).size,space.hub.folders.length);
 assert.deepEqual(space.hub.folders.map(f=>f.name),world.folders.map(f=>f.name));
 assert(space.hub.folders.every(f=>!f.parentId),'One level of sections');
 const placed=space.hub.folders.flatMap(f=>f.chatIds);
 assert.equal(new Set(placed).size,placed.length,'Rooms have a single section');
 assert(placed.every(id=>visible.some(c=>c.id===id)));
 assert(visible.some(c=>c.kind==='channel'&&!placed.includes(c.id)),'Root channels remain outside folders');
 for(const room of visible){
  for(const topic of room.topics?.filter(t=>!t.demoHidden)||[{id:'general'}]){
   const key=topic.id==='general'?room.id:room.id+':'+topic.id,messages=visibleMessages(state.messages[key]);
   assert.equal(messages.length,world.messages[key].length,key+' must not retain unrelated legacy demo lines');
   if(room.kind==='channel')assert(messages.length>=3&&messages.every(m=>m.title&&!m.own&&m.dateLabel));
   else{
    assert(messages.length>=5&&messages.some(m=>m.own),key+' needs a live group conversation');
    assert(new Set(messages.filter(m=>!m.own).map(m=>m.contactId)).size>=2,key+' needs several authors');
   }
   assert.equal(new Set(state.messages[key].map(m=>m.id)).size,state.messages[key].length);
  }
 }
 assert(space.hub.materials.some(m=>!m.demoHidden));
 for(const post of space.hub.posts.filter(p=>!p.demoHidden))for(const src of post.images)assert(fs.existsSync(new URL('../web/'+src,import.meta.url)),'Post image exists');
}
const telegram=state.spaces.find(s=>s.id==='design');
assert(!telegram.hub.folders.some(f=>f.chatIds.includes('design-feedback')));
assert(visibleMessages(state.messages['design-feedback']).every(m=>m.sourceUrl.startsWith('https://telegram.org/blog/')));
assert(!conversationRecords(state).filter(c=>followsConversation(state,c)).some(c=>kit.worlds.retired.includes(c.spaceId)));
assert(!visibleStories(state,'personal','spaces').some(s=>kit.worlds.retired.includes(s.spaceId)));
assert.equal(JSON.stringify(state.notes),beforeNotes);
const once=JSON.stringify(state);initializeDemoWorlds(state,kit);assert.equal(JSON.stringify(state),once);

const custom=make(), personal=custom.spaces.find(s=>s.id==='personal'), edited=custom.spaces.find(s=>s.id==='design');
personal.name='Мой настоящий проект';const unchanged=JSON.stringify(personal);
edited.hub.materials.push({id:'authored-doc',title:'Мой документ',kind:'document',content:'Не менять'});
edited.hub.posts.push({id:'authored-post',author:custom.profile.id,text:'Мой пост'});
edited.hub.folders.push({id:'authored-folder',name:'Мой раздел',parentId:'',chatIds:['design-general']});
custom.messages['design-general'].push({id:'authored-message',text:'Мой вопрос',own:true});
custom.bookmarks.push('design-welcome');const source=structuredClone(edited.hub.posts.find(p=>p.id==='design-welcome'));
initializeDemoWorlds(custom,kit);
assert.equal(JSON.stringify(personal),unchanged);
assert(edited.hub.materials.some(m=>m.id==='authored-doc'&&!m.demoHidden));
assert(edited.hub.posts.some(p=>p.id==='authored-post'&&!p.demoHidden));
assert.deepEqual(edited.hub.folders.find(f=>f.id==='authored-folder').chatIds,['design-general']);
assert(visibleMessages(custom.messages['design-general']).some(m=>m.id==='authored-message'));
assert(edited.hub.posts.some(p=>p.id===source.id&&p.text===source.text),'Saved source still resolves');
assert(custom.bookmarks.includes(source.id));
const prior=make();prior.settings.chatFollowing={revision:1,spaces:{design:{mode:'none',ids:[]}},groups:{'astra-product':false},standalone:{}};
initializeDemoWorlds(prior,kit);initializeFollowing(prior);assert.deepEqual(prior.settings.chatFollowing.spaces.design,{mode:'none',ids:[]});
assert(participatesInGroup(prior,conversationRecords(prior).find(c=>c.id==='office-kitchen')));
assert(participatesInGroup(prior,conversationRecords(prior).find(c=>c.id==='astra-product')));
console.log('Demo worlds: four scenarios, root channels, live groups/topics, consistent branding, retired fixtures hidden, authored content/sources/permissions/following and idempotence preserved.');

// The published v148 state must upgrade only its work scenario, including saved source IDs.
const rings=kit.worlds.spaces.find(s=>s.id==='astra-team'), previousKit=structuredClone(kit);
previousKit.worlds.spaces=previousKit.worlds.spaces.map(s=>s.id==='astra-team'?worldRevision(rings,1):s);
delete previousKit.worlds.directMessages.sofia;delete previousKit.worlds.dialogRevisions;
const upgraded=make();initializeDemoWorlds(upgraded,previousKit);initializeFollowing(upgraded);
const previousWork=upgraded.spaces.find(s=>s.id==='astra-team'), priorMessages=visibleMessages(upgraded.messages['astra-product']);
upgraded.roles.find(r=>r.id==='astra').label='Сбер';
const otherSpaces=JSON.stringify(upgraded.spaces.filter(s=>s.id!=='astra-team'));
const keptChoice=JSON.stringify(upgraded.settings.chatFollowing), priorSource=structuredClone(priorMessages[0]);
upgraded.bookmarks.push('world-office-week');
initializeDemoWorlds(upgraded,kit);
assert.equal(previousWork.name,rings.meta.name);
assert.equal(previousWork.hub.demoWorldRevision,rings.revision);
assert.equal(JSON.stringify(upgraded.spaces.filter(s=>s.id!=='astra-team')),otherSpaces);
assert.equal(JSON.stringify(upgraded.settings.chatFollowing),keptChoice);
assert(!previousWork.hub.posts.filter(p=>!p.demoHidden).some(p=>p.id.startsWith('world-office-')));
assert(!previousWork.hub.materials.filter(p=>!p.demoHidden).some(p=>p.id.startsWith('world-office-')));
assert(previousWork.hub.posts.some(p=>p.id==='world-office-week'&&p.demoHidden));
assert(upgraded.messages['astra-product'].some(m=>m.id===priorSource.id&&m.text===priorSource.text&&m.demoHidden));
assert(visibleMessages(upgraded.messages['astra-product'],priorSource.id).some(m=>m.id===priorSource.id));
assert.equal(upgraded.roles.find(r=>r.id==='astra').label,'Съёмки');
for(const actor of rings.contacts.filter(c=>c.id.startsWith('rop-'))){
 const p=upgraded.contacts.find(p=>p.id===actor.id);assert(p);assert.equal(p.occupation,actor.occupation);assert(p.spaceIds.includes('astra-team'));
}
assert(visibleMessages(upgraded.messages['astra-product:ideas']).some(m=>m.contactId==='rop-elrond'));
const upgradedOnce=JSON.stringify(upgraded);initializeDemoWorlds(upgraded,kit);assert.equal(JSON.stringify(upgraded),upgradedOnce);
const customWork=make();initializeDemoWorlds(customWork,previousKit);
const customSpace=customWork.spaces.find(s=>s.id==='astra-team');
customSpace.hub.folders[0].name='Моя сценарная';customSpace.hub.folders[0].access={audience:'roles',roles:['Участник']};
customSpace.hub.details.facts=[{label:'Мои условия',value:'Не менять'}];
customSpace.chats.find(c=>c.id==='astra-research').name='Мой чат';
customWork.contacts.find(p=>p.id==='sofia').occupation='Моя должность';
initializeDemoWorlds(customWork,kit);
assert(customSpace.hub.folders.some(f=>f.name==='Моя сценарная'&&f.access.audience==='roles'));
assert.equal(new Set(customSpace.hub.folders.map(f=>f.id)).size,customSpace.hub.folders.length);
assert.equal(customSpace.chats.find(c=>c.id==='astra-research').name,'Мой чат');
assert.equal(customSpace.hub.details.facts[0].label,'Мои условия');
assert.equal(customWork.contacts.find(p=>p.id==='sofia').occupation,'Моя должность');
console.log('Work parody: v148 upgrade, only work space changed, cast/roles, archived sources, selected following, custom names/access/profile fields and idempotence passed.');

// The latest published v149 fixtures update their existing posts and identities in place.
const v149=structuredClone(kit);
v149.worlds.spaces=v149.worlds.spaces.map(s=>worldRevision(s,s.id==='astra-team'?2:1));
delete v149.worlds.retiredPersonas;delete v149.worlds.dialogRevisions.eva;
const latest=make();initializeDemoWorlds(latest,v149);
latest.settings.activeRole='north';latest.settings.chatContext='north';
const blog=latest.spaces.find(s=>s.id==='personal');
blog.hub.posts.find(p=>p.id==='world-million-welcome').likes=25;
const savedPost=blog.hub.posts.find(p=>p.id==='world-million-question');
savedPost.images=['uploads/my-photo.webp'];
initializeDemoWorlds(latest,kit);
assert.equal(latest.roles.find(r=>r.id==='north').demoHidden,true);
assert.equal(latest.settings.activeRole,'personal');assert.equal(latest.settings.chatContext,'personal');
assert.equal(latest.roles.find(r=>r.id==='astra').profile.occupation,'Художник-постановщик');
assert.equal(latest.roles.find(r=>r.id==='creator').profile.occupation,'Участница книжного клуба');
assert.equal(blog.name,'Лина Орлова · бизнес-коуч');assert(blog.hub.about.startsWith('Привет! Я Лина Орлова, мне 19.'));
assert(!blog.hub.folders.some(f=>f.name==='Команда'));
assert(blog.chats.find(c=>c.id==='million-editorial').demoHidden);
assert.equal(blog.hub.posts.find(p=>p.id==='world-million-welcome').likes,25);
assert.deepEqual(blog.hub.posts.find(p=>p.id==='world-million-welcome').images,['assets/spaces/lina-comfort-zone.webp']);
assert.deepEqual(savedPost.images,['uploads/my-photo.webp'],'Preserve a user-selected photo');
assert.equal(blog.hub.posts.filter(p=>!p.demoHidden&&p.id==='world-million-welcome').length,1);
assert(!latest.spaces.find(s=>s.id==='astra-team').description.includes('пароди'));
assert.equal(latest.spaces.find(s=>s.id==='astra-team').hub.appearance.palette,'lavender');
const stable=JSON.stringify(latest);initializeDemoWorlds(latest,kit);assert.equal(JSON.stringify(latest),stable);
const editedPersona=make();editedPersona.roles.find(r=>r.id==='north').presentationEdited=true;
initializeDemoWorlds(editedPersona,kit);assert(!editedPersona.roles.find(r=>r.id==='north').demoHidden);
console.log('v149 consistency: visible personas/jobs, old consultant hidden, contextual branding/photos, team removal, existing posts updated without losing custom photos/likes, and idempotence passed.');

const reloadName=blog.name;applyDemoScenarios(latest,kit);initializeConversations(latest,kit);initializeDemoWorlds(latest,kit);
assert.equal(blog.name,reloadName,'Legacy name aliases must not undo the current world after reload');
assert.equal(latest.spaces.find(s=>s.id==='creator-studio').name,'Ещё главу');
console.log('Boot ordering: old aliases cannot rename the current personal brand after save/reload.');

// A channel-only refresh retains the surrounding chats and old saved-message sources.
const updates=make();initializeDemoWorlds(updates,kit);
const updatesHub=updates.spaces.find(s=>s.id==='design').hub;
delete updatesHub.demoMessageRevisions;
const oldUpdate={id:'scenario-world-design-feedback-0',text:'Прежний анонс',own:false};
updates.messages['design-feedback']=[oldUpdate];
const untouchedMessages=JSON.stringify(Object.fromEntries(Object.entries(updates.messages).filter(([key])=>key!=='design-feedback')));
initializeDemoWorlds(updates,kit);
const actualUpdates=visibleMessages(updates.messages['design-feedback']);
assert.equal(actualUpdates.length,3);
assert(actualUpdates.every(m=>m.image&&m.sourceUrl.startsWith('https://telegram.org/blog/')&&m.excerpt&&m.time===''&&!m.views));
assert.deepEqual(actualUpdates.map(m=>m.dateLabel),['11 июня 2026','14 июля 2026','25 августа 2026']);
for(const m of actualUpdates)assert(fs.existsSync(new URL('../web/'+m.image,import.meta.url)));
assert(updates.messages['design-feedback'].some(m=>m.id===oldUpdate.id&&m.demoHidden));
assert.equal(JSON.stringify(Object.fromEntries(Object.entries(updates.messages).filter(([key])=>key!=='design-feedback'))),untouchedMessages);
const updatesOnce=JSON.stringify(updates);initializeDemoWorlds(updates,kit);assert.equal(JSON.stringify(updates),updatesOnce);
console.log('Official updates: three dated source excerpts/images, channel-only migration, saved sources, no invented counters/times, unchanged surrounding conversations and idempotence passed.');

// v158 content changes only the two revised worlds, preserving rights and authored sources.
const v158=structuredClone(kit);v158.worlds.spaces=v158.worlds.spaces.map(s=>worldRevision(s,s.id==='personal'?2:s.id==='astra-team'?3:s.revision||1));
const contentUpgrade=make();initializeDemoWorlds(contentUpgrade,v158);initializeFollowing(contentUpgrade);
const roleSnapshot=JSON.stringify(contentUpgrade.spaces.map(s=>[s.id,s.membership,s.role,s.roleId]));
const otherSnapshot=JSON.stringify(contentUpgrade.spaces.filter(s=>!['personal','astra-team'].includes(s.id)));
const oldPost=contentUpgrade.spaces.find(s=>s.id==='personal').hub.posts.find(p=>p.id==='world-million-welcome');oldPost.likes=61;
oldPost.short={format:'record',title:oldPost.text.split('\n')[0].slice(0,80),slides:[{label:'Запись',title:'',body:oldPost.text}],order:0};
const sourceMessage=structuredClone(visibleMessages(contentUpgrade.messages['office-kitchen'])[0]);
contentUpgrade.messages['office-kitchen'].push({id:'authored-prop-note',text:'Моя заметка по площадке',own:true});
const editedLegacy=contentUpgrade.messages['astra-research'].find(m=>m.id==='m-astra-research');editedLegacy.text='Мой собственный текст вместо начального демо';delete editedLegacy.demoHidden;
contentUpgrade.settings.chatFollowing.spaces.personal={mode:'none',ids:[]};
initializeDemoWorlds(contentUpgrade,kit);
assert.equal(JSON.stringify(contentUpgrade.spaces.map(s=>[s.id,s.membership,s.role,s.roleId])),roleSnapshot);
assert.equal(JSON.stringify(contentUpgrade.spaces.filter(s=>!['personal','astra-team'].includes(s.id))),otherSnapshot);
assert.deepEqual(contentUpgrade.settings.chatFollowing.spaces.personal,{mode:'none',ids:[]});
assert.equal(oldPost.likes,61);assert(!oldPost.text.includes('Вернулась за курткой'));
assert.equal(oldPost.short.slides[0].body,oldPost.text,'Generated record body must follow the updated post text');
assert.equal(oldPost.short.title,oldPost.text.split('\n')[0].slice(0,80));
assert(contentUpgrade.messages['office-kitchen'].some(m=>m.id===sourceMessage.id&&m.demoHidden&&m.text===sourceMessage.text));
assert(visibleMessages(contentUpgrade.messages['office-kitchen']).some(m=>m.id==='authored-prop-note'));
assert(visibleMessages(contentUpgrade.messages['astra-research']).some(m=>m.id==='m-astra-research'&&m.text==='Мой собственный текст вместо начального демо'));
assert.equal(contentUpgrade.contacts.find(c=>c.id==='rop-elrond').name,'Роберт Арамайо');
assert.equal(contentUpgrade.contacts.find(c=>c.id==='rop-elrond').occupation,'Элронд · актёр');
assert.equal(contentUpgrade.contacts.find(c=>c.id==='rop-elrond').memberships.find(m=>m.spaceId==='astra-team').role,'Элронд · актёр');
for(const id of ['personal','astra-team']){
 const world=kit.worlds.spaces.find(s=>s.id===id),active=JSON.stringify({about:world.about,details:world.details,messages:world.messages,posts:world.posts,materials:world.materials});
 assert.doesNotMatch(active,/корпоратива|Пока мама|табличке|Вернулась за курткой|Келеборн приглашён|пародийн/);
}
assert(visibleMessages(contentUpgrade.messages['astra-product:planning']).some(m=>m.text.includes('сплав')));
assert(visibleMessages(contentUpgrade.messages['office-kitchen']).some(m=>m.text.includes('Дисе')));
const contentStable=JSON.stringify(contentUpgrade);initializeDemoWorlds(contentUpgrade,kit);assert.equal(JSON.stringify(contentUpgrade),contentStable);
console.log('Content v159: v158 upgrade, serious coach voice, production conversations, actor identities, unchanged other worlds/rights/selections, archived sources, authored messages and post reactions preserved.');
