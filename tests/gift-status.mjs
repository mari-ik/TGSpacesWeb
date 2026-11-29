import assert from 'node:assert/strict';
import fs from 'node:fs';
import {initializeCreatorGifts,purchaseCreatorGift} from '../web/gift-creators-model.js';
import {setGiftDisplay} from '../web/gift-display.js';
import {renderGiftStatus,renderIdentityStatus} from '../web/gift-status.js';
import {applyDemoScenarios} from '../web/demo-scenarios.js';
import {initializeDemoWorlds} from '../web/demo-worlds.js';

const fixture=()=>({
 profile:{id:'lina',name:'Лина Орлова',username:'lina_orlova',avatar:'assets/avatar-lina.jpg',occupation:'Бизнес-коуч · наставник по личному бренду'},
 contacts:[{id:'artem',name:'Артём Соколов',username:'artem_demo',avatar:'assets/avatar-artem.jpg',roleId:'personal'},{id:'sofia',name:'София'}],
 spaces:[{id:'personal',name:'Лина Орлова · бизнес-коуч',roleId:'personal',membership:'owner',visibility:'public',hub:{demoWorldRevision:3}}],
 settings:{gifts:{items:[]}}
});
const state=fixture();initializeCreatorGifts(state);
const store=state.settings.gifts,artem=state.contacts[0],release=store.releases.find(item=>item.id==='growth-point'),example=store.items[0];
assert.equal(store.items.length,1);
assert.equal(example.id,artem.statusGiftId);
assert.equal(example.ownerType,'profile');assert.equal(example.ownerId,'artem');assert.equal(example.purchasedBy,'artem');
assert.equal(example.releaseId,release.id);assert.equal(example.designId,release.id);assert.equal(example.serial,1);assert.equal(release.issued,1);
assert.equal(example.visible,true);assert.equal(example.featured,true);assert.equal(store.statusGiftId,'');
const profile=renderGiftStatus(state,'artem'),inline=renderGiftStatus(state,'artem',{interactive:false});
assert.match(profile,/^<button type="button" class="creator-profile-status" data-action="gift-owned"/);
assert.match(profile,new RegExp(`data-id="${example.id}"`));assert.match(profile,/assets\/gifts\/growth-point.webp/);
assert.match(inline,/^<span class="gift-inline-status"[^>]*role="img"/);assert.doesNotMatch(inline,/<button|data-action|data-id/);
for(const mark of [profile,inline])assert.match(mark,new RegExp(`data-gift-id="${example.id}"`));
assert.equal(renderGiftStatus(state,'lina'),'');assert.equal(renderGiftStatus(state,'sofia'),'');assert.equal(renderGiftStatus(state,'sub:astra'),'');
assert.doesNotMatch(renderIdentityStatus(state,'artem'),/class="premium"/);
assert.equal(renderIdentityStatus(state,'sofia'),'');
const premiumState=structuredClone(state);
premiumState.contacts.find(p=>p.id==='sofia').premium=true;
assert.match(renderIdentityStatus(premiumState,'sofia'),/class="premium"/);
premiumState.contacts.find(p=>p.id==='artem').premium=true;
assert.doesNotMatch(renderIdentityStatus(premiumState,'artem'),/class="premium"/);
assert.match(renderIdentityStatus(premiumState,'artem'),/data-gift-id=/);
assert.equal(renderIdentityStatus(premiumState,'sofia',{placement:'avatar'}),'');
premiumState.contacts.find(p=>p.id==='sofia').privacy={publicProfile:false};
assert.equal(renderIdentityStatus(premiumState,'sofia'),'');
const initialized=JSON.stringify(state);initializeCreatorGifts(state);assert.equal(JSON.stringify(state),initialized);

