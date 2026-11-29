import {i18nText,i18nTemplate} from './i18n.js?v=233';
import {GIFT_COLLECTION_EXAMPLES} from './gift-collection-examples.js?v=233';
const MEMBERS = new Set(['owner','admin','member']);
const MANAGERS = new Set(['owner','admin']);
const available = item => !!item&&!item.demoHidden&&!item.hidden&&!item.deleted;
const spaceById = (state,id) => state.spaces?.find(space=>space.id===id&&available(space));
const canViewSpace = space => !!space&&(space.visibility==='public'||MEMBERS.has(space.membership));
const gifts = state => state.settings?.gifts;
const EXAMPLE_DESCRIPTION=i18nText('Золотой ключ с бирюзовым камнем и ростком — символ открывающихся возможностей.');
const EXAMPLE_APPLICATION={
 id:'growth-point-approved',spaceId:'personal',name:i18nText('Точка роста'),description:EXAMPLE_DESCRIPTION,
 portfolio:i18nText('Авторская коллекция Лины Орловой'),artwork:'assets/gifts/growth-point.webp',rightsConfirmed:true,status:'approved'
};
const EXAMPLE_RELEASE={
 id:'growth-point',spaceId:'personal',applicationId:EXAMPLE_APPLICATION.id,name:i18nText('Точка роста'),description:EXAMPLE_DESCRIPTION,
 image:'assets/gifts/growth-point.webp',supply:300,priceStars:250,status:'published',issued:0
};
const COLLECTION_EXAMPLES=[
 {id:'balance',name:i18nText('Баланс'),description:i18nText('Хрустальный лебедь с золотыми акцентами — символ внутреннего равновесия.'),image:'assets/gifts/balance.webp',supply:200,priceStars:500},
 {id:'patriki-coffee',name:i18nText('Кофе на Патриках'),description:i18nText('Фарфоровая чашка с золотой каймой — для разговоров, с которых всё начинается.'),image:'assets/gifts/patriki-coffee.webp',supply:500,priceStars:150}
];
const unchangedFixture=(item,fixture)=>!!item&&Object.keys(item).length===Object.keys(fixture).length&&Object.entries(fixture).every(([key,value])=>item[key]===value);

function initializeContactStatusExample(state,space) {
 const store=gifts(state),profile=state.profile,contact=state.contacts?.find(item=>item.id==='artem'&&available(item));
 if(store.contactStatusExampleInitialized||space?.hub?.demoWorldRevision!==3||space.name!==i18nText('Лина Орлова · бизнес-коуч')||space.membership!=='owner'||space.roleId!=='personal')return;
 if(profile?.id!=='lina'||profile.name!==i18nText('Лина Орлова')||profile.username!=='lina_orlova'||profile.avatar!=='assets/avatar-lina.jpg'||profile.occupation!==i18nText('Бизнес-коуч · наставник по личному бренду'))return;
 if(!contact||contact.name!==i18nText('Артём Соколов')||contact.username!=='artem_demo'||contact.avatar!=='assets/avatar-artem.jpg'||contact.roleId!=='personal'||contact.saved===false||contact.presentation||contact.profileRef||contact.statusGiftId!==undefined)return;
 const release=store.releases.find(item=>item.id===EXAMPLE_RELEASE.id),application=store.applications.find(item=>item.id===EXAMPLE_APPLICATION.id),id='gift-example-artem-growth-point';
 if(!unchangedFixture(release,EXAMPLE_RELEASE)||!unchangedFixture(application,EXAMPLE_APPLICATION)||store.items.some(item=>item.id===id||item.releaseId===release.id||item.designId===release.id))return;
 store.items.push({id,ownerType:'profile',ownerId:contact.id,designId:release.id,releaseId:release.id,serial:1,visible:true,featured:true,purchasedBy:contact.id,fromName:contact.name,anonymous:false,message:'',receivedAt:'2026-11-12T12:00:00Z',example:true});
 release.issued=1;
 contact.statusGiftId=id;
 store.contactStatusExampleInitialized=true;
}

