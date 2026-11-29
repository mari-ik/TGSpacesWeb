import assert from 'node:assert/strict';
import fs from 'node:fs';
import {applyDemoScenarios} from '../web/demo-scenarios.js';
import {initializeConversations,visibleMessages,TELEGRAM_UPDATES_CHAT} from '../web/conversation-examples.js';
const read=name=>JSON.parse(fs.readFileSync(new URL('../web/'+name,import.meta.url),'utf8'));
const seed=read('seed.json'),hubs=read('hubs.json'),kit=read('scenario-content.json');
const make=()=>{const state=structuredClone(seed);for(const s of state.spaces)s.hub=structuredClone(hubs[s.id]||hubs._default);applyDemoScenarios(state,kit);return state;};
const state=make(),notes=JSON.stringify(state.notes),bookmarks=JSON.stringify(state.bookmarks),original=structuredClone(state.messages['astra-product']);
initializeConversations(state,kit);
assert.equal(state.settings.roomLayout,'top');
assert(state.chats.filter(c=>!c.demoHidden&&c.kind==='direct').length<=6);
const update=state.chats.find(c=>c.id===TELEGRAM_UPDATES_CHAT);assert.equal(update.kind,'channel');assert.equal(update.unread,3);
const news=visibleMessages(state.messages[update.id]);assert.equal(news.length,3);assert(news.every(m=>!m.own&&m.sourceUrl.startsWith('https://telegram.org/blog/')&&m.dateLabel));
for(const space of state.spaces)for(const room of space.chats.filter(c=>!c.demoHidden)) {
 const history=visibleMessages(state.messages[room.id]);
 if(room.kind==='channel')assert(history.length>=3&&history.every(m=>!m.own&&m.title&&m.dateLabel));
 else {assert(history.length>=4&&history.some(m=>m.own));assert(new Set(history.filter(m=>!m.own).map(m=>m.contactId)).size>=2);}
 assert.equal(new Set((state.messages[room.id]||[]).map(m=>m.id)).size,state.messages[room.id].length);
}
for(const id of ['artem','anna','sofia','ivan','max','eva']){const history=visibleMessages(state.messages[id]);assert(history.length>=5&&history.some(m=>m.own)&&history.some(m=>!m.own));}
const group=visibleMessages(state.messages['north-project']);assert(group.some(m=>m.own));assert(new Set(group.filter(m=>!m.own).map(m=>m.contactId)).size>=3);
for(const id of ['travel-planning','creator-sketches']){const messages=visibleMessages(state.messages[id]);assert(messages.some(m=>m.own));assert(new Set(messages.filter(m=>!m.own).map(m=>m.contactId)).size>=2);}
for(const id of ['general','planning','ideas'])assert(visibleMessages(state.messages[id==='general'?'astra-product':'astra-product:'+id]).length>=4);
assert(visibleMessages(state.messages['astra-product'],original[0].id).some(m=>m.id===original[0].id));
for(const message of original)assert(state.messages['astra-product'].some(m=>m.id===message.id),'old source ID survives');
assert.equal(JSON.stringify(state.notes),notes);assert.equal(JSON.stringify(state.bookmarks),bookmarks);
const once=JSON.stringify(state);initializeConversations(state,kit);assert.equal(JSON.stringify(state),once);
const renamed=structuredClone(state);renamed.spaces.find(s=>s.id==='design').chats.find(c=>c.id===TELEGRAM_UPDATES_CHAT).name='Telegram · Обновления';const unchangedHistory=JSON.stringify(renamed.messages);initializeConversations(renamed,kit);assert.equal(renamed.spaces.find(s=>s.id==='design').chats.find(c=>c.id===TELEGRAM_UPDATES_CHAT).name,'Обновления Telegram');assert.equal(JSON.stringify(renamed.messages),unchangedHistory);
const upgraded=structuredClone(state);upgraded.settings.conversationDemoRevision=1;upgraded.chats.find(c=>c.id===TELEGRAM_UPDATES_CHAT).unread=0;initializeConversations(upgraded,kit);
assert.equal(upgraded.chats.find(c=>c.id===TELEGRAM_UPDATES_CHAT).unread,0);for(const history of Object.values(upgraded.messages))assert.equal(new Set(history.map(m=>m.id)).size,history.length,'refresh never duplicates source IDs');
const custom=make(),s=custom.spaces.find(s=>s.id==='north-team');s.name='Моя команда';const before=JSON.stringify(s);custom.messages['olga'].push({id:'authored',text:'Свой текст',own:true});
const chat=custom.spaces.find(s=>s.id==='travel').chats.find(c=>c.id==='travel-planning');chat.name='Мой маршрут';const oldChat=JSON.stringify(chat);
initializeConversations(custom,kit);assert.equal(JSON.stringify(s),before);assert.equal(JSON.stringify(chat),oldChat);assert.equal(custom.chats.find(c=>c.id==='olga').demoHidden,undefined);
const edited=make(),studio=edited.spaces.find(s=>s.id==='creator-studio'),club=studio.chats.find(c=>c.id==='club-books'),room=edited.spaces.find(s=>s.id==='north-team').chats[0],forum=edited.spaces.find(s=>s.id==='astra-team').chats.find(c=>c.id==='astra-product');
edited.messages[club.id]=[{id:'authored-book',text:'Моя встреча'}];room.topics=[{id:'custom',name:'Моя тема'}];forum.topics=[{id:'planning',name:'Мой план'}];
initializeConversations(edited,kit);assert.equal(club.demoHidden,false);assert.deepEqual(room.topics,[{id:'custom',name:'Моя тема'}]);assert.equal(forum.topics.find(t=>t.id==='planning').name,'Мой план');
console.log('Conversation fixtures: distinct channel/group/forum data, fewer visible examples, original source IDs and user changes preserved, coherent dates and idempotence passed.');