for(const alter of [
 s=>s.settings.gifts.items[0].hidden=true,
 s=>s.settings.gifts.items[0].ownerId='sofia',
 s=>s.settings.gifts.items[0].ownerType='space',
 s=>s.settings.gifts.items[0].releaseId='missing',
 s=>s.settings.gifts.items[0].designId='toy-bear',
 s=>s.settings.gifts.items[0].serial=0,
 s=>s.settings.gifts.items[0].serial=2,
 s=>s.settings.gifts.releases[0].status='draft',
 s=>s.settings.gifts.releases[0].deleted=true,
 s=>s.settings.gifts.releases[0].issued=0,
 s=>s.settings.gifts.releases[0].supply=0,
 s=>s.settings.gifts.releases[0].image='https://external.example/gift.png',
 s=>s.settings.gifts.applications[0].status='submitted',
 s=>s.settings.gifts.applications[0].spaceId='another-space',
 s=>s.spaces[0].hidden=true,
 s=>{s.spaces[0].visibility='private';s.spaces[0].membership='none';},
 s=>s.contacts[0].demoHidden=true,
 s=>s.contacts[0].privacy={showGifts:false},
 s=>s.contacts[0].privacy={publicProfile:false},
 s=>s.contacts[0].privacy={profileAccess:{audience:'nobody'}},
 s=>s.contacts[0].privacy={profileAccess:{audience:'contacts'}},
 s=>s.contacts[0].presentation={kind:'subprofile',ref:'sub:reader',name:'Артём из клуба',statusGiftId:example.id},
 s=>s.contacts[0].profileRef='sub:work',
]) {
 const hidden=structuredClone(state);alter(hidden);
 assert.equal(renderGiftStatus(hidden,'artem'),'');
 assert.equal(renderGiftStatus(hidden,'artem',{interactive:false}),'');
}
const escaped=structuredClone(state);escaped.settings.gifts.releases[0].name='Ключ "<бренда>"';
assert.match(renderGiftStatus(escaped,'artem'),/Ключ &quot;&lt;бренда&gt;&quot;/);
assert.doesNotMatch(renderGiftStatus(escaped,'artem'),/<бренда>/);
const selected=purchaseCreatorGift(state,release.id,{type:'profile',id:'lina'},{id:'my-key',fromName:'Лина'});
assert.equal(selected.serial,2);assert.equal(store.statusGiftId,'');assert.equal(artem.statusGiftId,example.id);
assert.equal(renderGiftStatus(state,'lina'),'');
setGiftDisplay(state,selected.id,'name',true);assert.match(renderGiftStatus(state,'lina'),/data-id="my-key"/);
assert.match(renderGiftStatus(state,'artem'),new RegExp(example.id));

const decorated=structuredClone(state);decorated.settings.gifts.items[0].visible=false;
assert.match(renderGiftStatus(decorated,'artem'),new RegExp(example.id));
const standard={id:'ordinary-rose',ownerType:'profile',ownerId:'lina',designId:'eternal-rose',visible:false,featured:false};
store.items.push(standard);setGiftDisplay(state,standard.id,'name',true);setGiftDisplay(state,standard.id,'avatar',true);
assert.match(renderGiftStatus(state,'lina'),/eternal-rose-v2.webp/);
assert.match(renderGiftStatus(state,'lina',{placement:'avatar'}),/eternal-rose-v2.webp/);
assert.equal(standard.visible,false);assert.equal(standard.featured,false);
const sofiaHeart={id:'sofia-heart',ownerType:'profile',ownerId:'sofia',designId:'heart-locket',visible:true,featured:true};
store.items.push(sofiaHeart);state.contacts.find(p=>p.id==='sofia').avatarGiftId=sofiaHeart.id;
const smallAvatar=renderGiftStatus(state,'sofia',{placement:'avatar',interactive:false});
assert.match(smallAvatar,/class="gift-avatar-mark"/);assert.match(smallAvatar,/heart-locket-v2.webp/);
assert.doesNotMatch(smallAvatar,/<button|data-action/);assert.equal(renderGiftStatus(state,'sofia'),'');
for(const change of [
 s=>s.contacts.find(p=>p.id==='sofia').privacy={showGifts:false},
 s=>s.contacts.find(p=>p.id==='sofia').presentation={kind:'subprofile',ref:'sub:work'},
 s=>s.settings.gifts.items.find(g=>g.id==='sofia-heart').ownerId='lina',
 s=>s.settings.gifts.items.find(g=>g.id==='sofia-heart').deleted=true
]){
 const privateState=structuredClone(state);change(privateState);
 assert.equal(renderGiftStatus(privateState,'sofia',{placement:'avatar',interactive:false}),'');
}