function text(value,label,max,{required=false}={}) {
 const result=typeof value==='string'?value.trim():'';
 if(required&&!result)throw new Error(i18nTemplate`Укажите ${label}`);
 if(result.length>max)throw new Error(i18nTemplate`Сократите ${label} до ${max} символов`);
 return result;
}
function identifier(value) {
 if(typeof value!=='string'||!value.trim()||value.length>160)throw new Error(i18nText('Не удалось определить действие'));
 return value;
}
function amount(value,label,max) {
 const result=typeof value==='string'&&value.trim()?Number(value):value;
 if(!Number.isSafeInteger(result)||result<1||result>max)throw new Error(i18nTemplate`Укажите корректное значение: ${label}`);
 return result;
}
function artwork(value) {
 const asset=typeof value==='string'&&/^assets\/[\w./-]+\.(?:webp|gif|png|jpe?g|svg)$/i.test(value)&&!value.split('/').includes('..');
 const upload=typeof value==='string'&&/^\/?uploads\/(?:[a-f\d]{36}|[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12})(?:\.(?:webp|png|jpe?g))?$/i.test(value);
 if(!asset&&!upload)throw new Error(i18nText('Выберите оформление подарка'));
 return value;
}
function releaseById(state,id) {
 return gifts(state)?.releases?.find(release=>release.id===id&&available(release));
}
function approvedApplication(state,release) {
 return gifts(state)?.applications?.some(application=>available(application)&&application.id===release.applicationId&&application.spaceId===release.spaceId&&application.status==='approved');
}
function manageableRelease(state,id) {
 const release=releaseById(state,id);
 if(!release||!canManageCreator(state,release.spaceId))throw new Error(i18nText('Выпуск недоступен для редактирования'));
 if(!approvedApplication(state,release))throw new Error(i18nText('Выпуск ещё не согласован'));
 return release;
}
function recipientScope(state,recipient) {
 if(recipient?.type==='profile'&&(recipient.id===state.profile?.id||state.contacts?.some(contact=>contact.id===recipient.id&&available(contact))))return {type:'profile',id:recipient.id};
 if(recipient?.type==='space'&&canViewSpace(spaceById(state,recipient.id)))return {type:'space',id:recipient.id};
 throw new Error(i18nText('Получатель недоступен'));
}

export function canManageCreator(state,spaceId,{guest=false}={}) {
 return !guest&&MANAGERS.has(spaceById(state,spaceId)?.membership);
}

export function initializeCreatorGifts(state) {
 state.settings||={};
 const store=state.settings.gifts||={};
 store.items||=[];
 store.applications||=[];
 store.releases||=[];
 if(store.statusGiftId===undefined)store.statusGiftId='';
 const space=spaceById(state,'personal');
 if(state.profile?.id==='lina'&&space?.roleId==='personal'&&space.membership==='owner') {
  const application=store.applications.find(item=>item.id===EXAMPLE_APPLICATION.id);
  const release=store.releases.find(item=>item.id===EXAMPLE_RELEASE.id);
  if(store.creatorExamplesInitialized) {
   if(unchangedFixture(application,EXAMPLE_APPLICATION)&&unchangedFixture(release,{...EXAMPLE_RELEASE,status:'draft'})&&!store.items.some(item=>item.releaseId===EXAMPLE_RELEASE.id||item.designId===EXAMPLE_RELEASE.id))release.status='published';
  } else {
   if(!application)store.applications.push({...EXAMPLE_APPLICATION});
   if(!release)store.releases.push({...EXAMPLE_RELEASE});
   if(space.hub?.demoWorldRevision===3)for(const example of COLLECTION_EXAMPLES){
    const applicationId=example.id+'-approved';
    if(!store.applications.some(a=>a.id===applicationId))store.applications.push({id:applicationId,spaceId:space.id,name:example.name,description:example.description,artwork:example.image,rightsConfirmed:true,status:'approved'});
    if(!store.releases.some(r=>r.id===example.id))store.releases.push({...example,spaceId:space.id,applicationId,status:'published',issued:0});
   }
  }
 }
 store.creatorExamplesInitialized=true;
 initializeContactStatusExample(state,space);
 if(state.profile?.id==='lina'&&space?.roleId==='personal'&&space.membership==='owner'&&space.hub?.demoWorldRevision===3) {
  store.collections||=[];
  for(const example of GIFT_COLLECTION_EXAMPLES) {
   const {releases=[],...collection}=example;
   if(!store.collections.some(item=>item.id===collection.id))store.collections.push({...collection,releaseIds:collection.releaseIds||releases.map(item=>item.id)});
   for(const release of releases) {
    const applicationId=release.id+'-approved';
    if(!store.applications.some(item=>item.id===applicationId))store.applications.push({id:applicationId,spaceId:collection.spaceId,name:release.name,description:release.description,artwork:release.image,rightsConfirmed:true,status:'approved'});
    if(!store.releases.some(item=>item.id===release.id))store.releases.push({...release,spaceId:collection.spaceId,applicationId,status:'published',issued:0});
   }
  }
 }
}

export function creatorReleases(state,spaceId,{manage=false}={}) {
 if(!canViewSpace(spaceById(state,spaceId)))return [];
 const manager=manage&&canManageCreator(state,spaceId);
 return (gifts(state)?.releases||[]).filter(release=>available(release)&&release.spaceId===spaceId&&(release.status==='published'||manager&&release.status==='draft'));
}

