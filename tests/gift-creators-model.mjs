import assert from 'node:assert/strict';
import {
 initializeCreatorGifts,creatorReleases,canManageCreator,creatorDesign,
 submitCreatorApplication,updateCreatorRelease,publishCreatorRelease,
 purchaseCreatorGift
} from '../web/gift-creators-model.js';
import {setGiftDisplay} from '../web/gift-display.js';

const fixture=()=>({
 profile:{id:'lina',name:'Лина Орлова'},contacts:[{id:'sofia',name:'София'},{id:'hidden',demoHidden:true}],
 spaces:[
  {id:'personal',roleId:'personal',name:'Лина Орлова · бизнес-коуч',membership:'owner',visibility:'public'},
  {id:'work',membership:'member',visibility:'private'},
  {id:'public',membership:'none',visibility:'public'},
  {id:'private',membership:'none',visibility:'private'},
  {id:'hidden',membership:'owner',visibility:'public',demoHidden:true}
 ],settings:{gifts:{items:[{id:'old-gift',ownerType:'profile',ownerId:'lina',designId:'toy-bear',visible:false}]}}
});
const state=fixture(),oldGift=state.settings.gifts.items[0];
initializeCreatorGifts(state);
const store=state.settings.gifts,release=store.releases[0],application=store.applications[0];
assert.equal(store.items.length,1);
assert.equal(store.items[0],oldGift);
assert.equal(release.status,'published');
assert.equal(application.status,'approved');
assert.equal(release.issued,0);
const initialized=JSON.stringify(store);
initializeCreatorGifts(state);
assert.equal(JSON.stringify(store),initialized);
assert.deepEqual(creatorReleases(state,'personal'),[release]);
assert.deepEqual(creatorReleases(state,'personal',{manage:true}),[release]);
assert.deepEqual(creatorDesign(state,'growth-point'),{id:'growth-point',name:release.name,caption:release.description,image:release.image});
assert.equal(canManageCreator(state,'personal'),true);
assert.equal(canManageCreator(state,'personal',{guest:true}),false);
assert.equal(canManageCreator(state,'work'),false);
assert.equal(canManageCreator(state,'hidden'),false);
assert.equal(creatorDesign(state,'unknown'),null);

for(const spaceId of ['work','private','hidden','missing']) {
 assert.throws(()=>submitCreatorApplication(state,spaceId,{name:'Выпуск',description:'Описание',rightsConfirmed:true},'request-'+spaceId));
}
assert.throws(()=>submitCreatorApplication(state,'personal',{name:'Выпуск',description:'Описание'},'no-rights'));
assert.throws(()=>submitCreatorApplication(state,'personal',{name:'',description:'Описание',rightsConfirmed:true},'no-name'));
assert.throws(()=>submitCreatorApplication(state,'personal',{name:'Выпуск',description:'Описание',rightsConfirmed:true,artwork:'https://external.example/art.png'},'external'));
assert.equal(store.applications.length,1);
const submitted=submitCreatorApplication(state,'personal',{name:'Новый выпуск',description:'Новая идея',portfolio:'Мои работы',rightsConfirmed:true,status:'approved',artwork:'assets/gifts/growth-point.webp'},'new-request');
assert.equal(submitted.status,'submitted');
assert.equal(store.releases.length,1);
assert.throws(()=>submitCreatorApplication(state,'personal',{name:'Повтор',description:'Описание',rightsConfirmed:true},'new-request'));
assert.equal(store.applications.length,2);

const uploadState=fixture();initializeCreatorGifts(uploadState);
const uploadValues={name:'Новый выпуск',description:'Авторский эскиз',rightsConfirmed:true};
const uploadId='0123456789abcdef0123456789abcdef0123',uuid='12345678-1234-1234-1234-123456789abc';
for(const path of [`/uploads/${uploadId}`,`uploads/${uploadId}`,`/uploads/${uuid}.jpg`,`uploads/${uuid}.webp`]) {
 const uploaded=submitCreatorApplication(uploadState,'personal',{...uploadValues,artwork:path},'upload-'+uploadState.settings.gifts.applications.length);
 assert.equal(uploaded.artwork,path);
 updateCreatorRelease(uploadState,'growth-point',{image:path});
 assert.equal(uploadState.settings.gifts.releases[0].image,path);
}
for(const path of [`https://external.example/uploads/${uploadId}`,`//external.example/uploads/${uploadId}`,`/uploads/../${uploadId}`,`uploads/sub/${uploadId}`,`/uploads/${uuid}.svg`,`/uploads/${uuid}.gif`,`/uploads/${uuid}.exe`,`/uploads/${uploadId}?x=1`,`/uploads/${uploadId}#art`,'uploads/not-an-upload.jpg']) {
 assert.throws(()=>submitCreatorApplication(uploadState,'personal',{...uploadValues,artwork:path},'invalid-upload'));
 assert.throws(()=>updateCreatorRelease(uploadState,'growth-point',{image:path}));
}