const spaceCopy=purchaseCreatorGift(state,release.id,{type:'space',id:'personal'},{id:'space-key',fromName:'Лина'});
setGiftDisplay(state,spaceCopy.id,'avatar',true);setGiftDisplay(state,spaceCopy.id,'name',true);
assert.equal(store.avatarGiftId,standard.id);assert.equal(store.statusGiftId,standard.id);
assert.deepEqual(store.spaceDisplays.personal,{avatarGiftId:'space-key',statusGiftId:'space-key'});
assert.match(renderGiftStatus(state,'personal',{type:'space',placement:'avatar'}),/creator-avatar-gift.*data-id="space-key"/);
assert.match(renderGiftStatus(state,'personal',{type:'space'}),/creator-profile-status.*data-id="space-key"/);
assert.equal(spaceCopy.visible,false);
setGiftDisplay(state,spaceCopy.id,'avatar',false);
assert.equal(renderGiftStatus(state,'personal',{type:'space',placement:'avatar'}),'');
assert.match(renderGiftStatus(state,'personal',{type:'space'}),/space-key/);
const inaccessible=structuredClone(state);inaccessible.spaces[0].visibility='private';inaccessible.spaces[0].membership='none';
assert.equal(renderGiftStatus(inaccessible,'personal',{type:'space'}),'');
assert.throws(()=>setGiftDisplay(inaccessible,spaceCopy.id,'name',false));
const wrongOwner=structuredClone(state);wrongOwner.settings.gifts.spaceDisplays.personal.statusGiftId=standard.id;
assert.equal(renderGiftStatus(wrongOwner,'personal',{type:'space'}),'');

for(const alter of [
 s=>delete s.spaces[0].hub.demoWorldRevision,
 s=>s.spaces[0].name='Моё пространство',
 s=>s.spaces[0].membership='admin',
 s=>s.profile.name='Другое имя',
 s=>s.profile.avatar='/uploads/my-avatar',
 s=>s.profile.occupation='Моя должность',
 s=>s.contacts[0].name='Мой Артём',
 s=>s.contacts[0].saved=false,
 s=>s.contacts[0].presentation={kind:'subprofile',ref:'sub:reader'},
 s=>s.contacts[0].statusGiftId='',
]) {
 const customized=fixture();alter(customized);initializeCreatorGifts(customized);
 assert.equal(customized.settings.gifts.items.length,0);
 assert.equal(customized.settings.gifts.releases.find(item=>item.id==='growth-point')?.issued??0,0);
}
const conflict=fixture(),existing={id:example.id,ownerType:'profile',ownerId:'sofia',designId:'toy-bear',visible:false};
conflict.settings.gifts.items.push(existing);initializeCreatorGifts(conflict);
assert.deepEqual(conflict.settings.gifts.items,[existing]);assert.equal(conflict.contacts[0].statusGiftId,undefined);
const emptied=fixture();initializeCreatorGifts(emptied);emptied.settings.gifts.items=[];delete emptied.contacts[0].statusGiftId;
initializeCreatorGifts(emptied);assert.equal(emptied.settings.gifts.items.length,0);assert.equal(emptied.contacts[0].statusGiftId,undefined);

const read=name=>JSON.parse(fs.readFileSync(new URL('../web/'+name,import.meta.url),'utf8'));
const world=read('seed.json'),hubs=read('hubs.json'),kit=read('scenario-content.json');
for(const space of world.spaces)space.hub=structuredClone(hubs[space.id]||hubs._default);
applyDemoScenarios(world,kit);initializeDemoWorlds(world,kit);initializeCreatorGifts(world);
assert.match(renderGiftStatus(world,'artem'),/data-id="gift-example-artem-growth-point"/);
assert.equal(world.settings.gifts.releases.find(item=>item.id==='growth-point').issued,1);

console.log('Gift attribution: one conservative demo owner, serial accounting, explicit public status, contact identity privacy, published approved source and inert listing marks passed.');