export function creatorCollections(state,spaceId) {
 const releases=creatorReleases(state,spaceId),used=new Set(),groups=[];
 const collections=(gifts(state)?.collections||[]).filter(item=>available(item)&&item.spaceId===spaceId).slice().sort((a,b)=>(b.publishedAt||'').localeCompare(a.publishedAt||''));
 for(const collection of collections) {
  const items=releases.filter(release=>!used.has(release.id)&&collection.releaseIds?.includes(release.id));
  if(!items.length)continue;
  items.forEach(item=>used.add(item.id));
  groups.push({id:collection.id,name:collection.name,releases:items});
 }
 const remaining=releases.filter(release=>!used.has(release.id));
 if(remaining.length)groups.push({id:'other',name:'',releases:remaining});
 return groups;
}

export function creatorDesign(state,designId) {
 const release=releaseById(state,designId);
 if(!release||!canViewSpace(spaceById(state,release.spaceId))||release.status!=='published'&&!canManageCreator(state,release.spaceId))return null;
 return {id:release.id,name:release.name,caption:release.description,image:release.image};
}

export function submitCreatorApplication(state,spaceId,values,id) {
 if(!canManageCreator(state,spaceId))throw new Error(i18nText('Подать заявку может владелец или администратор пространства'));
 const store=gifts(state);
 if(!Array.isArray(store?.applications))throw new Error(i18nText('Авторские подарки недоступны'));
 identifier(id);
 if(store.applications.some(application=>application.id===id))throw new Error(i18nText('Заявка уже отправлена'));
 if(values?.rightsConfirmed!==true)throw new Error(i18nText('Подтвердите права на оформление'));
 const application={
  id,spaceId,name:text(values.name,i18nText('название'),80,{required:true}),
  description:text(values.description,i18nText('описание'),1200,{required:true}),
  portfolio:text(values.portfolio,i18nText('информацию об авторе'),1000),
  rightsConfirmed:true,status:'submitted'
 };
 if(values.artwork)application.artwork=artwork(values.artwork);
 store.applications.push(application);
 return application;
}

export function updateCreatorRelease(state,releaseId,values) {
 const release=manageableRelease(state,releaseId),next={};
 if(values.name!==undefined)next.name=text(values.name,i18nText('название'),80,{required:true});
 if(values.description!==undefined)next.description=text(values.description,i18nText('описание'),1200,{required:true});
 if(values.image!==undefined)next.image=artwork(values.image);
 if(values.supply!==undefined)next.supply=amount(values.supply,i18nText('тираж'),1000000);
 if(values.priceStars!==undefined)next.priceStars=amount(values.priceStars,i18nText('цена в Stars'),1000000000);
 if(release.status==='published'&&['supply','priceStars'].some(key=>next[key]!==undefined&&next[key]!==release[key]))throw new Error(i18nText('Тираж и цена опубликованного выпуска не меняются'));
 if(next.supply!==undefined&&next.supply<release.issued)throw new Error(i18nText('Тираж не может быть меньше числа полученных подарков'));
 Object.assign(release,next);
 return release;
}

export function publishCreatorRelease(state,releaseId) {
 const release=manageableRelease(state,releaseId);
 if(release.status==='published')return release;
 if(release.status!=='draft')throw new Error(i18nText('Выпуск недоступен для публикации'));
 text(release.name,i18nText('название'),80,{required:true});
 text(release.description,i18nText('описание'),1200,{required:true});
 artwork(release.image);
 amount(release.supply,i18nText('тираж'),1000000);
 amount(release.priceStars,i18nText('цена в Stars'),1000000000);
 if(!Number.isSafeInteger(release.issued)||release.issued<0||release.issued>release.supply)throw new Error(i18nText('Проверьте тираж выпуска'));
 release.status='published';
 return release;
}

export function purchaseCreatorGift(state,releaseId,recipient,{id,fromName,message='',anonymous=false}={}) {
 const release=releaseById(state,releaseId),store=gifts(state);
 if(!release||release.status!=='published'||!canViewSpace(spaceById(state,release.spaceId))||!approvedApplication(state,release))throw new Error(i18nText('Подарок недоступен'));
 const owner=recipientScope(state,recipient);
 identifier(id);
 const previous=store.items.find(gift=>gift.id===id);
 if(previous) {
  if(previous.releaseId!==releaseId||previous.ownerType!==owner.type||previous.ownerId!==owner.id||previous.purchasedBy!==state.profile?.id)throw new Error(i18nText('Действие уже связано с другим подарком'));
  return previous;
 }
 if(!Number.isSafeInteger(release.issued)||release.issued<0||!Number.isSafeInteger(release.supply)||release.issued>=release.supply)throw new Error(i18nText('Все подарки этого выпуска уже разобрали'));
 const gift={
  id,ownerType:owner.type,ownerId:owner.id,designId:release.id,releaseId:release.id,
  serial:release.issued+1,visible:false,featured:false,purchasedBy:state.profile.id,
  fromName:text(fromName,i18nText('имя отправителя'),100,{required:true}),anonymous:anonymous===true,
  message:text(message,i18nText('сообщение'),500),receivedAt:new Date().toISOString()
 };
 store.items.push(gift);
 release.issued=gift.serial;
 return gift;
}