const me={type:'profile',id:'lina'},friend={type:'profile',id:'sofia'};
const purchase=(id,recipient=me)=>purchaseCreatorGift(state,'growth-point',recipient,{id,fromName:'Лина',message:'Спасибо',anonymous:true});
release.status='draft';
assert.equal(creatorReleases(state,'personal').length,0);
assert.deepEqual(creatorReleases(state,'personal',{manage:true}),[release]);
assert.throws(()=>purchase('draft-purchase'));
assert.equal(store.items.length,1);
const draftBefore=JSON.stringify(release);
assert.throws(()=>updateCreatorRelease(state,release.id,{name:'Почти изменено',supply:0}));
assert.equal(JSON.stringify(release),draftBefore);
assert.throws(()=>updateCreatorRelease(state,release.id,{image:'assets/../secrets/art.png'}));
updateCreatorRelease(state,release.id,{name:'Точка роста',supply:'3',priceStars:'250',status:'published'});
assert.equal(release.supply,3);
assert.equal(release.status,'draft');
application.status='submitted';
assert.throws(()=>publishCreatorRelease(state,release.id));
assert.throws(()=>updateCreatorRelease(state,release.id,{priceStars:1}));
application.status='approved';
state.spaces[0].membership='member';
assert.throws(()=>publishCreatorRelease(state,release.id));
assert.throws(()=>updateCreatorRelease(state,release.id,{priceStars:1}));
assert.equal(creatorReleases(state,'personal',{manage:true}).length,0);
assert.equal(creatorDesign(state,release.id),null);
state.spaces[0].membership='admin';
publishCreatorRelease(state,release.id);
assert.equal(publishCreatorRelease(state,release.id),release);
assert.equal(release.status,'published');
assert.equal(release.issued,0);
assert.equal(store.items.length,1);
assert.deepEqual(creatorReleases(state,'personal'),[release]);
assert.throws(()=>updateCreatorRelease(state,release.id,{priceStars:1}));
assert.throws(()=>updateCreatorRelease(state,release.id,{supply:4}));
assert.equal(release.priceStars,250);
assert.equal(release.supply,3);

for(const recipient of [{type:'profile',id:'unknown'},{type:'profile',id:'hidden'},{type:'space',id:'private'},{type:'space',id:'hidden'},{type:'subprofile',id:'lina'}])assert.throws(()=>purchase('invalid',recipient));
assert.equal(release.issued,0);
assert.throws(()=>purchaseCreatorGift(state,release.id,me,{id:'old-gift',fromName:'Лина'}));
assert.throws(()=>purchaseCreatorGift(state,release.id,me,{id:'no-sender'}));
assert.equal(release.issued,0);
const received=purchase('buy-self');
assert.equal(received.serial,1);
assert.equal(received.ownerType,'profile');
assert.equal(received.ownerId,'lina');
assert.equal(received.releaseId,release.id);
assert.equal(received.designId,release.id);
assert.equal(received.purchasedBy,state.profile.id);
assert.equal(received.visible,false);
assert.equal(received.featured,false);
assert.equal(received.anonymous,true);
assert.equal(release.issued,1);
assert.equal(purchase('buy-self'),received);
assert.equal(release.issued,1);
assert.equal(store.items.length,2);
assert.throws(()=>purchase('buy-self',friend));
assert.equal(release.issued,1);
const gifted=purchase('buy-friend',friend);
assert.equal(gifted.serial,2);
assert.equal(gifted.ownerId,'sofia');
const toSpace=purchase('buy-space',{type:'space',id:'work'});
assert.equal(toSpace.serial,3);
assert.equal(toSpace.ownerType,'space');
assert.throws(()=>purchase('sold-out'));
assert.equal(purchase('buy-self'),received);
assert.equal(release.issued,3);
assert.equal(store.items.length,4);

setGiftDisplay(state,oldGift.id,'avatar',true);
assert.equal(store.avatarGiftId,oldGift.id);
assert.equal(oldGift.visible,false);
assert.equal(store.statusGiftId,'');
const validGift=structuredClone(received);
for(const invalid of [{releaseId:'unknown'},{designId:'toy-bear'},{serial:0},{serial:4},{serial:1.5}]) {
 Object.assign(received,invalid);
 assert.throws(()=>setGiftDisplay(state,received.id,'name',true));
 assert.equal(store.statusGiftId,'');
 Object.assign(received,validGift);
}
release.status='draft';assert.throws(()=>setGiftDisplay(state,received.id,'name',true));release.status='published';
application.status='submitted';assert.throws(()=>setGiftDisplay(state,received.id,'name',true));application.status='approved';
setGiftDisplay(state,received.id,'name',true);
assert.equal(store.statusGiftId,received.id);assert.equal(store.avatarGiftId,oldGift.id);
assert.equal(received.visible,false);assert.equal(received.featured,false);
assert.throws(()=>setGiftDisplay(state,gifted.id,'name',true));
assert.throws(()=>setGiftDisplay(state,toSpace.id,'name',true));
setGiftDisplay(state,received.id,'avatar',true);
assert.equal(store.avatarGiftId,received.id);assert.equal(store.statusGiftId,received.id);
setGiftDisplay(state,received.id,'showcase',true);
assert.equal(received.visible,true);assert.equal(received.featured,true);
setGiftDisplay(state,received.id,'showcase',false);
assert.equal(received.visible,false);assert.equal(received.featured,false);
assert.equal(store.avatarGiftId,received.id);assert.equal(store.statusGiftId,received.id);
setGiftDisplay(state,received.id,'name',false);
assert.equal(store.statusGiftId,'');assert.equal(store.avatarGiftId,received.id);
setGiftDisplay(state,oldGift.id,'name',true);setGiftDisplay(state,oldGift.id,'name',false);
assert.equal(store.statusGiftId,'');assert.equal(store.avatarGiftId,received.id);
assert.throws(()=>setGiftDisplay(state,received.id,'background',true));
assert.throws(()=>setGiftDisplay(state,received.id,'name','true'));
assert.throws(()=>setGiftDisplay(state,gifted.id,'avatar',true));

