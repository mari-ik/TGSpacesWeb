import {i18nTemplate,i18nText} from './i18n.js?v=233';
import {ownedGiftDesign,orderOwnedGifts,giftPlacements,setGiftDisplay} from './gift-display.js?v=233';
import {presentedContact} from './profile-model.js?v=233';

export function createGiftViewer(h){
 const {esc,icon}=h,state=()=>h.getState(),store=()=>state().settings.gifts;
 let saving=false;
 function displayed(scope,gift){
  const profile=scope.type==='space'||scope.id===state().profile.id?giftPlacements(state(),scope):presentedContact(state().contacts.find(p=>p.id===scope.id));
  return profile?.statusGiftId===gift.id||profile?.avatarGiftId===gift.id;
 }
 function entries(scope){
  if(!h.canView(scope))return [];
  return orderOwnedGifts(state(),scope,store().items.filter(g=>g.ownerType===scope.type&&g.ownerId===scope.id&&(h.canManage(scope)||g.visible===true||displayed(scope,g))&&ownedGiftDesign(state(),g)));
 }
 function selection(g,placement){return placement==='showcase'?g.visible===true&&g.featured===true:giftPlacements(state(),{type:g.ownerType,id:g.ownerId})[placement==='avatar'?'avatarGiftId':'statusGiftId']===g.id;}
 function setting(g,placement,label,preview){
  return `<button type="button" class="gift-display-choice" data-action="gift-display" data-id="${esc(g.id)}" data-placement="${placement}" role="checkbox" aria-checked="${selection(g,placement)}"><span class="gift-display-preview" aria-hidden="true">${preview}</span><span>${label}</span><i class="gift-display-check" aria-hidden="true">${icon('check')}</i></button>`;
 }
 function slide(g,scope,index,manage){
  const a=ownedGiftDesign(state(),g),owner=scope.type==='space'?state().spaces.find(s=>s.id===scope.id):state().profile;
  const image=`<img src="${esc(a.image)}" alt="" width="240" height="240" decoding="async">`;
  return i18nTemplate`<article class="gift-viewer-slide" data-gift-id="${esc(g.id)}" role="group" aria-label="${esc(a.name)}" aria-roledescription="слайд"><div class="gift-viewer-art">${image}</div><h2>${esc(a.name)}</h2><button type="button" class="gift-viewer-author" data-action="gift-viewer-author" data-id="${esc(g.id)}"><span>Автор</span> ${esc(a.authorName)}${icon('arrow')}</button>${manage?i18nTemplate`<div class="gift-display-choices" role="group" aria-label="Где показывать подарок">${setting(g,'showcase',i18nText('На витрине'),icon('gift'))}${setting(g,'avatar',i18nText('На аватарке'),`<span class="gift-display-avatar">${owner.avatar||owner.logo?`<img src="${esc(owner.avatar||owner.logo)}" alt="">`:icon('user')}${image}</span>`)}${setting(g,'name',i18nText('Рядом с именем'),`<span class="gift-display-name">${esc(owner.name.split(' ')[0])}${image}</span>`)}</div>`:''}</article>`;
 }
 function model(scope,id,{receipt=false}={}){
  let gifts=entries(scope);
  const purchased=receipt&&h.getRoute().giftGuest!==true?store().items.find(g=>g.id===id&&g.purchasedBy===state().profile.id&&g.ownerType===scope.type&&g.ownerId===scope.id&&ownedGiftDesign(state(),g)):null;
  if(purchased&&!h.canManage(scope))gifts=[purchased];
  const index=gifts.findIndex(g=>g.id===id);if(index<0)return null;
  const manage=h.canManage(scope);
  return {index,html:i18nTemplate`<div class="gift-viewer" data-context="${esc(scope.type)}" data-target="${esc(scope.id)}" data-current="${index}" data-receipt="${!!purchased}">${purchased?`<p class="gift-viewer-confirmation" role="status">${icon('check')}${scope.id===state().profile.id?i18nText('Подарок добавлен в вашу коллекцию'):i18nText('Подарок отправлен')}</p>`:''}<div class="gift-viewer-track" tabindex="0" aria-label="Подарки. Листайте влево или вправо" aria-roledescription="карусель">${gifts.map((g,i)=>slide(g,scope,i,manage)).join('')}</div><div class="gift-viewer-navigation"${gifts.length===1?' hidden':''}><button type="button" class="icon-button" data-action="gift-viewer-step" data-step="-1" aria-label="Предыдущий подарок">${icon('back')}</button><span class="gift-viewer-position" aria-live="polite">${index+1} / ${gifts.length}</span><button type="button" class="icon-button" data-action="gift-viewer-step" data-step="1" aria-label="Следующий подарок">${icon('arrow')}</button></div></div>`};
 }
 function sync(root,index){
  const slides=[...root.querySelectorAll('.gift-viewer-slide')];
  index=Math.max(0,Math.min(slides.length-1,index));root.dataset.current=index;
  for(const [i,slide]of slides.entries())slide.inert=i!==index;
  root.querySelector('.gift-viewer-position').textContent=`${index+1} / ${slides.length}`;
  for(const button of root.querySelectorAll('[data-action="gift-viewer-step"]'))button.disabled=index+Number(button.dataset.step)<0||index+Number(button.dataset.step)>=slides.length;
 }
 function mount(root){
  const track=root.querySelector('.gift-viewer-track');
  const index=Number(root.dataset.current);track.scrollLeft=index*track.clientWidth;sync(root,index);
  track.addEventListener('scroll',()=>sync(root,Math.round(track.scrollLeft/track.clientWidth)),{passive:true});
  track.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight'].includes(event.key))return;event.preventDefault();move(root,event.key==='ArrowRight'?1:-1);});
 }
 function open(scope,id,options){
  const result=model(scope,id,options);if(!result)return h.toast(i18nText('Подарок недоступен'));
  const root=h.showGiftDialog(result.html);if(root)mount(root);
 }
 function move(root,step){
  const track=root.querySelector('.gift-viewer-track'),index=Math.max(0,Math.min(track.children.length-1,Number(root.dataset.current)+step));
  track.scrollTo({left:index*track.clientWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 }
 function refresh(root){
  for(const slide of root.querySelectorAll('.gift-viewer-slide')){
   const g=store().items.find(g=>g.id===slide.dataset.giftId);if(!g)continue;
   for(const control of slide.querySelectorAll('[data-action="gift-display"]')){
    const checked=selection(g,control.dataset.placement);
    control.setAttribute('aria-checked',checked);
   }
  }
 }
 async function change(el){
  const root=el.closest('.gift-viewer');if(!root||saving)return;
  const scope={type:root.dataset.context,id:root.dataset.target},g=entries(scope).find(g=>g.id===el.dataset.id);
  if(!g||!h.canManage(scope))return;
  const before=structuredClone(store());saving=true;
  const controls=[...root.querySelectorAll('[data-action="gift-display"]')];for(const control of controls)control.disabled=true;
  try{setGiftDisplay(state(),g.id,el.dataset.placement,!selection(g,el.dataset.placement));refresh(root);await h.persist();h.render();}
  catch(error){state().settings.gifts=before;refresh(root);h.toast(i18nText('Не удалось сохранить оформление подарка. Попробуйте ещё раз.'));}
  finally{saving=false;for(const control of controls)control.disabled=false;}
 }
 const actions={
  'gift-display':change,
  'gift-viewer-step':el=>move(el.closest('.gift-viewer'),Number(el.dataset.step)),
  'gift-viewer-author':el=>{
   const root=el.closest('.gift-viewer');if(!root)return;
   const scope={type:root.dataset.context,id:root.dataset.target},g=entries(scope).find(g=>g.id===el.dataset.id)||
    (root.dataset.receipt==='true'&&h.getRoute().giftGuest!==true?store().items.find(g=>g.id===el.dataset.id&&g.purchasedBy===state().profile.id&&g.ownerType===scope.type&&g.ownerId===scope.id):null);
   const a=ownedGiftDesign(state(),g);if(!a)return;
   const space=state().spaces.find(s=>s.id===a.authorId&&!s.demoHidden&&!s.hidden&&!s.deleted&&(s.visibility==='public'||['owner','admin','member'].includes(s.membership)));
   if(space)h.go('space',{space:space.id,spaceTab:'overview'});
  }
 };
 return {open,model,mount,actions};
}
