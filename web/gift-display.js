import {i18nText} from './i18n.js?v=233';
export const STANDARD_GIFTS=[
 {id:'heart-locket',name:'Heart Locket',caption:i18nText('Немного любви в одном подарке'),image:'assets/gifts/heart-locket-v2.webp'},
 {id:'eternal-rose',name:'Eternal Rose',caption:i18nText('Цветок, который останется с вами'),image:'assets/gifts/eternal-rose-v2.webp'},
 {id:'toy-bear',name:'Toy Bear',caption:i18nText('Тёплый знак внимания'),image:'assets/gifts/toy-bear-v2.webp'},
 {id:'diamond-ring',name:'Diamond Ring',caption:i18nText('Для особенного повода'),image:'assets/gifts/diamond-ring-v2.webp'}
].map(gift=>({...gift,authorId:'design',authorName:'Telegram'}));
const available=item=>!!item&&!item.demoHidden&&!item.hidden&&!item.deleted;

export function ownedGiftDesign(state,gift){
 if(!available(gift))return null;
 if(!gift.releaseId){
  const design=STANDARD_GIFTS.find(item=>item.id===gift.designId);
  return design?{...design}:null;
 }
 const store=state.settings?.gifts,release=store?.releases?.find(item=>item.id===gift.releaseId&&available(item));
 if(!release||release.status!=='published'||gift.designId!==release.id)return null;
 const approved=store.applications?.some(item=>available(item)&&item.id===release.applicationId&&item.spaceId===release.spaceId&&item.status==='approved');
 const space=state.spaces?.find(item=>item.id===release.spaceId&&available(item));
 if(!approved||!space||space.visibility!=='public'&&!['owner','admin','member'].includes(space.membership))return null;
 if(!Number.isSafeInteger(gift.serial)||gift.serial<1||!Number.isSafeInteger(release.issued)||!Number.isSafeInteger(release.supply)||gift.serial>release.issued||release.issued>release.supply)return null;
 if(typeof release.image!=='string'||!/^(?:assets\/|\/?uploads\/)[\w./-]+$/u.test(release.image)||release.image.split('/').includes('..'))return null;
 return {id:release.id,name:release.name,image:release.image,caption:release.description,authorName:space.name,authorId:space.id};
}

export function orderOwnedGifts(state,scope,items){
 const ordered=items.map(gift=>{
  const design=ownedGiftDesign(state,gift),release=state.settings?.gifts?.releases?.find(item=>item.id===gift.releaseId);
  const priority=design&&Number.isSafeInteger(release?.showcasePriority)?release.showcasePriority:0;
  return {gift,design,priority};
 }).sort((a,b)=>b.priority-a.priority||(scope.type==='space'?Number(b.design?.authorId===scope.id)-Number(a.design?.authorId===scope.id):0));
 return ordered.map(item=>item.gift);
}

export function giftPlacements(state,scope){
 const store=state.settings?.gifts;
 return (scope.type==='space'?store?.spaceDisplays?.[scope.id]:scope.id===state.profile?.id?store:null)||{};
}

export function setGiftDisplay(state,giftId,placement,enabled){
 if(!['showcase','avatar','name'].includes(placement)||typeof enabled!=='boolean')throw Error(i18nText('Выберите способ размещения'));
 const store=state.settings?.gifts,gift=store?.items?.find(item=>item.id===giftId&&available(item));
 const self=gift?.ownerType==='profile'&&gift.ownerId===state.profile?.id;
 const manager=gift?.ownerType==='space'&&state.spaces?.some(space=>space.id===gift.ownerId&&available(space)&&['owner','admin'].includes(space.membership));
 if(!gift||!(self||manager)||!ownedGiftDesign(state,gift))throw Error(i18nText('Выберите подарок из своей коллекции'));
 if(placement==='showcase'){gift.visible=enabled;gift.featured=enabled;}
 else{
  const key=placement==='avatar'?'avatarGiftId':'statusGiftId';
  const display=self?store:((store.spaceDisplays||={})[gift.ownerId]||={});
  if(enabled)display[key]=gift.id;
  else if(display[key]===gift.id)display[key]='';
 }
 return gift;
}
