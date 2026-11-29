import {i18nText} from './i18n.js?v=233';
import {ownedGiftDesign,giftPlacements} from './gift-display.js?v=233';
import {esc as escapeHtml,premium} from './ui-kit.js?v=233';
import {presentedContact,receivedPresentation,profileAccess} from './profile-model.js?v=233';

const available=item=>!!item&&!item.demoHidden&&!item.hidden&&!item.deleted;

function visibleProfile(state,profileId){
 const own=profileId===state.profile?.id;
 const contact=own?null:state.contacts?.find(item=>item.id===profileId&&available(item));
 if(!own&&(!contact||receivedPresentation(contact).kind==='subprofile'))return null;
 const profile=own?state.profile:presentedContact(contact),preferences=own?state.settings:profile.privacy||{};
 if(preferences.publicProfile===false||profileAccess(preferences).audience!=='everyone')return null;
 return {profile,preferences,own};
}

export function renderIdentityStatus(state,profileId,options={}){
 const gift=renderGiftStatus(state,profileId,options);
 if(gift||(options.type||'profile')!=='profile'||(options.placement||'name')!=='name')return gift;
 return visibleProfile(state,profileId)?.profile.premium===true?premium:'';
}

export function renderGiftStatus(state,profileId,{interactive=true,placement='name',type='profile',esc=escapeHtml}={}) {
 if(!['name','avatar'].includes(placement))return '';
 if(type==='space'){
  const space=state.spaces?.find(item=>item.id===profileId&&available(item));
  if(!space||space.visibility!=='public'&&!['owner','admin','member'].includes(space.membership))return '';
  const display=giftPlacements(state,{type,id:profileId}),id=display[placement==='avatar'?'avatarGiftId':'statusGiftId'];
  const gift=state.settings?.gifts?.items?.find(item=>item.id===id&&available(item)&&item.ownerType===type&&item.ownerId===profileId);
  return gift?giftMark(state,gift,{interactive,placement,esc}):'';
 }
 if(type!=='profile')return '';
 const identity=visibleProfile(state,profileId);if(!identity||identity.preferences.showGifts===false)return '';
 const {profile,own}=identity,store=state.settings?.gifts;
 const id=placement==='avatar'?(own?store?.avatarGiftId:profile.avatarGiftId):(own?store?.statusGiftId:profile.statusGiftId);
 if(typeof id!=='string'||!id)return '';
 const gift=store?.items?.find(item=>item.id===id&&available(item));
 if(!gift||gift.ownerType!=='profile'||gift.ownerId!==profileId)return '';
 return giftMark(state,gift,{interactive,placement,esc});
}

function giftMark(state,gift,{interactive,placement,esc}){
 const release=ownedGiftDesign(state,gift);if(!release)return '';
 const label=(placement==='avatar'?i18nText('Подарок на аватарке: '):i18nText('Подарок в статусе: '))+release.name,size=placement==='avatar'?(interactive?60:28):interactive?36:28;
 const art=`<img src="${esc(release.image)}" alt="" width="${size}" height="${size}" loading="lazy" decoding="async">`;
 return interactive?`<button type="button" class="${placement==='avatar'?'creator-avatar-gift':'creator-profile-status'}" data-action="gift-owned" data-id="${esc(gift.id)}" data-gift-id="${esc(gift.id)}" aria-label="${esc(label)}" title="${esc(release.name)}">${art}</button>`:`<span class="${placement==='avatar'?'gift-avatar-mark':'gift-inline-status'}" data-gift-id="${esc(gift.id)}" role="img" aria-label="${esc(label)}" title="${esc(release.name)}">${art}</span>`;
}
