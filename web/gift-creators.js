import {i18nLocale,i18nText,i18nTemplate} from './i18n.js?v=233';
import {initializeCreatorGifts,creatorReleases,canManageCreator,creatorDesign,submitCreatorApplication,updateCreatorRelease,publishCreatorRelease,purchaseCreatorGift} from './gift-creators-model.js?v=233';
import {presentedContact} from './profile-model.js?v=233';
import {renderIdentityStatus} from './gift-status.js?v=233';

export const CREATOR_PAGES=['authors','author-manage','author-apply','author-application','author-edit','author-preview','release','release-checkout','gift-receipt','owned-gift'];

export function createGiftCreators(h){
  const {esc,icon,btn,ibtn}=h,state=()=>h.getState(),route=()=>h.getRoute(),store=()=>state().settings.gifts;
  const available=value=>value&&!value.demoHidden&&!value.hidden&&!value.deleted;
  const space=id=>state().spaces.find(s=>s.id===id&&available(s));
  const release=id=>store().releases.find(r=>r.id===id&&available(r));
  const guest=()=>route().section==='gifts'?!!route().giftGuest:route().section==='profile'&&!!route().guest;
  const managing=id=>!guest()&&canManageCreator(state(),id);
  const viewable=id=>{const s=space(id);return !!s&&(s.visibility==='public'||['owner','admin','member'].includes(s.membership));};
  const data=(id,extra={})=>({context:'space',target:id,...extra});
  const scope=()=>route().giftTarget;
  const ui={application:null,purchase:null,uploading:false},pending=new Set();
  const art=r=>`<span class="creator-art"><img src="${esc(r.image)}" alt="${esc(r.name)}" width="640" height="640" loading="lazy"></span>`;
  const stars=n=>`${Number(n).toLocaleString(i18nLocale)} ${icon('star')}`;
  const author=id=>space(id)?.name||i18nText('Автор');
  function open(page,id=scope(),giftId='',asGuest=guest()){
    h.go('gifts',{giftContext:'space',giftTarget:id,giftPage:page,giftId,giftGuest:!!asGuest});
  }
  function header(title,id=scope(),control=''){
    if(h.giftHeader)return h.giftHeader(control);
    return i18nTemplate`<header class="section-header gift-standard-header"><div class="appbar">${ibtn('back',i18nText('Назад'),'gift-back',{},'glass')}<span class="brand-mark" aria-hidden="true"><img src="assets/telegram-mark.svg" alt=""></span><h1 class="appbar-title grow"><span>Telegram</span><small>Подарки</small></h1>${control}</div></header>`;
  }
  const heading=(title,id)=>`<div class="creator-section-heading"><h2>${esc(title)}</h2>${ibtn('help',i18nText('Условия авторских выпусков'),'gift-author-info',data(id))}</div>`;
  function releaseRow(r,manage=false){
    const published=r.status==='published';
    return `<button type="button" class="creator-release-row" data-action="${published?'gift-release':'gift-author-edit'}" data-target="${esc(r.spaceId)}" data-id="${esc(r.id)}">${art(r)}<span class="grow"><strong>${esc(r.name)}</strong><small>${manage?(published?i18nText('Опубликован · '):i18nText('Согласован · готов к оформлению')):''}${published?i18nTemplate`${stars(r.priceStars)} · ${r.supply-r.issued} из ${r.supply}`:''}</small></span>${icon('arrow')}</button>`;
  }
  function management(){
    const id=scope();if(!managing(id))return unavailable();
    const releases=creatorReleases(state(),id,{manage:true}),applications=store().applications.filter(a=>a.spaceId===id&&a.status==='submitted');
    return `<main class="page gifts-page creator-page">${header(i18nText('Управление подарками'),id,ibtn('eye',i18nText('Открыть витрину'),'gift-author-guest',data(id)))}<section class="content creator-content">${heading(i18nText('Выпуски'),id)}${releases.length?`<div class="creator-release-list">${releases.map(r=>releaseRow(r,true)).join('')}</div>`:i18nText('<p class="creator-muted">У вас пока нет выпусков.</p>')}${btn(i18nText('Предложить подарок'),'gift-author-apply','plus','button-primary button-block',data(id))}${h.inventory({type:'space',id})}${applications.length?`<section>${heading(i18nText('Заявки'),id)}<div class="creator-release-list">${applications.map(a=>i18nTemplate`<button type="button" class="creator-application-row" data-action="gift-author-application" data-target="${esc(id)}" data-id="${esc(a.id)}"><span class="creator-symbol">${icon('clock')}</span><span class="grow"><strong>${esc(a.name)}</strong><small>На рассмотрении</small></span>${icon('arrow')}</button>`).join('')}</div></section>`:''}</section></main>`;
  }
  function application(){
    const id=scope();if(!managing(id))return unavailable();
    const draft=ui.application?.spaceId===id?ui.application:{spaceId:id};ui.application=draft;
    return i18nTemplate`<main class="page gifts-page creator-page">${header(i18nText('Предложить подарок'),id,ibtn('help',i18nText('Условия авторских выпусков'),'gift-author-info',data(id)))}<section class="content creator-content"><div class="creator-lead"><span class="creator-symbol">${icon('sparkle')}</span><h2>С чего начнётся ваша коллекция?</h2><p>Расскажите об идее. Права на образы и условия выпуска согласовываются до публикации.</p></div><div class="creator-author-line"><img src="${esc(space(id).logo||state().profile.avatar)}" alt="" width="44" height="44"><span><small>Автор или бренд</small><strong>${esc(author(id))}</strong></span></div><form id="creator-application-form" class="stack-lg"><label class="field">Название подарка<input class="input" name="name" value="${esc(draft.name||'')}" maxlength="60" placeholder="Как назовём вашу идею?" required></label><label class="field">Идея подарка<textarea class="input" name="description" rows="3" maxlength="700" placeholder="Что он означает для вашего сообщества?" required>${esc(draft.description||'')}</textarea></label><label class="creator-upload">${draft.artwork?i18nTemplate`<img src="${esc(draft.artwork)}" alt="Эскиз подарка">`:icon('image')}<span>${draft.artwork?i18nText('Заменить эскиз'):i18nText('Добавить эскиз')}<small>Изображение · необязательно</small></span><input class="sr-only" type="file" id="creator-art-upload" accept="image/png,image/jpeg,image/webp"></label><label class="field">Проект или портфолио<input class="input" name="portfolio" type="url" value="${esc(draft.portfolio||'')}" placeholder="https://" maxlength="300"></label><label class="creator-check"><input type="checkbox" name="rightsConfirmed" ${draft.rightsConfirmed?'checked':''} required><span>Я представляю автора или бренд и могу подтвердить права на образы.</span></label><p class="form-error" role="alert"></p><button class="button button-primary button-block" type="submit">Отправить заявку${icon('arrow')}</button></form></section></main>`;
  }
  function applicationState(){
    const a=store().applications.find(a=>a.id===route().giftId&&a.spaceId===scope());
    if(!a||!managing(a.spaceId))return unavailable();
    return i18nTemplate`<main class="page gifts-page creator-page">${header(i18nText('Заявка автора'),a.spaceId)}<section class="content creator-content"><div class="creator-lead"><span class="creator-symbol">${icon('clock')}</span><h2>Идея на рассмотрении</h2><p>Следующий шаг — проверка автора, прав на образы и условий выпуска.</p></div><article class="creator-panel"><span class="creator-badge">На рассмотрении</span><h2>${esc(a.name)}</h2><p>${esc(a.description)}</p>${a.artwork?i18nTemplate`<img class="creator-application-art" src="${esc(a.artwork)}" alt="Эскиз подарка">`:''}<div class="creator-author-line"><span><small>Автор</small><strong>${esc(author(a.spaceId))}</strong></span></div></article><p class="creator-muted">Заявка ещё не даёт права публиковать подарок. Согласованные выпуски доступны отдельно.</p>${btn(i18nText('К управлению подарками'),'gift-author-manage','back','button-soft button-block',data(a.spaceId))}</section></main>`;
  }
  function releaseEditor(preview=false){
    const r=release(route().giftId);if(!r||!managing(r.spaceId)||r.status!=='draft')return unavailable();
    if(preview)return i18nTemplate`<main class="page gifts-page creator-page">${header(i18nText('Предпросмотр выпуска'),r.spaceId)}<section class="content creator-content">${releaseHero(r)}<p class="creator-muted">После публикации посетители смогут выбрать подарок себе или другому человеку. Тираж и цена будут зафиксированы.</p>${btn(i18nText('Опубликовать выпуск'),'gift-author-publish','globe','button-primary button-block',data(r.spaceId,{id:r.id}))}${btn(i18nText('Изменить оформление'),'gift-author-edit','edit','button-ghost button-block',data(r.spaceId,{id:r.id}))}</section></main>`;
    return i18nTemplate`<main class="page gifts-page creator-page">${header(i18nText('Оформить выпуск'),r.spaceId)}<section class="content creator-content"><div class="creator-editor-art">${art(r)}<span class="creator-badge">${icon('check')}Идея согласована</span></div><form id="creator-release-form" class="stack-lg" data-id="${esc(r.id)}"><label class="field">Название подарка<input class="input" name="name" value="${esc(r.name)}" maxlength="60" required></label><label class="field">Описание<textarea class="input" name="description" rows="3" maxlength="700" required>${esc(r.description)}</textarea></label><div class="creator-field-pair"><label class="field">Тираж<input class="input" name="supply" type="number" inputmode="numeric" min="1" max="10000" value="${r.supply}" required></label><label class="field">Цена в Stars<input class="input" name="priceStars" type="number" inputmode="numeric" min="1" max="100000" value="${r.priceStars}" required></label></div><p class="creator-muted">До публикации выпуск виден только вам.</p><p class="form-error" role="alert"></p><button class="button button-primary button-block" type="submit">Предпросмотр${icon('eye')}</button></form></section></main>`;
  }
  function releaseHero(r){
    return `<div class="creator-hero">${art(r)}<h2>${esc(r.name)}</h2><button type="button" class="creator-author-caption" data-action="gift-author-space" data-target="${esc(r.spaceId)}">${esc(author(r.spaceId))}</button><p>${esc(r.description)}</p><span class="creator-supply">${r.status==='published'?i18nTemplate`Осталось ${r.supply-r.issued} из ${r.supply} экземпляров`:i18nTemplate`Тираж: ${r.supply} экземпляров`}</span></div>`;
  }
  function purchaseDraft(r){
    if(ui.purchase?.releaseId!==r.id)ui.purchase={id:'',releaseId:r.id,mode:'self',recipient:'',message:'',anonymous:false};
    return ui.purchase;
  }
  function publicRelease(){
    const r=release(route().giftId);if(!r||r.status!=='published'||!viewable(r.spaceId))return unavailable();
    const d=purchaseDraft(r),selected=recipients().find(p=>recipientKey(p)===d.recipient);
    return `<main class="page gifts-page creator-page">${header(i18nText('Подарок'),r.spaceId)}<section class="content creator-content creator-purchase-content">${releaseHero(r)}${r.issued<r.supply?i18nTemplate`<form id="creator-checkout-form" class="creator-purchase-panel stack-lg" data-id="${esc(r.id)}"><div class="creator-purchase-mode" role="group" aria-label="Кому достанется подарок">${[['self',i18nText('Себе')],['gift',i18nText('Подарить')]].map(([mode,label])=>`<button type="button" data-action="gift-release-buy" data-id="${esc(r.id)}" data-mode="${mode}" aria-pressed="${d.mode===mode}">${icon(mode==='self'?'user':'gift')}${label}</button>`).join('')}</div>${d.mode==='gift'?i18nTemplate`<input type="hidden" name="recipient" value="${esc(d.recipient)}"><button type="button" class="gift-recipient-picker" data-action="gift-creator-recipient"><span class="gift-recipient-avatar">${selected?.avatar?`<img src="${esc(selected.avatar)}" alt="">`:icon('user')}</span><span><small>Получатель</small><strong>${esc(selected?.name||i18nText('Выберите получателя'))}</strong></span>${icon('arrow')}</button><label class="field">Пожелание<textarea class="input" name="message" rows="2" maxlength="500" placeholder="Пара слов от вас">${esc(d.message||'')}</textarea></label><label class="creator-check"><input type="checkbox" name="anonymous" ${d.anonymous?'checked':''}><span>Скрыть моё имя от посетителей</span></label>`:i18nText('<p class="creator-purchase-caption">В вашу коллекцию. Можно показать в профиле и рядом с именем.</p>')}<p class="form-error" role="alert"></p><button class="button button-primary button-block" type="submit">${d.mode==='self'?i18nText('Получить'):i18nText('Подарить')} за ${stars(r.priceStars)}</button></form>`:i18nText('<p class="creator-muted">Все экземпляры этого выпуска уже разобрали.</p>')}</section></main>`;
  }
  const recipientKey=p=>JSON.stringify([p.type,p.id]);
  function recipients(){
    return [{type:'profile',id:state().profile.id,name:state().profile.name,avatar:state().profile.avatar},...state().contacts.filter(available).map(p=>({type:'profile',id:p.id,name:presentedContact(p).name,avatar:presentedContact(p).avatar||p.avatar})),...state().spaces.filter(s=>available(s)&&(s.visibility==='public'||['owner','admin','member'].includes(s.membership))).map(s=>({type:'space',id:s.id,name:s.name,avatar:s.logo}))];
  }
  function checkout(){
    return publicRelease();
  }
  function unavailable(){
    return i18nTemplate`<main class="page gifts-page creator-page">${header(i18nText('Авторские подарки'))}<section class="content creator-content"><div class="creator-lead"><span class="creator-symbol">${icon('lock')}</span><h2>Этот раздел недоступен</h2><p>Черновики и заявки видит только владелец пространства. Посетителям доступны опубликованные выпуски.</p></div>${viewable(scope())?btn(i18nText('Открыть витрину'),'gift-authors','back','button-soft button-block',data(scope())):''}</section></main>`;
  }
  function page(){
    return ({'author-manage':management, 'author-apply':application,'author-application':applicationState,'author-edit':()=>releaseEditor(),'author-preview':()=>releaseEditor(true),release:publicRelease,'release-checkout':checkout})[route().giftPage]?.()||unavailable();
  }
  async function change(key,mutator,after){
    if(pending.size)throw Error(i18nText('Дождитесь сохранения предыдущего изменения'));
    pending.add(key);const before=structuredClone(store()),controls=[...document.querySelectorAll('[data-action="gift-author-publish"]')];
    for(const control of controls)control.disabled=true;
    try{const result=mutator();await h.persist();after?.(result);if(!after)h.render();return result;}
    catch(error){state().settings.gifts=before;throw error;}
    finally{pending.delete(key);for(const control of controls)if(control.isConnected)control.disabled=false;}
  }
  const actions={
    'gift-authors':el=>open('brand',el.dataset.target),
    'gift-author-manage':el=>{if(managing(el.dataset.target))open('author-manage',el.dataset.target);},
    'gift-author-apply':el=>{if(managing(el.dataset.target))open('author-apply',el.dataset.target);},
    'gift-author-application':el=>open('author-application',el.dataset.target,el.dataset.id),
    'gift-author-info':()=>h.showSheet(i18nText('Авторские подарки'),i18nTemplate`<div class="creator-help"><span class="creator-symbol">${icon('shield-check')}</span><h3>От идеи до коллекции</h3><p>Предложить подарок могут авторы и бренды. До выпуска Telegram проверяет автора, права на образы и качество оформления.</p><p>Одобрение и условия выпуска согласовываются отдельно. Подача заявки не открывает публикацию автоматически.</p>${btn(i18nText('Понятно'),'close-sheet','','button-primary button-block')}</div>`),
    'gift-author-edit':el=>open('author-edit',el.dataset.target,el.dataset.id),
    'gift-author-publish':el=>{const r=release(el.dataset.id);if(!r||!managing(r.spaceId))return;return change('publish:'+r.id,()=>publishCreatorRelease(state(),r.id),()=>{open('brand',r.spaceId,'',false);h.toast(i18nText('Выпуск опубликован'));});},
    'gift-author-guest':el=>open('brand',el.dataset.target,'',true),
    'gift-release':el=>{const r=release(el.dataset.id);if(r)open('release',r.spaceId,r.id,el.dataset.guest==='true'||guest());},
    'gift-author-space':el=>h.go('space',{space:el.dataset.target,spaceTab:'overview'}),
    'gift-release-buy':el=>{const r=release(el.dataset.id);if(!r||r.status!=='published'||!viewable(r.spaceId))return;purchaseDraft(r).mode=el.dataset.mode==='self'?'self':'gift';h.render();},
    'gift-creator-recipient':()=>{
      const r=release(route().giftId);if(!r||!viewable(r.spaceId))return;
      const d=purchaseDraft(r);
      h.showSheet(i18nText('Кому подарить'),`<div class="gift-recipient-list">${recipients().map(p=>`<button type="button" class="gift-recipient-option" data-action="gift-creator-recipient-select" data-value="${esc(recipientKey(p))}" aria-pressed="${recipientKey(p)===d.recipient}"><span class="gift-recipient-avatar">${p.avatar?`<img src="${esc(p.avatar)}" alt="">`:icon(p.type==='space'?'layers':'user')}</span><span><strong>${esc(p.name)}</strong><small>${p.type==='space'?i18nText('Пространство'):p.id===state().profile.id?i18nText('Моя коллекция'):i18nText('Личный профиль')}</small></span>${icon(recipientKey(p)===d.recipient?'check':'arrow')}</button>`).join('')}</div>`);
    },
    'gift-creator-recipient-select':el=>{const selected=recipients().find(p=>recipientKey(p)===el.dataset.value);if(!selected||!ui.purchase)return;ui.purchase.recipient=recipientKey(selected);h.closeSheet?.();h.render();}
  };
  function onInput(event){
    const input=event.target,form=input.form;if(!form?.id.startsWith('creator-'))return false;
    const values=Object.fromEntries(new FormData(form));
    if(form.id==='creator-application-form')Object.assign(ui.application,values,{rightsConfirmed:form.elements.rightsConfirmed.checked});
    if(form.id==='creator-checkout-form')Object.assign(ui.purchase,values,{anonymous:!!form.elements.anonymous?.checked});
    return true;
  }
  function onChange(event){
    if(event.target.id!=='creator-art-upload')return onInput(event);
    const input=event.target,file=input.files?.[0];if(!file||ui.uploading)return true;
    const label=input.closest('label'),form=input.form,draft=ui.application;ui.uploading=true;form.querySelector('[type="submit"]').disabled=true;
    h.uploadImage(file).then(src=>{if(ui.application!==draft||!form.isConnected||route().giftPage!=='author-apply'||scope()!==draft.spaceId)return;draft.artwork=src;label.querySelector('img,svg')?.remove();label.insertAdjacentHTML('afterbegin',i18nTemplate`<img src="${esc(src)}" alt="Эскиз подарка">`);label.querySelector('span').innerHTML=i18nText('Заменить эскиз<small>Изображение · необязательно</small>');}).catch(error=>h.toast(error.message||i18nText('Не удалось загрузить эскиз'))).finally(()=>{ui.uploading=false;if(form.isConnected)form.querySelector('[type="submit"]').disabled=false;});
    return true;
  }
  function onSubmit(event){
    const form=event.target;if(!['creator-application-form','creator-release-form','creator-checkout-form'].includes(form.id))return false;
    event.preventDefault();if(ui.uploading)return true;
    const button=form.querySelector('[type="submit"]'),error=form.querySelector('.form-error');button.disabled=true;error.textContent='';
    const values=Object.fromEntries(new FormData(form));
    (async()=>{
      if(form.id==='creator-application-form'){
        if(!managing(scope()))throw Error(i18nText('Недостаточно прав'));
        await change('application',()=>submitCreatorApplication(state(),scope(),{...values,artwork:ui.application?.artwork||'',rightsConfirmed:form.elements.rightsConfirmed.checked},h.uid()),a=>{ui.application=null;open('author-application',a.spaceId,a.id,false);});
      }else if(form.id==='creator-release-form'){
        const r=release(form.dataset.id);if(!r||!managing(r.spaceId))throw Error(i18nText('Недостаточно прав'));
        await change('edit:'+r.id,()=>updateCreatorRelease(state(),r.id,values),()=>open('author-preview',r.spaceId,r.id,false));
      }else{
        const d=ui.purchase,r=release(form.dataset.id);if(!d||!r||d.releaseId!==r.id||!viewable(r.spaceId))throw Error(i18nText('Выпуск недоступен'));
        let recipient={type:'profile',id:state().profile.id};
        if(d.mode!=='self'){
          const selected=recipients().find(p=>JSON.stringify([p.type,p.id])===values.recipient);if(!selected)throw Error(i18nText('Выберите получателя'));recipient={type:selected.type,id:selected.id};
        }
        d.id||=h.uid();
        await change('purchase:'+d.id,()=>purchaseCreatorGift(state(),r.id,recipient,{id:d.id,fromName:state().profile.name,message:values.message||'',anonymous:!!form.elements.anonymous?.checked}),g=>{ui.purchase=null;h.openOwnedGift(g,{receipt:true});});
      }
    })().catch(e=>{if(error.isConnected)error.textContent=e.message;else h.toast(e.message);}).finally(()=>{if(button.isConnected)button.disabled=false;});
    return true;
  }
  const status=(profileId,options={})=>renderIdentityStatus(state(),profileId,{...options,esc});
  return {initialize:()=>initializeCreatorGifts(state()),releases:id=>viewable(id)?creatorReleases(state(),id):[],page,actions,onInput,onChange,onSubmit,status,design:id=>creatorDesign(state(),id),pages:CREATOR_PAGES};
}
