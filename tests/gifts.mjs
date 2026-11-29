import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createGifts,selectGifts} from '../web/gifts.js';
import {applyDemoScenarios} from '../web/demo-scenarios.js';
import {initializeDemoWorlds} from '../web/demo-worlds.js';
import {purchaseCreatorGift} from '../web/gift-creators-model.js';
import {orderOwnedGifts} from '../web/gift-display.js';
import {createGiftViewer} from '../web/gift-viewer.js';
const read=name=>JSON.parse(fs.readFileSync(new URL('../web/'+name,import.meta.url),'utf8'));
const state=read('seed.json'),hubs=read('hubs.json');
for(const s of state.spaces)s.hub=structuredClone(hubs[s.id]||hubs._default);
applyDemoScenarios(state,read('scenario-content.json'));
const self={type:'profile',id:state.profile.id},travel={type:'space',id:'travel'},astra={type:'space',id:'astra-team'};
const route={section:'profile',profile:self.id,guest:false},navigations=[],toasts=[];
let persists=0,back=0,viewer='';
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const attrs=d=>Object.entries(d||{}).map(([k,v])=>`data-${k}="${esc(v)}"`).join(' ');
const gifts=createGifts({getState:()=>state,getRoute:()=>route,esc,icon:id=>`<svg data-icon="${id}"></svg>`,
 btn:(text,action,icon,cls,data)=>`<button data-action="${action}" ${attrs(data)}>${text}</button>`,ibtn:(icon,text,action,data,cls='')=>`<button class="${esc(cls)}" aria-label="${text}" data-action="${action}" ${attrs(data)}></button>`,
 go:(section,values)=>{Object.assign(route,{section},values);navigations.push(structuredClone(route));},render:()=>{},back:()=>{back++;},toast:text=>toasts.push(text),
 persist:async()=>{persists++;},showGiftDialog:html=>{viewer=html;}
});
gifts.initialize();const snapshot=JSON.stringify(state.settings.gifts);gifts.initialize();assert.equal(JSON.stringify(state.settings.gifts),snapshot);
assert.equal(state.settings.gifts.releases.length,1);
const all=state.settings.gifts.items,selfItems=all.filter(g=>g.ownerType==='profile'&&g.ownerId===self.id),hidden=selfItems.find(g=>!g.visible),visible=selfItems.find(g=>g.visible),anonymous=selfItems.find(g=>g.anonymous);
assert.equal(selfItems.length,4);
assert.equal(selectGifts(all,self).length,3);
assert.equal(selectGifts(all,self,{manage:true}).length,4);
assert.equal(selectGifts([...all,{id:'unclassified',ownerType:'profile',ownerId:self.id}],self).length,3);
assert.ok(selectGifts(all,self,{showcase:true}).every(g=>g.visible&&g.featured));
assert.doesNotMatch(gifts.shelf(self),new RegExp(hidden.id));assert.match(gifts.shelf(self),/gift-shelf-open/);
assert.equal(gifts.actions['gift-shelf-menu'],undefined);assert.doesNotMatch(gifts.shelf(self),/gift-shelf-menu|hub-block-hide/);
assert.match(gifts.shelf(travel),/gift-shelf-open/);assert.match(gifts.shelf(astra),/gift-shelf-item/);assert.doesNotMatch(gifts.shelf(astra),/Пока нет подарков/);
const el=(s,id='',extra={})=>({dataset:{context:s.type,target:s.id,id,...extra}});
gifts.open(self);assert.match(gifts.page(),new RegExp(hidden.id));assert.match(gifts.page(),/Скрыт/);assert.doesNotMatch(gifts.page(),/gift-filter|filter-strip/);
const navigationCount=navigations.length;gifts.actions['gift-detail'](el(self,visible.id));
assert.equal(navigations.length,navigationCount);assert.match(viewer,/gift-viewer-track/);assert.match(viewer,/gift-display-choices/);
assert.doesNotMatch(viewer,/gift-open-profile|gift-release|Открыть выпуск/);
assert.match(gifts.shelf(self),/data-action="gift-detail"/);assert.doesNotMatch(gifts.shelf(self),/aria-disabled="true"/);
gifts.open(self,'detail',anonymous.id);assert.match(gifts.page(),/Автор<\/span> Telegram/);assert.match(gifts.page(),/gift-display/);
Object.assign(route,{section:'profile',guest:true,profile:self.id});gifts.open(self);
assert.equal(route.giftGuest,true);assert.doesNotMatch(gifts.page(),new RegExp(hidden.id));assert.doesNotMatch(gifts.page(),/Скрытые/);
gifts.open(self,'detail',anonymous.id);assert.doesNotMatch(gifts.page(),new RegExp(anonymous.fromName));assert.doesNotMatch(gifts.page(),/gift-display|gift-viewer-eye/);
gifts.open(self,'detail',hidden.id);assert.match(gifts.page(),/Коллекция недоступна/);
state.settings.publicProfile=false;assert.equal(gifts.shelf(self),'');gifts.open(self);assert.match(gifts.page(),/Коллекция недоступна/);state.settings.publicProfile=true;
Object.assign(route,{section:'profile',guest:false,profile:self.id});gifts.open(self);
// The member cannot edit a space's gifts. An administrator can, even after visiting a guest profile.
const member={type:'space',id:'design'},memberGift=all.find(g=>g.ownerType==='space'&&g.ownerId==='design');
gifts.open(member);gifts.open(member,'detail',memberGift.id);assert.doesNotMatch(gifts.page(),/gift-display/);assert.equal(memberGift.visible,true);
Object.assign(route,{section:'space',guest:true});gifts.open(travel);const travelGift=all.find(g=>g.ownerType==='space'&&g.ownerId===travel.id);
gifts.open(travel,'detail',travelGift.id);assert.match(gifts.page(),/gift-display/);
// Compose is a preview: no payment, gift inventory write or Telegram send.
gifts.actions['gift-catalog'](el(travel));assert.match(gifts.page(),/Получатель: Горизонт/);
gifts.actions['gift-compose'](el(travel,'',{design:'toy-bear'}));
assert.doesNotMatch(gifts.page(),/<select/);assert.match(gifts.page(),/Горизонт/);
gifts.onInput({target:{name:'gift-message',value:'<img src=x onerror=alert(1)>Спасибо команде'}});
gifts.onChange({target:{name:'gift-anonymous',checked:true}});
// A fixed recipient cannot be replaced by a forged input event.
gifts.onInput({target:{name:'gift-recipient',value:JSON.stringify(['profile','artem'])}});
let error='';const event={target:{id:'gift-compose-form',querySelector:()=>({set textContent(v){error=v;}})},preventDefault:()=>{}};
const composeBefore=JSON.stringify(state.settings.gifts),saveCount=persists;
gifts.onSubmit(event);assert.equal(route.giftPage,'preview');assert.match(gifts.page(),/Stars не списываются/);assert.match(gifts.page(),/Горизонт/);assert.doesNotMatch(gifts.page(),/<img src=x/);assert.match(gifts.page(),/&lt;img/);
assert.equal(JSON.stringify(state.settings.gifts),composeBefore);assert.equal(persists,saveCount);
Object.assign(route,{section:'home',guest:true});gifts.open(self,'catalog');assert.equal(route.giftGuest,false);
gifts.actions['gift-compose'](el(self,'',{design:'toy-bear'}));assert.doesNotMatch(gifts.page(),/<select/);assert.match(gifts.page(),/data-action="gift-recipient-open"/);
gifts.onSubmit(event);assert.match(error,/Выберите/);
gifts.onInput({target:{name:'gift-recipient',value:JSON.stringify(['profile','artem'])}});gifts.onSubmit(event);assert.equal(route.giftPage,'preview');assert.match(gifts.page(),/Артём Соколов/);
gifts.actions['gift-back']();assert.equal(back,1);
// A hidden space gift stays recoverable in private management without entering the public collection.
const personal={type:'space',id:'personal'},release=state.settings.gifts.releases.find(r=>r.id==='growth-point');
assert.equal(release.status,'published');
const received= purchaseCreatorGift(state,release.id,personal,{id:'hidden-space-copy',fromName:state.profile.name,message:'Личное пожелание пространству'});
assert.equal(received.visible,false);
state.settings.gifts.releases.push({...release,id:'private-release-draft',name:'Приватный черновик',status:'draft'});
Object.assign(route,{section:'space',guest:false});gifts.open(personal);
assert.match(gifts.page(),/hidden-space-copy/);Object.assign(route,{giftGuest:true});
const publicCollection=gifts.page();
assert.match(publicCollection,/gift-collection-content/);assert.match(publicCollection,/gift-catalog/);assert.doesNotMatch(publicCollection,/gift-brand-group/);
assert.doesNotMatch(publicCollection,/hidden-space-copy|Личное пожелание пространству|Приватный черновик|Опубликован|Согласован|gift-author-apply|gift-author-edit|gift-filter|creator-tabs/);
Object.assign(route,{giftGuest:false});gifts.actions['gift-author-manage'](el(personal));
const management=gifts.page();
assert.match(management,/creator-managed-inventory/);assert.match(management,/data-action="gift-owned"[^>]*data-id="hidden-space-copy"/);
assert.match(management,/Приватный черновик/);
Object.assign(route,{giftGuest:true});assert.doesNotMatch(gifts.page(),/hidden-space-copy|Приватный черновик/);assert.match(gifts.page(),/Этот раздел недоступен/);

