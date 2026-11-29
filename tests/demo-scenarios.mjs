import fs from 'node:fs';
import assert from 'node:assert/strict';
import {applyDemoScenarios} from '../web/demo-scenarios.js';
const read=name=>JSON.parse(fs.readFileSync(new URL('../web/'+name,import.meta.url),'utf8'));
const seed=read('seed.json'),hubs=read('hubs.json'),kit=read('scenario-content.json'),shorts=read('shorts.json');
const state=structuredClone(seed);
for(const s of state.spaces)s.hub=structuredClone(hubs[s.id]||{...hubs._default,folders:[{id:'general',name:'Общие',parentId:'',chatIds:s.chats.map(c=>c.id)}]});
// Model an existing demo session, with bookmarks and real user edits mixed into the examples.
const studio=state.spaces.find(s=>s.id==='creator-blog');
studio.hub.posts.push({id:'read-books',author:'hub:creator-blog',roleId:'creator',spaceId:'creator-blog',text:'Мой комментарий к книге',short:{title:'Книги'},comments:[{id:'reply',text:'Сохранить обсуждение'}],likes:7});
state.bookmarks.push('read-books');
const astra=state.spaces.find(s=>s.id==='astra-team');
astra.hub.materials[0].content='Пользовательская версия брифа — не трогать';
astra.hub.folders.push({id:'my-folder',name:'Моя папка',chatIds:[],parentId:''});
astra.hub.posts.push({id:'my-post',text:'Пользовательский пост',author:state.profile.id});
state.messages['personal-notes'].push({id:'user-message',own:true,text:'Моя заявка на съёмку',image:'uploads/my-photo.jpg'});
const edited=state.messages['personal-notes'].find(m=>m.id==='m-personal-notes');edited.text='Изменённое пользователем сообщение';
// A generated chat from an older release keeps its ID and placement.
const recipe=kit.spaces.find(s=>s.id==='astra-team'),example=recipe.generatedChats[0];
astra.chats.push(structuredClone(example));
astra.hub.folders.push({id:recipe.generatedFolders[0].id,name:recipe.generatedFolders[0].name,parentId:'',chatIds:[example.id]});
state.messages[example.id]=[{id:'example-'+example.id,text:'Здесь собираем обсуждения: новости команды. Можно написать сообщение или поделиться материалом.',own:false}];
const oldMemberships=new Map(seed.spaces.map(s=>[s.id,{membership:s.membership,role:s.role}]));
applyDemoScenarios(state,kit);
assert.equal(state.spaces.filter(s=>s.membership==='owner').length,1);
assert.equal(state.spaces.find(s=>s.membership==='owner').name,'Lina Studio');
assert.equal(state.spaces.find(s=>s.id==='personal').visibility,'private');
assert.equal(astra.name,'Astra');
assert.equal(astra.hub.materials[0].content,'Пользовательская версия брифа — не трогать');
assert.equal(astra.hub.posts.some(p=>p.id==='my-post'),true);
assert.equal(astra.hub.folders.some(f=>f.id==='my-folder'),true);
assert.equal(state.messages['personal-notes'].some(m=>m.id==='user-message'&&m.image==='uploads/my-photo.jpg'),true);
assert.equal(edited.text,'Изменённое пользователем сообщение');
assert.match(state.messages[example.id][0].text,/новости сотрудников/i);
for(const s of state.spaces){
 const old=oldMemberships.get(s.id);
 // This matches the server's restriction on changing an existing non-owner's role.
 if(old.membership!=='owner'){assert.equal(s.membership,old.membership);assert.equal(s.role,old.role);}
 for(const f of s.hub.folders)for(const id of f.chatIds)assert.ok(s.chats.some(c=>c.id===id),s.id+' folder chat '+id);
 for(const [id,pin]of Object.entries(s.hub.pins)){assert.ok(s.chats.some(c=>c.id===id));if(pin.materialId)assert.ok(s.hub.materials.some(m=>m.id===pin.materialId));}
}
const moved=state.spaces.find(s=>s.id==='creator-studio').hub.posts.find(p=>p.id==='read-books');
assert.equal(moved.comments[0].id,'reply');assert.equal(moved.likes,7);assert.equal(state.bookmarks.includes(moved.id),true);
const repaired=structuredClone(state),personal=repaired.spaces.find(s=>s.id==='personal');personal.hub.demoScenarioRevision=1;personal.visibility='public';applyDemoScenarios(repaired,kit);assert.equal(personal.visibility,'private');assert.equal(personal.hub.demoScenarioRevision,2);
const once=JSON.stringify(state);applyDemoScenarios(state,kit);assert.equal(JSON.stringify(state),once);
const upgraded=structuredClone(state),info=upgraded.spaces.find(s=>s.id==='personal');delete info.hub.details;const unchanged=JSON.stringify(info.hub.posts);
applyDemoScenarios(upgraded,kit);assert(info.hub.details.facts.length);assert.equal(JSON.stringify(info.hub.posts),unchanged);
info.hub.details={facts:[{label:'Запись',value:'Мои условия'}],links:[]};applyDemoScenarios(upgraded,kit);assert.equal(info.hub.details.facts[0].value,'Мои условия');
// Existing v117 sessions receive only the recognised name/link changes.
const priorVersion=structuredClone(state),priorHistory=JSON.stringify(priorVersion.messages);
for(const recipe of kit.spaces){const sp=priorVersion.spaces.find(s=>s.id===recipe.id);sp.name=recipe.previousName;sp.hub.details={...sp.hub.details,...structuredClone(recipe.previousDetails)};}
applyDemoScenarios(priorVersion,kit);
for(const recipe of kit.spaces){const sp=priorVersion.spaces.find(s=>s.id===recipe.id);assert.equal(sp.name,recipe.target.meta.name);assert(sp.hub.details.links.every(link=>link.url&&!link.materialId));}
assert.equal(JSON.stringify(priorVersion.messages),priorHistory);
// A renamed space is user-owned content: do not apply the fixture rewrite there.
const custom=structuredClone(seed);custom.spaces.forEach(s=>s.hub=structuredClone(hubs[s.id]||hubs._default));custom.spaces.find(s=>s.id==='personal').name='Мой собственный проект';
const restricted=custom.spaces.find(s=>s.id==='creator-blog');restricted.membership='member';const restrictedRole=restricted.role;
applyDemoScenarios(custom,kit);assert.equal(custom.spaces.find(s=>s.id==='personal').name,'Мой собственный проект');assert.equal(restricted.role,restrictedRole);assert.equal(restricted.membership,'member');
const story=shorts.find(s=>s.id==='read-lake-weekend');assert.ok(story);assert.equal(story.format,'longread');assert.equal(story.slides.length,3);assert.equal(story.order,-1000001);
for(const slide of story.slides)assert.ok(fs.existsSync(new URL('../web/'+slide.cover,import.meta.url)));
console.log('Demo scenarios: coherent fixtures, preserved custom content/IDs/bookmarks, unchanged non-owner permissions, topic/folder references and idempotence passed.');

const formerBrand=structuredClone(state);formerBrand.spaces.find(s=>s.id==='personal').name='Лина Орлова';const ownName=formerBrand.profile.name;applyDemoScenarios(formerBrand,kit);assert.equal(formerBrand.spaces.find(s=>s.id==='personal').name,'Lina Studio');assert.equal(formerBrand.profile.name,ownName);

const previousAbout=structuredClone(state),oldTravel=previousAbout.spaces.find(s=>s.id==='travel'),travelRecipe=kit.spaces.find(s=>s.id==='travel');
oldTravel.hub.about=travelRecipe.previousAbout;applyDemoScenarios(previousAbout,kit);assert.match(oldTravel.hub.about,/«Горизонт»/);assert.doesNotMatch(oldTravel.hub.about,/«Маршрут»/);
oldTravel.hub.about='Наше собственное описание';applyDemoScenarios(previousAbout,kit);assert.equal(oldTravel.hub.about,'Наше собственное описание');
