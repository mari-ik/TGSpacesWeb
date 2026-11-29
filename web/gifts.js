import {i18nLocale,i18nText,i18nTemplate} from './i18n.js?v=233';
import {createGiftCreators} from './gift-creators.js?v=233';
import {purchaseCreatorGift,creatorCollections} from './gift-creators-model.js?v=233';
import {STANDARD_GIFTS as CATALOG,orderOwnedGifts,setGiftDisplay} from './gift-display.js?v=233';
import {createGiftViewer} from './gift-viewer.js?v=233';
import {presentedContact} from './profile-model.js?v=233';

const EXAMPLE_SPACES={'astra-team':'Astra','north-team':'North Studio',personal:'Lina Studio',travel:i18nText('Горизонт'),design:'Telegram','creator-blog':i18nText('Кадр'),'creator-studio':i18nText('После работы')};
const scopeKey=s=>JSON.stringify([s.type,s.id]);
export function selectGifts(items,scope,{manage=false,showcase=false}={}){
 return items.filter(g=>!g.demoHidden&&!g.hidden&&!g.deleted&&g.ownerType===scope.type&&g.ownerId===scope.id&&(manage||g.visible===true)&&(!showcase||g.visible===true&&g.featured===true));
}
export function createGifts(h){
 const {esc,icon,btn,ibtn}=h;
 const state=()=>h.getState(),store=()=>state().settings.gifts;
 const space=id=>state().spaces.find(s=>s.id===id);
 const person=id=>id===state().profile.id?state().profile:state().contacts.find(p=>p.id===id);
 const route=()=>h.getRoute(),routeScope=()=>({type:route().giftContext,id:route().giftTarget});
 const ui={drafts:new Map()};
 const design=id=>CATALOG.find(g=>g.id===id)||creators.design(id);
 const validScope=s=>s?.type==='space'?!!space(s.id):s?.type==='profile'&&!!person(s.id);
 const visitor=s=>s.type==='profile'&&(s.id!==state().profile.id||route().section==='profile'&&route().guest||route().section==='gifts'&&route().giftGuest);
 const canManage=s=>validScope(s)&&!(route().section==='gifts'&&route().giftGuest)&&(s.type==='profile'?s.id===state().profile.id&&!visitor(s):['owner','admin'].includes(space(s.id).membership));
 function canView(s){
  if(!validScope(s))return false;if(canManage(s))return true;
  if(s.type==='space')return space(s.id).visibility==='public'||['owner','admin','member'].includes(space(s.id).membership);
  const prefs=s.id===state().profile.id?state().settings:person(s.id).privacy||{};
  return prefs.publicProfile!==false&&prefs.showGifts!==false;
 }
 const name=s=>s.type==='space'?space(s.id)?.name||i18nText('Пространство'):presentedContact(person(s.id))?.name||i18nText('Профиль');
 const attrs=s=>`data-context="${esc(s.type)}" data-target="${esc(s.id)}"`;
 const fromElement=el=>({type:el.dataset.context,id:el.dataset.target});
 const data=s=>({context:s.type,target:s.id});
 const routeData=(s,page='collection',id='')=>({giftContext:s.type,giftTarget:s.id,giftPage:page,giftId:id,giftGuest:!!visitor(s)});
 const items=(s,options={})=>canView(s)?orderOwnedGifts(state(),s,selectGifts(store().items,s,{manage:canManage(s),...options})):[];
 const art=(g,extra='')=>`<span class="gift-art ${extra}"><img src="${esc(g.image)}" alt="${esc(g.name)}" width="200" height="200" loading="lazy"></span>`;
 const viewer=createGiftViewer({...h,canManage,canView});
 const creators=createGiftCreators({...h,canManage,canView,inventory:managedInventory,openOwnedGift:(g,options)=>{h.go('gifts',{giftContext:route().giftContext,giftTarget:route().giftTarget,giftPage:route().giftPage,giftId:route().giftId,giftGuest:false});viewer.open({type:g.ownerType,id:g.ownerId},g.id,options);}});
 function initialize(){
  state().settings.gifts||={items:[]};const st=store();
  if(!Array.isArray(st.items))st.items=[];
  for(const g of st.items)if(g.visible===undefined)g.visible=false;

  const add=(s,kinds)=>kinds.forEach((kind,i)=>st.items.push({id:`gift-example-${s.type}-${s.id}-${i}`,ownerType:s.type,ownerId:s.id,designId:kind,visible:i!==3,featured:i<3,fromName:[i18nText('София'),i18nText('Артём'),i18nText('Анна'),i18nText('Иван')][i%4],anonymous:i===2,message:s.type==='space'?i18nText('Спасибо за идеи, поддержку и всё, что вы делаете вместе.'):[i18nText('За прекрасные моменты ✨'),i18nText('Пусть поводов улыбаться будет больше!'),i18nText('Просто так. С теплом.'),i18nText('Для особенного дня')][i%4],receivedAt:'2026-11-12',example:true}));
  const freshExamples=!st.examplesInitialized&&!st.items.length;
  if(freshExamples){
   add({type:'profile',id:state().profile.id},['eternal-rose','toy-bear','diamond-ring','heart-locket']);
   for(const id of ['artem','sofia'])if(person(id))add({type:'profile',id},['toy-bear','heart-locket']);
  }
  st.examplesInitialized=true;
  if(!st.spaceExamplesRevision){
   for(const [id,expectedName]of Object.entries(EXAMPLE_SPACES)){const s=space(id);if(s?.name===expectedName&&s.hub?.demoScenarioRevision===2&&!st.items.some(g=>g.ownerType==='space'&&g.ownerId===id))add({type:'space',id},['eternal-rose','toy-bear','diamond-ring']);}
   st.spaceExamplesRevision=1;
  }
  if((st.spaceExamplesRevision||0)<2){
   const owner=space('personal');
   if(state().profile.id==='lina'&&owner?.name===i18nText('Лина Орлова · бизнес-коуч')&&owner.roleId==='personal'&&owner.membership==='owner'&&!owner.demoHidden&&!owner.hidden&&!owner.deleted&&owner.hub?.demoWorldRevision===3&&st.items.some(g=>g.example===true)){
    for(const [i,kind]of ['eternal-rose','toy-bear','diamond-ring'].entries()){
     const id=`gift-example-space-personal-${i}`;
     if(st.items.some(g=>g.id===id||g.ownerType==='space'&&g.ownerId==='personal'&&g.designId===kind))continue;
     st.items.push({id,ownerType:'space',ownerId:'personal',designId:kind,visible:true,featured:true,fromName:[i18nText('София'),i18nText('Артём'),i18nText('Анна')][i],anonymous:i===2,message:i18nText('Спасибо за идеи, поддержку и всё, что вы делаете вместе.'),receivedAt:'2026-11-12',example:true});
    }
   }
   st.spaceExamplesRevision=2;
  }
  creators.initialize();
  if(freshExamples&&state().profile.id==='lina'&&space('personal')?.hub?.demoWorldRevision===3){
   const ring=st.items.find(g=>g.ownerType==='profile'&&g.ownerId===state().profile.id&&g.designId==='diamond-ring');
   if(ring)setGiftDisplay(state(),ring.id,'name',true);
   const sofia=person('sofia'),heart=st.items.find(g=>g.ownerType==='profile'&&g.ownerId==='sofia'&&g.designId==='heart-locket');
   if(sofia?.name===i18nText('София Морозова')&&!sofia.demoHidden&&!sofia.hidden&&!sofia.deleted&&!sofia.presentation&&!sofia.profileRef&&sofia.avatarGiftId===undefined&&heart)sofia.avatarGiftId=heart.id;
  }
  const example=st.releases.find(r=>r.id==='balance'&&r.status==='published'&&r.spaceId==='personal'&&r.issued===0);
  if(freshExamples&&example&&state().profile.id==='lina'&&space('personal')?.hub?.demoWorldRevision===3){
   const gift=purchaseCreatorGift(state(),example.id,{type:'profile',id:state().profile.id},{id:'gift-example-lina-balance',fromName:state().profile.name});
   gift.example=true;gift.receivedAt='2026-11-12T12:30:00Z';
   setGiftDisplay(state(),gift.id,'avatar',true);setGiftDisplay(state(),gift.id,'showcase',true);
  }
  const owner=space('personal');
  if(freshExamples&&state().profile.id==='lina'&&owner?.name===i18nText('Лина Орлова · бизнес-коуч')&&owner.roleId==='personal'&&owner.membership==='owner'&&!owner.demoHidden&&!owner.hidden&&!owner.deleted&&owner.hub?.demoWorldRevision===3){
   for(const id of ['growth-point','balance','patriki-coffee']){
    const release=st.releases.find(r=>r.id===id&&r.spaceId===owner.id&&r.status==='published');
    if(!release)continue;
    const gift=purchaseCreatorGift(state(),id,{type:'space',id:owner.id},{id:`gift-example-space-personal-${id}`,fromName:owner.name});
    gift.example=true;gift.receivedAt='2026-11-12T12:30:00Z';
    setGiftDisplay(state(),gift.id,'showcase',true);
   }
   const collection=st.collections?.find(item=>item.id==='legends'&&item.spaceId===owner.id);
   for(const recipient of [{type:'profile',id:state().profile.id},{type:'space',id:owner.id}]){
    for(const id of collection?.releaseIds||[]){
     const release=st.releases.find(item=>item.id===id&&item.spaceId===owner.id&&item.status==='published');
     if(!release)continue;
     const gift=purchaseCreatorGift(state(),id,recipient,{id:`gift-example-${recipient.type}-${recipient.id}-${id}`,fromName:owner.name});
     gift.example=true;gift.receivedAt='2026-11-28T12:30:00Z';
     setGiftDisplay(state(),gift.id,'showcase',true);
     if(id==='legends-throne')setGiftDisplay(state(),gift.id,'avatar',true);
    }
   }
   const telegram=space('design');
   if(telegram?.name==='Telegram'&&!telegram.demoHidden&&!telegram.hidden&&!telegram.deleted&&telegram.hub?.demoWorldRevision>0){
    const gift=purchaseCreatorGift(state(),'legends-throne',{type:'space',id:telegram.id},{id:'gift-example-space-design-legends-throne',fromName:owner.name});
    gift.example=true;gift.receivedAt='2026-11-28T12:30:00Z';gift.visible=true;gift.featured=true;
    (st.spaceDisplays||={})[telegram.id]={...st.spaceDisplays[telegram.id],avatarGiftId:gift.id};
   }
   const contact=person('artem');
   if(st.contactStatusExampleInitialized&&contact?.statusGiftId==='gift-example-artem-growth-point'){
    const gift=purchaseCreatorGift(state(),'legends-throne',{type:'profile',id:contact.id},{id:'gift-example-artem-legends-throne',fromName:owner.name});
    gift.example=true;gift.receivedAt='2026-11-28T12:30:00Z';gift.visible=true;gift.featured=true;
    contact.statusGiftId=gift.id;
   }
  }
 }
 function open(s,page='collection',id=''){
  if(!validScope(s))return h.toast(i18nText('Получатель недоступен'));
  h.go('gifts',routeData(s,page,id));
 }
 function thumbnail(g,s){
  const a=design(g.designId);if(!a)return '';
  return `<button type="button" class="gift-shelf-item" data-kind="received" data-action="${g.releaseId?'gift-owned':'gift-detail'}" data-id="${esc(g.id)}" ${attrs(s)} aria-label="${esc(a.name)}" title="${esc(a.name)}"><span class="gift-art"><img src="${esc(a.image)}" alt="" width="72" height="72" loading="eager"></span></button>`;
 }
 function shelf(s,isSpace=false){
  if(!canView(s))return '';
  const entries=items(s,{showcase:true}).map(g=>thumbnail(g,s));
  return i18nTemplate`<section class="gift-shelf glass-panel${isSpace?' space-gift-showcase':''}${entries.length?'':' is-empty'}" aria-label="Подарки: ${esc(name(s))}"><div class="gift-shelf-heading"><h2><button type="button" class="gift-shelf-title" data-action="gift-collection" ${attrs(s)}>Подарки</button></h2>${ibtn('arrow',i18nText('Посмотреть все подарки'),'gift-collection',data(s),'gift-shelf-open')}</div>${entries.length?`<div class="gift-shelf-track${isSpace?' gift-showcase-track':''}">${entries.join('')}</div>`:i18nText('<small class="gift-shelf-empty-caption">Пока нет подарков на витрине</small>')}</section>`;
 }
 const giftTint=id=>({'growth-point':'#d8b76c',balance:'#b3a1df','patriki-coffee':'#d6a370','eternal-rose':'#a0c5a6','toy-bear':'#8cbfbc','diamond-ring':'#c3a5b0','heart-locket':'#bf96ba'}[id]||'#91b5c2');
 function giftCard(g,s,{release=false,manage=false,catalog=false}={}){
  const a=release?g:design(g.designId);if(!a)return '';
  const action=release?'gift-release':g.releaseId?'gift-owned':'gift-detail';
  const meta=manage&&!g.visible?i18nText('Скрыт'):g.releaseId?`№ ${g.serial}`:g.anonymous?i18nText('Без подписи'):g.fromName?i18nTemplate`От ${esc(g.fromName)}`:i18nText('Получен');
  const price=`${icon('star')}${Number(g.priceStars).toLocaleString(i18nLocale)}`;
  return `<button type="button" class="gift-product-card" data-kind="${catalog?'catalog':release?'release':'received'}" data-action="${catalog?'gift-compose':action}" ${attrs(s)} data-id="${esc(g.id)}" ${catalog?`data-design="${esc(g.id)}"`:''} style="--gift-tint:${giftTint(a.id)}" aria-label="${esc(a.name)}${release?i18nText(' — получить'):i18nText(' — открыть подарок')}"><span class="gift-product-art"><img src="${esc(a.image)}" alt="" width="160" height="160" loading="lazy"></span><strong>${esc(a.name)}</strong><span class="gift-product-footer">${release?i18nTemplate`<span class="gift-product-get">Получить за ${price}</span>`:`<small>${catalog?i18nText('Подарить'):meta}</small>`}</span></button>`;
 }
 const brandCollections=s=>{
  const catalog=CATALOG.filter(g=>g.authorId===s.id);
  return [...(catalog.length?[{id:'telegram',name:'',releases:catalog}]:[]),...creatorCollections(state(),s.id)];
 };
 const brandProducts=s=>brandCollections(s).flatMap(collection=>collection.releases);
 function brandGroup(s){
  const collections=brandCollections(s);if(!collections.length)return '';
  const groups=collections.map(collection=>`<section class="gift-brand-collection" data-collection="${esc(collection.id)}">${collection.name?`<h3>${esc(collection.name)}</h3>`:''}<div class="gift-product-items">${collection.releases.map(g=>g.authorId?giftCard({...g,designId:g.id},{type:'profile',id:state().profile.id},{catalog:true}):giftCard(g,s,{release:true})).join('')}</div></section>`).join('');
  return i18nTemplate`<section class="gift-product-group gift-brand-group" aria-label="Коллекция бренда"><div class="gift-owner-caption"><h2>Коллекция бренда</h2><p>${esc(name(s))}</p></div>${groups}</section>`;
 }
 function collectionPreview(space){
  const s={type:'space',id:space.id};if(!canView(s))return '';
  const releases=brandProducts(s);if(!releases.length)return '';
  return i18nTemplate`<button type="button" class="space-brand-preview" data-action="gift-brand" ${attrs(s)} aria-label="Коллекция подарков бренда"><span class="space-brand-preview-art" aria-hidden="true">${releases.slice(0,3).map(g=>`<img src="${esc(g.image)}" width="40" height="40" alt="">`).join('')}</span><span>Коллекция бренда</span>${icon('arrow')}</button>`;
 }
 function overview(space){return shelf({type:'space',id:space.id},true);}
 function entry(s){
  if(!canView(s))return '';
  return i18nTemplate`<button type="button" class="list-row gift-about-entry" data-action="gift-collection" ${attrs(s)}>${icon('gift')}<span class="grow"><strong>Подарки</strong><small>Коллекция подарков</small></span>${icon('arrow')}</button>`;
 }
 function header(s,title,control=''){
  const back=ibtn('back',i18nText('Назад'),'gift-back',{},'glass');
  if(h.giftHeader)return h.giftHeader(control);
  if(h.sectionHeader)return h.sectionHeader(i18nText('Подарки'),control).replace('<div class="appbar">',`<div class="appbar">${back}`);
  return i18nTemplate`<header class="section-header gift-standard-header"><div class="appbar">${back}<span class="brand-mark" aria-hidden="true"><img src="assets/telegram-mark.svg" alt=""></span><h1 class="appbar-title grow"><span>Telegram</span><small>Подарки</small></h1>${control}</div></header>`;
 }
 function giftTile(g,s){return giftCard(g,s,{manage:canManage(s)});}
 function managedInventory(s){
  if(!canManage(s))return '';
  const gifts=items(s);if(!gifts.length)return '';
  return i18nTemplate`<section class="creator-managed-inventory"><h2>Полученные подарки</h2><div class="gift-grid">${gifts.map(g=>giftTile(g,s)).join('')}</div></section>`;
 }
 function brandCollection(s){
  if(s.type!=='space')return unavailable();
  const brand=brandGroup(s);
  return `<main class="page gifts-page creator-page">${header(s,i18nText('Подарки'))}<section class="content creator-content gift-store-content">${brand||i18nText('<p class="creator-muted">В этой коллекции пока нет подарков.</p>')}</section></main>`;
 }
 function collection(s){
  const gifts=items(s);
  return `<main class="page gifts-page">${header(s,i18nText('Подарки'),btn(i18nText('Подарить'),'gift-catalog','gift','button-primary',data(s)))}<section class="content gift-page-content gift-collection-content"><p class="gift-collection-caption">${esc(name(s))}</p>${gifts.length?`<div class="gift-grid">${gifts.map(g=>giftTile(g,s)).join('')}</div>`:'<div class="gift-empty"><span>'+icon('gift')+i18nText('</span><h2>Подарков пока нет</h2></div>')}</section></main>`;
 }
 function detail(s,receipt=false){
  const result=viewer.model(s,route().giftId,{receipt});
  return result?`<main class="page gifts-page">${header(s,i18nText('Подарок'))}<section class="content gift-viewer-page">${result.html}</section></main>`:unavailable();
 }
 const recipients=()=>[{type:'profile',id:state().profile.id},...state().contacts.map(p=>({type:'profile',id:p.id})),...state().spaces.filter(s=>!s.demoHidden).map(s=>({type:'space',id:s.id}))];
 const recipientAvatar=s=>s.type==='space'?space(s.id)?.logo:person(s.id)?.avatar;
 function recipientButton(s,d){
  const selected=parseRecipient(d.recipient),image=selected&&recipientAvatar(selected);
  return i18nTemplate`<input type="hidden" name="gift-recipient" value="${esc(d.recipient)}"><button type="button" class="gift-recipient-picker" data-action="gift-recipient-open" ${attrs(s)}><span class="gift-recipient-avatar">${image?`<img src="${esc(image)}" alt="">`:icon('user')}</span><span><small>Получатель</small><strong>${esc(selected?name(selected):i18nText('Выберите получателя'))}</strong></span>${icon('arrow')}</button>`;
 }
 function catalog(s){
  const pickRecipient=s.type==='profile'&&canManage(s);
  return i18nTemplate`<main class="page gifts-page">${header(s,i18nText('Выбрать подарок'))}<section class="content gift-page-content"><div class="gift-owner-caption"><small>Telegram Gifts</small><h2>Выберите подарок</h2>${pickRecipient?'':i18nTemplate`<p>Получатель: ${esc(name(s))}</p>`}</div><div class="gift-grid gift-catalog-grid">${CATALOG.map(a=>giftCard({...a,designId:a.id},s,{catalog:true})).join('')}</div></section></main>`;
 }
 const draftKey=(s,id)=>scopeKey(s)+':'+id;
 function draft(s,id){
  const k=draftKey(s,id);
  if(!ui.drafts.has(k))ui.drafts.set(k,{recipient:s.type==='profile'&&canManage(s)?'':scopeKey(s),message:'',anonymous:false});
  return ui.drafts.get(k);
 }
 const parseRecipient=value=>recipients().find(s=>scopeKey(s)===value);
 function compose(s){
  const a=design(route().giftId);if(!a)return unavailable();
  const d=draft(s,a.id),fixed=!(s.type==='profile'&&canManage(s));
  return i18nTemplate`<main class="page gifts-page">${header(s,i18nText('Подарить'))}<section class="content gift-compose-content"><div class="gift-compose-hero">${art(a)}<h2>${esc(a.name)}</h2></div><form id="gift-compose-form" class="stack-lg">${fixed?i18nTemplate`<div class="gift-recipient"><span class="gift-recipient-avatar">${recipientAvatar(s)?`<img src="${esc(recipientAvatar(s))}" alt="">`:icon(s.type==='space'?'layers':'user')}</span><div><small>Получатель</small><strong>${esc(name(s))}</strong></div></div>`:recipientButton(s,d)}<label class="field">Пожелание<textarea class="input" name="gift-message" rows="2" maxlength="500" placeholder="Пара слов от вас">${esc(d.message)}</textarea></label><label class="gift-anonymous"><input type="checkbox" name="gift-anonymous" ${d.anonymous?'checked':''}><span><strong>Скрыть моё имя от посетителей</strong><small>Получатель увидит отправителя.</small></span></label><p class="form-error" role="alert"></p><button type="submit" class="button button-primary button-block">Посмотреть подарок ${icon('arrow')}</button></form></section></main>`;
 }
 function preview(s){
  const a=design(route().giftId);if(!a)return unavailable();
  const d=draft(s,a.id),recipient=parseRecipient(d.recipient);if(!recipient)return compose(s);
  return i18nTemplate`<main class="page gifts-page">${header(s,i18nText('Предпросмотр'))}<section class="content gift-preview-content"><div class="gift-preview-label">Так будет выглядеть ваш подарок</div><div class="card gift-preview-card">${art(a)}<h2>${esc(a.name)}</h2><p>${esc(d.message||i18nText('С тёплыми пожеланиями ✨'))}</p><small>От ${esc(state().profile.name)}</small>${d.anonymous?i18nText('<small>Имя будет скрыто от посетителей</small>'):''}</div><div class="gift-recipient">${icon(recipient.type==='space'?'layers':'user')}<div><small>Получатель</small><strong>${esc(name(recipient))}</strong></div></div><div class="gift-checkout-note">${icon('lock')}<p>Оплата подарков пока недоступна. Stars не списываются, подарок не отправляется.</p></div>${btn(i18nText('Изменить пожелание'),'gift-compose','edit','button-soft button-block',{...data(s),design:a.id})}</section></main>`;
 }
 function unavailable(){return i18nTemplate`<main class="page gifts-page">${header({},i18nText('Подарки'))}<div class="gift-empty"><h2>Коллекция недоступна</h2><p>Владелец ограничил её просмотр.</p></div></main>`;}
 function page(){
  if(!['authors','owned-gift','gift-receipt'].includes(route().giftPage)&&creators.pages.includes(route().giftPage))return creators.page();
  const s=routeScope();if(!validScope(s))return unavailable();
  const p=route().giftPage;
  if(['catalog','compose','preview'].includes(p))return (p==='catalog'?catalog:p==='compose'?compose:preview)(s);
  if(p==='gift-receipt')return detail(s,true);
  if(!canView(s))return unavailable();
  if(['brand','authors'].includes(p))return brandCollection(s);
  return ['detail','owned-gift'].includes(p)?detail(s):collection(s);
 }
 function showOwned(el){
  const g=store().items.find(g=>g.id===el.dataset.id);if(!g)return h.toast(i18nText('Подарок недоступен'));
  viewer.open({type:g.ownerType,id:g.ownerId},g.id);
 }
 const actions={
  ...creators.actions,
  'gift-collection':el=>open(fromElement(el)),
  'gift-brand':el=>open(fromElement(el),'brand'),
  ...viewer.actions,
  'gift-detail':showOwned,
  'gift-owned':showOwned,
  'gift-catalog':el=>open(fromElement(el),'catalog'),
  'gift-compose':el=>open(fromElement(el),'compose',el.dataset.design),
  'gift-recipient-open':el=>{
   const s=routeScope();if(!(s.type==='profile'&&canManage(s)))return;
   const d=draft(s,route().giftId);
   h.showSheet(i18nText('Кому подарить'),`<div class="gift-recipient-list">${recipients().map(r=>`<button type="button" class="gift-recipient-option" data-action="gift-recipient-select" data-value="${esc(scopeKey(r))}" aria-pressed="${scopeKey(r)===d.recipient}"><span class="gift-recipient-avatar">${recipientAvatar(r)?`<img src="${esc(recipientAvatar(r))}" alt="">`:icon(r.type==='space'?'layers':'user')}</span><span><strong>${esc(name(r))}</strong><small>${r.type==='space'?i18nText('Пространство'):r.id===state().profile.id?i18nText('Моя коллекция'):i18nText('Личный профиль')}</small></span>${icon(scopeKey(r)===d.recipient?'check':'arrow')}</button>`).join('')}</div>`);
  },
  'gift-recipient-select':el=>{const s=routeScope(),selected=parseRecipient(el.dataset.value);if(!(s.type==='profile'&&canManage(s))||!selected)return;draft(s,route().giftId).recipient=scopeKey(selected);h.closeSheet?.();h.render();},
  'gift-back':()=>h.back()
 };
 function onInput(event){
  if(creators.onInput(event))return true;
  const el=event.target;if(!el.name?.startsWith('gift-')||route().section!=='gifts')return false;
  const d=draft(routeScope(),route().giftId);
  if(el.name==='gift-message')d.message=el.value.slice(0,500);
  if(el.name==='gift-anonymous')d.anonymous=el.checked;
  if(el.name==='gift-recipient'&&routeScope().type==='profile'&&canManage(routeScope()))d.recipient=el.value;
  return true;
 }
 function onSubmit(event){
  if(creators.onSubmit(event))return true;
  if(event.target.id!=='gift-compose-form')return false;event.preventDefault();
  const s=routeScope(),d=draft(s,route().giftId);
  if(!(s.type==='profile'&&canManage(s)))d.recipient=scopeKey(s);
  const recipient=parseRecipient(d.recipient);
  if(!recipient){event.target.querySelector('.form-error').textContent=i18nText('Выберите, кому предназначен подарок.');return true;}
  h.go('gifts',routeData(s,'preview',route().giftId));return true;
 }
 return {initialize,shelf,entry,page,afterRender:root=>root.querySelectorAll('.gift-viewer').forEach(viewer.mount),actions,onInput,onChange:event=>creators.onChange(event)||onInput(event),onSubmit,open,overview,collectionPreview,status:creators.status,pages:['collection','brand','detail','catalog','compose','preview',...creators.pages]};
}