const currentWorld=()=>{
 const world=read('seed.json'),kit=read('scenario-content.json');
 for(const s of world.spaces)s.hub=structuredClone(hubs[s.id]||hubs._default);
 applyDemoScenarios(world,kit);initializeDemoWorlds(world,kit);
 world.settings.gifts={examplesInitialized:true,spaceExamplesRevision:1,items:[{id:'retained-profile-example',ownerType:'profile',ownerId:world.profile.id,designId:'toy-bear',visible:true,featured:true,example:true}]};
 return world;
};
const worldGifts=world=>{
 const worldRoute={section:'space',guest:false};
 return createGifts({
 getState:()=>world,getRoute:()=>worldRoute,esc,icon:id=>`<svg data-icon="${id}"></svg>`,
 btn:(text,action,icon,cls,data)=>`<button data-action="${action}" ${attrs(data)}>${text}</button>`,ibtn:(icon,text,action,data,cls='')=>`<button class="${esc(cls)}" aria-label="${text}" data-action="${action}" ${attrs(data)}></button>`,
 go:(section,values)=>Object.assign(worldRoute,{section},values),render:()=>{},back:()=>{},toast:()=>{},persist:async()=>{}
 });
};
const productCards=html=>Array.from(html.matchAll(/<button\b[^>]*class="gift-product-card"[^>]*>[\s\S]*?<\/button>/g),m=>m[0]);
const cardId=card=>/data-id="([^"]+)"/.exec(card)?.[1];
const fresh=currentWorld();delete fresh.settings.gifts;
const freshGifts=worldGifts(fresh);freshGifts.initialize();
const freshStore=fresh.settings.gifts,freshSpace=fresh.spaces.find(s=>s.id==='personal');
const owned=freshStore.items.filter(g=>g.ownerType==='space'&&g.ownerId==='personal');
const expectedOwn=['legends-throne','growth-point','balance','patriki-coffee','legends-neo','legends-prometheus','legends-venetian','legends-north','legends-shepherd'].map(id=>`gift-example-space-personal-${id}`);
const expectedOrder=[...expectedOwn,...owned.filter(g=>!g.releaseId).map(g=>g.id)];
assert.equal(owned.length,12);
assert.deepEqual(orderOwnedGifts(fresh,personal,owned).map(g=>g.id),expectedOrder);
assert.deepEqual(owned.slice(0,3).map(g=>g.designId),['eternal-rose','toy-bear','diamond-ring']);
assert.deepEqual(freshStore.releases.map(r=>r.issued),[2,2,1,4,2,2,2,2,2]);
assert.ok(freshStore.items.some(g=>g.id==='gift-example-lina-balance'&&g.serial===1));
assert.equal(freshStore.avatarGiftId,'gift-example-profile-lina-legends-throne');
assert.equal(freshStore.spaceDisplays.personal.avatarGiftId,'gift-example-space-personal-legends-throne');
assert.equal(freshStore.spaceDisplays.design.avatarGiftId,'gift-example-space-design-legends-throne');
const telegramGifts=freshStore.items.filter(g=>g.ownerType==='space'&&g.ownerId==='design');
assert.equal(orderOwnedGifts(fresh,{type:'space',id:'design'},telegramGifts)[0].releaseId,'legends-throne');
assert.equal(telegramGifts.find(g=>g.releaseId==='legends-throne').fromName,freshSpace.name);
assert.equal(fresh.contacts.find(person=>person.id==='artem').statusGiftId,'gift-example-artem-legends-throne');
assert.equal(freshStore.statusGiftId,'gift-example-profile-lina-2');
const collectionIds=freshStore.collections.find(item=>item.id==='legends').releaseIds;
for(const recipient of [{type:'profile',id:fresh.profile.id},{type:'space',id:'personal'}]){
 const received=freshStore.items.filter(item=>item.ownerType===recipient.type&&item.ownerId===recipient.id&&collectionIds.includes(item.releaseId));
 assert.deepEqual(received.map(item=>item.releaseId),collectionIds);
 assert.ok(received.every(item=>item.visible&&item.featured&&item.fromName===freshSpace.name));
}