const inaccessible=fixture();initializeCreatorGifts(inaccessible);
publishCreatorRelease(inaccessible,'growth-point');
const locked=inaccessible.settings.gifts.releases[0];
for(const flag of ['hidden','deleted','demoHidden']) {
 locked[flag]=true;
 assert.equal(creatorReleases(inaccessible,'personal',{manage:true}).length,0);
 assert.throws(()=>purchaseCreatorGift(inaccessible,locked.id,me,{id:'locked',fromName:'Лина'}));
 delete locked[flag];
}
inaccessible.spaces[0].membership='none';inaccessible.spaces[0].visibility='private';
assert.equal(creatorReleases(inaccessible,'personal').length,0);
assert.throws(()=>purchaseCreatorGift(inaccessible,locked.id,me,{id:'private',fromName:'Лина'}));
inaccessible.spaces[0].visibility='public';
assert.equal(creatorReleases(inaccessible,'personal').length,1);
inaccessible.spaces.splice(0,1);
assert.throws(()=>purchaseCreatorGift(inaccessible,locked.id,me,{id:'removed',fromName:'Лина'}));

for(const alter of [s=>s.profile.id='other',s=>s.spaces[0].membership='admin',s=>s.spaces[0].roleId='work',s=>s.spaces[0].demoHidden=true]) {
 const other=fixture();alter(other);initializeCreatorGifts(other);
 assert.equal(other.settings.gifts.releases.length,0);
 assert.equal(other.settings.gifts.applications.length,0);
}
const legacy=()=>{
 const prior=fixture();initializeCreatorGifts(prior);
 prior.settings.gifts.releases[0].status='draft';
 return prior;
};
const pristine=legacy(),pristineStore=pristine.settings.gifts,pristineApplication=pristineStore.applications[0],pristineRelease=pristineStore.releases[0];
initializeCreatorGifts(pristine);
assert.equal(pristineRelease.status,'published');
assert.equal(pristineStore.releases[0],pristineRelease);
assert.equal(pristineStore.applications[0],pristineApplication);
assert.equal(pristineStore.items.length,1);
assert.equal(pristineRelease.issued,0);
const migrated=JSON.stringify(pristineStore);initializeCreatorGifts(pristine);
assert.equal(JSON.stringify(pristineStore),migrated);
for(const alter of [
 s=>s.settings.gifts.releases[0].name='Мой ключ',
 s=>s.settings.gifts.releases[0].description='Моё описание',
 s=>s.settings.gifts.releases[0].image='assets/gifts/eternal-rose-v2.webp',
 s=>s.settings.gifts.releases[0].priceStars=200,
 s=>s.settings.gifts.releases[0].supply=500,
 s=>s.settings.gifts.releases[0].issued=1,
 s=>s.settings.gifts.releases[0].hidden=true,
 s=>s.settings.gifts.releases[0].deleted=true,
 s=>s.settings.gifts.releases[0].updatedAt='2026-11-25',
 s=>s.settings.gifts.applications[0].portfolio='Моё портфолио',
 s=>s.settings.gifts.applications[0].status='submitted',
 s=>s.settings.gifts.applications=[],
 s=>s.settings.gifts.items.push({id:'existing',releaseId:'growth-point'}),
 s=>s.settings.gifts.items.push({id:'existing',designId:'growth-point'}),
 s=>s.spaces[0].membership='member',
 s=>s.spaces[0].demoHidden=true,
 s=>s.profile.id='other'
]) {
 const edited=legacy();alter(edited);
 const beforeMigration=JSON.stringify(edited);
 initializeCreatorGifts(edited);
 assert.equal(JSON.stringify(edited),beforeMigration);
}
store.items=[];store.releases=[];store.applications=[];
initializeCreatorGifts(state);
assert.equal(store.items.length,0);
assert.equal(store.releases.length,0);
assert.equal(store.applications.length,0);

console.log('Creator gifts: published showcase, conservative demo migration, author permissions, separate ownership, recipient access, immutable sales terms, finite supply, idempotent purchase, profile status and durable initialization passed.');