assert.equal(fresh.contacts.find(p=>p.id==='sofia').avatarGiftId,'gift-example-profile-sofia-1');
for(const gift of owned.filter(g=>g.releaseId)){
 assert.equal(gift.visible,true);assert.equal(gift.featured,true);
 assert.ok(freshStore.items.filter(g=>g.releaseId===gift.releaseId).every((g,i,a)=>a.findIndex(x=>x.serial===g.serial)===i));
}
const shelfIds=Array.from(freshGifts.overview(freshSpace).matchAll(/class="gift-shelf-item"[^>]*data-id="([^"]+)"/g),m=>m[1]);
assert.deepEqual(shelfIds,expectedOrder);
freshGifts.open(personal);assert.deepEqual(productCards(freshGifts.page()).map(cardId),expectedOrder);
const viewerModel=createGiftViewer({getState:()=>fresh,getRoute:()=>({}),esc,icon:()=>'',canView:()=>true,canManage:()=>true}).model(personal,expectedOwn[0]);
assert.deepEqual(Array.from(viewerModel.html.matchAll(/data-gift-id="([^"]+)"/g),m=>m[1]),expectedOrder);
const profileItems=freshStore.items.filter(g=>g.ownerType==='profile'&&g.ownerId===fresh.profile.id);
const profileOrder=orderOwnedGifts(fresh,{type:'profile',id:fresh.profile.id},profileItems);
assert.equal(profileOrder[0].releaseId,'legends-throne');
assert.deepEqual(profileOrder.slice(1),profileItems.filter(g=>g.releaseId!=='legends-throne'));
assert.notEqual(profileItems[0].releaseId,'legends-throne');
const freshSnapshot=JSON.stringify(freshStore);freshGifts.initialize();assert.equal(JSON.stringify(freshStore),freshSnapshot);
freshStore.items=freshStore.items.filter(g=>g.id!==expectedOwn[0]);
freshGifts.initialize();assert.equal(freshStore.items.some(g=>g.id===expectedOwn[0]),false);
const restored=currentWorld(),restoredSpace=restored.spaces.find(s=>s.id==='personal'),restoredGifts=worldGifts(restored);
assert.equal(restoredSpace.name,'Лина Орлова · бизнес-коуч');
assert.equal(restoredSpace.hub.demoWorldRevision,3);
const retained=restored.settings.gifts.items[0],retainedBefore=JSON.stringify(retained);
restoredGifts.initialize();
const restoredStore=restored.settings.gifts,restoredReceived=restoredStore.items.filter(g=>g.ownerType==='space'&&g.ownerId==='personal');
assert.equal(restoredStore.spaceExamplesRevision,2);
assert.deepEqual(restoredReceived.map(g=>g.designId),['eternal-rose','toy-bear','diamond-ring']);
assert.ok(restoredReceived.every(g=>g.example===true&&g.visible===true&&g.featured===true));
assert.equal(restoredStore.items[0],retained);assert.equal(JSON.stringify(retained),retainedBefore);
const contactCopy=restoredStore.items.find(g=>g.releaseId==='growth-point'&&g.ownerType==='profile'&&g.ownerId==='artem');
assert.ok(contactCopy);assert.equal(contactCopy.serial,1);assert.equal(contactCopy.visible,true);
assert.equal(restoredStore.items.some(g=>g.releaseId==='growth-point'&&g.ownerId===restored.profile.id),false);
assert.deepEqual(restoredStore.releases.map(r=>r.id),['growth-point','balance','patriki-coffee','legends-throne','legends-neo','legends-prometheus','legends-venetian','legends-north','legends-shepherd']);
assert.ok(restoredStore.releases.every(r=>r.status==='published'));
assert.equal(restoredStore.releases.find(r=>r.id==='growth-point').issued,1);
assert.ok(restoredStore.releases.filter(r=>r.id!=='growth-point').every(r=>r.issued===0));
const previewView=restoredGifts.collectionPreview(restoredSpace);
assert.match(previewView,/space-brand-preview/);assert.match(previewView,/Коллекция бренда/);
assert.equal((previewView.match(/<img /g)||[]).length,3);
assert.match(restoredGifts.collectionPreview({...restoredSpace,hub:{...restoredSpace.hub,details:{hiddenBlocks:['gifts']}}}),/space-brand-preview/);
assert.equal(restoredGifts.overview({...restoredSpace,hub:{...restoredSpace.hub,details:{hiddenBlocks:['gifts']}}}),restoredGifts.overview(restoredSpace));
const overviewView=restoredGifts.overview(restoredSpace),overviewCards=Array.from(overviewView.matchAll(/<button\b[^>]*class="gift-shelf-item"[^>]*>[\s\S]*?<\/button>/g),m=>m[0]);
assert.match(overviewView,/class="gift-shelf glass-panel space-gift-showcase"/);
assert.match(overviewView,/<h2><button[^>]+data-action="gift-collection"[^>]*>Подарки<\/button><\/h2>/);
assert.equal((overviewView.match(/gift-showcase-track/g)||[]).length,1);
assert.equal((overviewView.match(/class="gift-product-group/g)||[]).length,0);
assert.doesNotMatch(overviewView,/Полученные|Популярные/);
assert.equal(overviewCards.length,3);
assert.deepEqual(overviewCards.map(cardId),restoredReceived.map(g=>g.id));
assert.ok(overviewCards.every(card=>/data-kind="received"/.test(card)&&/data-action="gift-detail"/.test(card)));
assert.doesNotMatch(overviewView,/data-kind="release"|gift-release/);
assert.ok(overviewCards.every(card=>/class="gift-art"/.test(card)&&/<img/.test(card)));
assert.doesNotMatch(overviewView,/<strong|gift-product-footer|gift-showcase-brand/);
assert.match(overviewView,/gift-shelf-open/);assert.doesNotMatch(overviewView,/gift-shelf-menu/);
assert.doesNotMatch(overviewView,/gift-showcase-tab|role="tablist"|gift-header|gift-exclusive-card|gift-author-apply|gift-author-edit|gift-author-manage/);
assert.equal(restoredGifts.headerDisplay,undefined);
assert.equal(restoredGifts.actions['gift-showcase-tab'],undefined);
assert.equal(restoredGifts.actions['gift-header-toggle'],undefined);
restoredGifts.open(personal);
const storeView=restoredGifts.page(),storeCards=productCards(storeView);
assert.match(storeView,/gift-collection-content/);
assert.deepEqual(storeCards.map(cardId),overviewCards.map(cardId));
assert.ok(storeCards.every(card=>/class="gift-product-art"/.test(card)&&/<strong>/.test(card)&&/class="gift-product-footer"/.test(card)));
assert.ok(storeCards.every(card=>!/Получить за/.test(card)));assert.match(storeView,/data-action="gift-catalog"/);
assert.match(storeView,/<span>Telegram<\/span><small>Подарки<\/small>/);
assert.equal((storeView.match(/class="gift-grid"/g)||[]).length,1);assert.doesNotMatch(storeView,/gift-filter|gift-brand-group/);
restoredGifts.actions['gift-brand']({dataset:{context:'space',target:'personal'}});
const brandView=restoredGifts.page();assert.match(brandView,/gift-store-content/);assert.deepEqual(productCards(brandView).map(cardId),['legends-throne','legends-neo','legends-prometheus','legends-venetian','legends-north','legends-shepherd','growth-point','balance','patriki-coffee']);assert.match(brandView,/<h3>Легенды<\/h3>/);assert.match(brandView,/<h3>Символы роста<\/h3>/);assert.doesNotMatch(brandView,/gift-received-group|gift-catalog|gift-example-space-personal/);
assert.doesNotMatch(storeView,/creator-release-row|gift-showcase-tab|role="tablist"/);
const purchaseBefore=JSON.stringify(restoredStore.items);
restoredGifts.actions['gift-release']({dataset:{id:'growth-point'}});
const releaseView=restoredGifts.page();
assert.match(releaseView,/Осталось 299 из 300 экземпляров/);
assert.match(releaseView,/id="creator-checkout-form"/);
assert.equal((releaseView.match(/class="creator-author-caption"/g)||[]).length,1);
assert.doesNotMatch(releaseView,/<select|creator-stats|creator-price|creator-author-line/);
assert.match(releaseView,/Получить за/);
restoredGifts.actions['gift-release-buy']({dataset:{id:'growth-point',mode:'gift'}});
const giftView=restoredGifts.page();
assert.match(giftView,/data-action="gift-creator-recipient"/);
assert.doesNotMatch(giftView,/<select/);
assert.equal(JSON.stringify(restoredStore.items),purchaseBefore);
const restoredSnapshot=JSON.stringify(restoredStore);restoredGifts.initialize();
assert.equal(JSON.stringify(restoredStore),restoredSnapshot);

const customized=currentWorld(),hiddenRose={id:'my-hidden-rose',ownerType:'space',ownerId:'personal',designId:'eternal-rose',visible:false,featured:false,message:'Скрыто мной'},customBear={id:'my-bear',ownerType:'space',ownerId:'personal',designId:'toy-bear',visible:true,featured:true,message:'Личное пожелание'},otherGift={id:'another-person',ownerType:'profile',ownerId:'sofia',designId:'diamond-ring',visible:false,featured:false,message:'Чужой подарок'};
customized.settings.gifts.items.push(hiddenRose,customBear,otherGift);
const existingBefore=[hiddenRose,customBear,otherGift].map(g=>JSON.stringify(g));
const customizedGifts=worldGifts(customized);customizedGifts.initialize();
const customReceived=customized.settings.gifts.items.filter(g=>g.ownerType==='space'&&g.ownerId==='personal');
assert.deepEqual(customReceived.map(g=>g.designId).sort(),['diamond-ring','eternal-rose','toy-bear']);
assert.deepEqual([hiddenRose,customBear,otherGift].map(g=>JSON.stringify(g)),existingBefore);
assert.ok([hiddenRose,customBear,otherGift].every(g=>customized.settings.gifts.items.includes(g)));
const customizedSpace=customized.spaces.find(s=>s.id==='personal');
assert.doesNotMatch(customizedGifts.overview(customizedSpace),/my-hidden-rose|another-person/);
assert.match(customizedGifts.overview(customizedSpace),/my-bear/);
customizedGifts.open(personal);
assert.match(customizedGifts.page(),/my-hidden-rose/);assert.doesNotMatch(customizedGifts.page(),/another-person/);
assert.match(customizedGifts.page(),/my-bear/);

const conflict=currentWorld(),conflictGift={id:'gift-example-space-personal-0',ownerType:'profile',ownerId:'sofia',designId:'heart-locket',visible:false,featured:false};
conflict.settings.gifts.items.push(conflictGift);
const conflictBefore=JSON.stringify(conflictGift);worldGifts(conflict).initialize();
assert.equal(conflict.settings.gifts.items.filter(g=>g.id===conflictGift.id).length,1);
assert.equal(JSON.stringify(conflictGift),conflictBefore);
assert.equal(conflict.settings.gifts.items.some(g=>g.ownerType==='space'&&g.ownerId==='personal'&&g.designId==='eternal-rose'),false);

for(const alter of [
 world=>world.profile.id='other',
 world=>world.spaces.find(s=>s.id==='personal').membership='member',
 world=>world.spaces.find(s=>s.id==='personal').roleId='creator',
 world=>world.spaces.find(s=>s.id==='personal').name='Мой новый бренд',
 world=>world.spaces.find(s=>s.id==='personal').hub.demoWorldRevision=2,
 world=>world.spaces.find(s=>s.id==='personal').demoHidden=true,
 world=>world.settings.gifts.items.forEach(g=>g.example=false),
 world=>world.settings.gifts.items=[]
]) {
 const untouched=currentWorld(),untouchedGifts=worldGifts(untouched);untouchedGifts.initialize();
 untouched.settings.gifts.items=untouched.settings.gifts.items.filter(g=>g.ownerType!=='space'||g.ownerId!=='personal');
 untouched.settings.gifts.spaceExamplesRevision=1;alter(untouched);
 const beforeMigration=JSON.stringify(untouched.settings.gifts.items);
 untouchedGifts.initialize();
 assert.equal(JSON.stringify(untouched.settings.gifts.items),beforeMigration);
}
restoredStore.items=restoredStore.items.filter(g=>g.ownerType!=='space'||g.ownerId!=='personal');
const removedReceived=JSON.stringify(restoredStore.items);restoredGifts.initialize();
assert.equal(JSON.stringify(restoredStore.items),removedReceived);
restoredStore.items=[];restoredGifts.initialize();assert.equal(restoredStore.items.length,0);

// Empty/removed gifts remain empty on reload; the single store is not duplicated.
state.settings.gifts.items=[];gifts.initialize();assert.equal(state.settings.gifts.items.length,0);
const source=fs.readFileSync(new URL('../web/app.js',import.meta.url),'utf8');
assert.match(source,/giftsUI.overview\(s\)/);
assert.doesNotMatch(source,/giftsUI.headerDisplay|gift-header-toggle|gift-showcase-tab/);
assert.doesNotMatch(source.match(/function hubAbout\(s\)[\s\S]*?(?=\nfunction )/)[0],/giftsUI\.(?:shelf|overview)/);
for(const image of ['heart-locket','eternal-rose','toy-bear','diamond-ring'])assert.ok(fs.statSync(new URL('../web/assets/gifts/'+image+'-v2.webp',import.meta.url)).size>1000);
console.log('Gifts: one inventory, scoped showcases, owner/visitor privacy, anonymous senders, space roles, visibility/pin rollback, recipient selection, escaped preview without purchase/send, and durable empty state passed.');
