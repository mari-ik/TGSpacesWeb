import {i18nLocale,i18nText,i18nTemplate,i18nLanguage,localizeDemo,changeLanguage} from './i18n.js?v=233';
import {profileAccess,identityDescription,receivedPresentation,presentedContact} from './profile-model.js?v=233';
import {createProfileSharing,demoShareCard} from './profile-sharing.js?v=233';
import {interestSelection} from './profile-interests.js?v=233';
import {chatContext,contextTint,contextGradient,conversationNeedsReply,conversationContext,matchesContext,contextSpaces,contactContexts,contactInSpace,selectContacts,visibleStories,initializeCommunication} from './communication-model.js?v=233';
import {createAssets} from './assets.js?v=233';
import {icon,esc,btn,ibtn,headerMenuButton,headerSwitch,floatingAction,avatar,badge,conversationMark,toggle,card,title,empty,terminology,row} from './ui-kit.js?v=233';
import {createAssistants} from './assistants.js?v=233';
import {createAssistantDirectory} from './assistant-directory.js?v=233';
import {createGifts} from './gifts.js?v=233';
import {createDialogs} from './dialogs.js?v=233';
import {createNavigation} from './navigation.js?v=233';
import {createDashboard} from './dashboard.js?v=233';
import {createProfileIdentity} from './profile-identity.js?v=233';
import {createProfilePages} from './profile-view.js?v=233';
import {createTools} from './tools.js?v=233';
import {createCocoon} from './cocoon.js?v=233';
import {createSaved} from './saved.js?v=233';
import {createPublicationEditor} from './publication-editor.js?v=233';
import {createPublicationDiscussion,initializeDemoDiscussions} from './publication-discussion.js?v=233';
import {initializePerspectives} from './publication-perspectives.js?v=233';
import {createPublicationFeed,publicationFormats,shortCount} from './publication-model.js?v=233';
import {createPublicationRenderer} from './publication-view.js?v=233';
import {createLiveController} from './live-controller.js?v=233';
import {createMessageTools} from './message-tools.js?v=233';
import {setupViewport,setupChatViewport} from './viewport.js?v=233';
import {setupChatHeader} from './chat-header.js?v=233';
import {selectSpaceRooms,spaceRoomGroups,conversationLocation} from './space-chat-model.js?v=233';
import {spaceDirectoryPreferences,selectSpaceDirectory} from './space-directory-model.js?v=233';
import {applyDemoScenarios} from './demo-scenarios.js?v=233';
import {initializeDemoWorlds} from './demo-worlds.js?v=233';
import {initializeConversations,visibleMessages} from './conversation-examples.js?v=233';

import {conversationRecords,canReadConversation,followsConversation,canWriteConversation,isSpaceMember,createConversationFollowing} from './conversation-following.js?v=233';

const app = document.getElementById('app');
const overlays = document.getElementById('overlay-root');
const telegram = window.Telegram?.WebApp;
const viewportSizing=setupViewport(telegram);
const chatViewport=setupChatViewport(viewportSizing.scale,document,window,telegram,viewportSizing.geometry);
let chatHeaderMotion=null;

const visitor = {
  id:'artem',name:i18nText('Артём Соколов'),username:'sokolov_artem',bio:i18nText('Продуктовый дизайнер, путешественник\nи любитель технологий ✨'),
  about:i18nText('Создаю цифровые продукты, много хожу пешком и собираю красивые места. Здесь делюсь тем, что меня вдохновляет.'),
  city:i18nText('Санкт-Петербург'),occupation:i18nText('UX/UI-дизайнер'),interests:i18nText('Путешествия, дизайн, фотография, технологии'),website:'https://example.com',
  avatar:'assets/avatar-artem.jpg',cover:'assets/cover.jpg',openToWork:true,skills:['UX/UI',i18nText('Продуктовый дизайн'),'Figma',i18nText('Прототипирование')],
  experience:[{title:i18nText('Ведущий UX/UI-дизайнер'),company:'North Studio',period:i18nText('С января 2024')},{title:i18nText('Продуктовый дизайнер'),company:'Digital Lab',period:'2021 — 2023'}],
};
let state, hubKits, shortKits=[], toastTimer;
const hubPalettes = {
  turquoise:{label:i18nText('Бирюза'),accent:['#247d85','#85d5da'],strong:['#247d85','#327f88'],bg:['#f0f7f7','#121e20'],ink:'#234c51',color:['#b8dfe0','#2b555d'],gradient:['linear-gradient(125deg,#def4f3,#a0d8dc)','linear-gradient(125deg,#15383e,#2e737b 62%,#204c56)']},
  lavender:{label:i18nText('Лаванда'),accent:['#7952b8','#bda0f4'],strong:['#7952b8','#8060b8'],bg:['#f4f1fa','#151321'],ink:'#35234d',color:['#cebee9','#49335f'],gradient:['linear-gradient(125deg,#ede4fa,#cdb3e7)', 'linear-gradient(125deg,#342147,#67428b 62%,#43275e)']},
  ice:{label:i18nText('Лёд'),accent:['#286b9e','#8dc9ed'],strong:['#286b9e','#3b789f'],bg:['#f0f6fa','#111c26'],ink:'#23425c',color:['#b6d5e8','#294e69'],gradient:['linear-gradient(125deg,#def3f6,#a4d6e2)', 'linear-gradient(125deg,#143544,#286b81 62%,#174254)']},
  ocean:{label:i18nText('Океан'),accent:['#3a63b2','#95baff'],strong:['#3a63b2','#496fae'],bg:['#f1f4fb','#141a2a'],ink:'#243b68',color:['#b7c5ee','#2c426d'],gradient:['linear-gradient(125deg,#e0eafa,#a6c3ed)', 'linear-gradient(125deg,#172f52,#315f9b 62%,#203d64)']},
  sage:{label:i18nText('Шалфей'),accent:['#33775f','#91cdb7'],strong:['#33775f','#43856d'],bg:['#f0f6f3','#131f1c'],ink:'#234b3c',color:['#bdd8cb','#2f5649'],gradient:['linear-gradient(125deg,#e1f0e5,#add1bc)', 'linear-gradient(125deg,#1b3b30,#39775e 62%,#244b3b)']},
  dawn:{label:i18nText('Рассвет'),accent:['#af4d66','#f1a7b8'],strong:['#af4d66','#a65970'],bg:['#fbf2f3','#25191f'],ink:'#663848',color:['#e6b4bf','#60384c'],gradient:['linear-gradient(125deg,#f9e5eb,#edbdcc)', 'linear-gradient(125deg,#472434,#904c66 62%,#5b2d41)']},
  sand:{label:i18nText('Песок'),accent:['#886637','#ddc397'],strong:['#886637','#907047'],bg:['#f8f5ef','#211c15'],ink:'#57442c',color:['#e4d3b3','#574630'],gradient:['linear-gradient(125deg,#f5eddd,#dcc9a6)', 'linear-gradient(125deg,#3e3223,#836846 62%,#54412b)']},
};
const hubTokenNames=['--bg','--surface','--surface-raised','--glass','--accent','--accent-strong','--accent-soft','--line','--hub-backdrop','--hub-ink'];
const ui = {section:'home',profile:'lina',guest:false,tab:'wall',space:null,spaceTab:'overview',chat:null,search:'',previous:'profile',folder:'all',chatFilterQuery:'',chatTab:'conversations',contactContext:'all',homeTab:'overview',homeFilter:'all',feed:'following',contactFilter:'all',contactTag:'all',contactGroup:'none',organizerTab:'all',savedList:'all',appFilter:'catalog',discoverTab:'following',story:null,roomSearch:'',spaceRoomSection:'all',spaceRoomUnread:false,materialCategory:'all',messageSearch:'',roomLayout:'vertical',topic:'general',memberSearch:'',memberRole:'all',appearanceDraft:null,coverUploading:false,spaceView:'grid',shortActive:null,shortSteps:{},shortImmersive:false,shortContext:null,publicationDraft:null,discussionPost:null,settingsRole:'personal',profilePreview:false,profilePair:''};
const {showPopover,showSheet,showEditor,closeSheet,positionSheet,photo}=createDialogs({
 app,overlays,viewportSizing,esc,ibtn,render,getActionAnchor:()=>actionAnchor,
 hasAppearanceDraft:()=>!!ui.appearanceDraft,resetAppearanceDraft:()=>{ui.appearanceDraft=null;ui.coverUploading=false;}
});
const {go,syncRoute,appRoute,installNavigationRoot,appBack}=createNavigation({
 ui,overlays,closeSheet,render,haptic,getProfileId:()=>state.profile.id,
 currentSpace:()=>currentSpace(),chatKind:()=>chatInfo().kind,profileRoleId:()=>profileRoleId(),toolRoute:()=>toolsUI.getRoute(),
 openCocoon:()=>cocoonUI.open(),backCocoon:()=>cocoonUI.back()
});
let profileNotificationSaving=false;
const profileIdentity=createProfileIdentity({getState:()=>state,ui,visitor});
const {roles,activeRole,activeProfile,profileView,profileRoleId,lookupPerson,person,ownAuthor,owner,roleLabel,relatedProfile,ownsViewedProfile,identityRole,identities,selectedIdentity,identityPreferences,identityContexts}=profileIdentity;
const {view:renderProfile,identityPicker,interestFields}=createProfilePages({
 getState:()=>state,ui,identity:profileIdentity,showPopover,postCard,canViewPublication,allPosts:()=>allPosts(),
 personaSpaces:id=>personaSpaces(id),spaceMark,renderSpaceDirectory,notificationsMuted:profileNotificationsMuted,
 assistantView:context=>assistantDirectory.view(context),giftStatus:(...args)=>giftsUI.status(...args),giftShelf:context=>giftsUI.shelf(context),
 contextMark,colleague:()=>colleague()
});
const viewingContext = () => chatContext(state.settings,state.roles);
const inScope = item => matchesContext(item,viewingContext(),state.spaces);
const scoped = items => items.filter(inScope);
const colleague = () => scoped(state.contacts)[0] || activeProfile();
const allPosts = () => [...state.posts,...state.spaces.flatMap(s=>s.hub?.posts||[])];
const byId = id => allPosts().find(p => p.id === id);
const canPublishSpace = space => !!space&&!space.demoHidden&&['owner','admin'].includes(space.membership);
function publicationAudience(post){
 const space=state.spaces.find(s=>s.id===post.spaceId);
 if(space&&space.visibility!=='public')return 'members';
 if(!space&&post.author===state.profile.id&&state.settings.publicProfile===false)return 'private';
 if(!space&&state.contacts.find(p=>p.id===post.author)?.privacy?.publicProfile===false)return 'private';
 return post.audience||'public';
}
function canViewPublication(post){
 if(!post)return false;
 if(publicationAudience(post)==='public')return true;
 if(ui.guest)return false;
 if(ownAuthor(post.author))return true;
 const space=state.spaces.find(s=>s.id===post.spaceId);
 return !!space&&['owner','admin','member'].includes(space.membership);
}
function publicationSource(post){
 if(!post)return null;
 const space=state.spaces.find(s=>!s.demoHidden&&s.hub?.posts?.some(p=>p.id===post.id));
 if(space)return {kind:'space',id:space.id,name:space.name,mark:spaceMark(space),palette:space.hub.appearance?.palette};
 const author=post.author===state.profile.id?state.profile:state.contacts.find(p=>p.id===post.author);
 if(author)return {kind:'profile',id:author.id,name:author.name,mark:avatar(author)};
 return null;
}
function openPublicationSource(post){
 const source=publicationSource(post);if(!source)return;
 if(source.kind==='space')go('space',{space:source.id,spaceTab:'feed'});
 else go('profile',{profile:source.id,guest:source.id!==state.profile.id,tab:'wall'});
 const url=new URL(location.href);url.searchParams.set('post',post.id);history.replaceState(history.state,'',url);
 app.querySelector(`[data-post="${CSS.escape(post.id)}"]`)?.scrollIntoView({block:'start',behavior:'instant'});
}
const {initialize:initializeShorts,initializePublications,posts:shortPosts,step:shortStep}=createPublicationFeed({
 getState:()=>state,ui,getKits:()=>shortKits,getPost:byId,getPosts:allPosts,canView:canViewPublication,audience:publicationAudience,
 initializeEvents:initializeEventPosts,createHub
});
const publicationRenderer=createPublicationRenderer({
 getState:()=>state,ui,posts:shortPosts,step:shortStep,person:lookupPerson,spaceMark,canView:canViewPublication,audience:publicationAudience,
 votePending:id=>liveController.votePending(id),giftStatus:(...args)=>giftsUI.status(...args),sectionHeader,syncViewport:()=>viewportSizing.sync()
});
const {view:renderShorts}=publicationRenderer;
const liveController=createLiveController({
 ui,app,overlays,feed:{posts:shortPosts,step:shortStep},renderer:publicationRenderer,getPost:byId,canView:canViewPublication,
 navigation:{go,back:appBack,snapshot:appRoute,sync:syncRoute},render,haptic,toast,persist,showEditor,showSheet,person:lookupPerson,eventDetails
});
const {open:openPublication,showStep:showPublicationStep,enter:enterShorts,exit:exitShorts,setupFeed:setupShortFeed,update:updateShort,url:shortUrl,read:readShort,readSerial:readSerialChapter}=liveController;

const publicationDiscussion=createPublicationDiscussion({post:byId,canView:canViewPublication,person:lookupPerson,profile:()=>state.profile,source:publicationSource,openSource:openPublicationSource,openDiscussion:id=>go('discussion',{discussionPost:id}),uid:()=>uid(),persist,showEditor,updateCount:post=>{
 for(const button of document.querySelectorAll(`[data-action="comments"][data-id="${CSS.escape(post.id)}"]`)){
  const count=button.querySelector('small')||button.lastElementChild;
  count.textContent=button.closest('.short-actions')?shortCount(post.comments.length):String(post.comments.length);
  button.setAttribute('aria-label',i18nTemplate`Обсуждение публикации: ${post.comments.length} комментариев`);
 }
}});
const nowTime = () => new Date().toLocaleTimeString(i18nLocale,{hour:'2-digit',minute:'2-digit'});
const uid = () => crypto.randomUUID();

async function api(path, method = 'GET', body) {
  const response = await fetch(path,{method,credentials:'same-origin',headers:body ? {'Content-Type':'application/json'} : {},body:body ? JSON.stringify(body) : undefined});
  const result = await response.json();
  if (!response.ok) throw new Error(i18nText(result.error) || i18nText('Не удалось выполнить действие'));
  return result;
}
function persist() {
  return Promise.resolve();
}
function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message; el.classList.add('visible');
  clearTimeout(toastTimer);toastTimer = setTimeout(() => el.classList.remove('visible'),3200);
}
function haptic() { try { telegram?.HapticFeedback?.selectionChanged(); } catch {} }
function theme() {
  state.settings.theme = 'dark';
  document.documentElement.dataset.theme = 'dark';
  const color = '#111315';
  document.querySelector('meta[name="theme-color"]').content = color;
  try { telegram?.setHeaderColor(color);telegram?.setBackgroundColor(color);telegram?.setBottomBarColor(color); } catch {}
}
function sectionHeader(label,controls=headerMenuButton(i18nText('Меню раздела')),tabs='',background='',tabsLabel=i18nText('Разделы главной'),leading=''){
 return `<header class="section-header" ${background?`style="--section-background:${background}"`:''}><div class="appbar">${leading}<span class="brand-mark" aria-hidden="true"><img src="assets/telegram-mark.svg" alt=""></span><h1 class="appbar-title grow"><span>Telegram</span><small>${esc(label)}</small></h1>${controls}</div>${tabs?`<div class="section-tab-surface main-tab-surface"><div class="tabs hub-tabs" role="tablist" aria-label="${esc(tabsLabel)}">${tabs}</div></div>`:''}</header>`;
}

function nav() {
 const current=['space','following'].includes(ui.section)?'chats':ui.section==='gifts'?(ui.giftContext==='profile'?'profile':'home'):ui.section==='chat'?'chats':ui.section==='assistant'?(ui.assistantContext==='profile'?'profile':'home'):['tool','cocoon','assistant-settings'].includes(ui.section)?'home':ui.section==='saved'?'profile':ui.section;
 const items=[['home','home',i18nText('Главная')],['chats','chat',i18nText('Чаты')],['shorts','shorts','Live'],['contacts','users',i18nText('Контакты')]];
 return i18nTemplate`<nav class="bottom-nav glass" aria-label="Основная навигация">${items.map(([id,name,label])=>`<button class="nav-item ${id==='shorts'?'nav-shorts':''}" data-action="navigate" data-to="${id}" ${current===id?'aria-current="page"':''}>${icon(name)}<span>${label}</span></button>`).join('')}<button class="nav-item" data-action="own-profile" aria-label="Профиль" ${current==='profile'?'aria-current="page"':''}>${avatar(state.profile,'avatar-nav')}<span>Профиль</span></button><button class="nav-overflow" data-action="app-menu" aria-label="Меню приложения" ${current==='settings'?'aria-current="page"':''}>${icon('more')}</button></nav>`;
}

let cancelChatScroll=()=>{};
function scrollToLatestMessage() {
 const messages=app.querySelector('#messages');if(!messages)return;
 let active=true;
 const bottom=()=>{if(!active||!messages.isConnected)return;messages.scrollTop=messages.scrollHeight;window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'});};
 const images=[...messages.querySelectorAll('img')];
 const stop=()=>{active=false;for(const image of images)image.removeEventListener('load',bottom);for(const event of ['wheel','touchstart','pointerdown','keydown'])window.removeEventListener(event,stop);};
 cancelChatScroll=stop;
 for(const image of images)if(!image.complete)image.addEventListener('load',bottom,{once:true});
 for(const event of ['wheel','touchstart','pointerdown','keydown'])window.addEventListener(event,stop,{passive:true,once:true});
 requestAnimationFrame(()=>requestAnimationFrame(bottom));
 document.fonts?.ready.then(bottom);
}
function render(keepScroll = true) {
  const y = keepScroll ? window.scrollY : 0;
  chatHeaderMotion?.destroy();chatHeaderMotion=null;
  cancelChatScroll();
  if(ui.section==='studio'){ui.section='home';ui.homeTab='tools';ui.toolKind='miniapps';}
  if(ui.section==='home'&&ui.homeTab==='assets')ui.homeTab='overview';
  theme();
  const discussionSource=ui.section==='discussion'?publicationSource(byId(ui.discussionPost)):null;
  const themedSpace=discussionSource?.kind==='space'?state.spaces.find(s=>s.id===discussionSource.id):ui.section==='following'?state.spaces.find(s=>s.id===ui.followingSpace):ui.section==='gifts'&&ui.giftContext==='space'?state.spaces.find(s=>s.id===ui.giftTarget):ui.section==='assistant'&&ui.assistantContext==='space'?state.spaces.find(s=>s.id===ui.assistantTarget):ui.section==='space'||ui.section==='chat'&&chatInfo().kind!=='direct'?currentSpace():null;
  applyHubTheme(themedSpace);
  const screens = {profile:renderProfile,home:renderHome,chats:renderChats,contacts:renderContacts,settings:renderSettings,space:renderSpace,chat:renderChat,discussion:()=>publicationDiscussion.view(ui.discussionPost),shorts:renderShorts,saved:renderSaved,tool:()=>{toolsUI.restoreRoute(ui);return toolsUI.detailView();},cocoon:()=>cocoonUI.view(),'assistant-settings':renderAssistantSettings,assistant:()=>assistantDirectory.page(),gifts:()=>giftsUI.page(),following:()=>followingUI.page()};
  app.dataset.view=ui.section;
  app.dataset.homeTab=ui.homeTab;
  app.dataset.immersive=ui.section==='shorts'&&ui.shortImmersive;
  document.body.classList.toggle('short-view',ui.section==='shorts');
  document.body.classList.toggle('short-immersive',ui.section==='shorts'&&ui.shortImmersive);
  try{telegram?.BackButton.show();}catch{}
  app.innerHTML = (screens[ui.section] || renderProfile)() + (ui.section==='chat'||ui.section==='discussion'||ui.section==='cocoon'||ui.section==='assistant'&&ui.assistantPage==='chat'||ui.section==='shorts'&&ui.shortImmersive?'':nav());
  giftsUI.afterRender(app);
  for(const tabs of app.querySelectorAll('.hub-tabs')){const selected=tabs.querySelector('[aria-selected=true]');if(selected)tabs.scrollLeft=Math.max(0,selected.offsetLeft-tabs.offsetLeft-(tabs.clientWidth-selected.clientWidth)/2);}
  viewportSizing.sync();
  chatHeaderMotion=setupChatHeader(app.querySelector('[data-chat-header]'),{scale:viewportSizing.scale});
  window.scrollTo({top:y,behavior:'instant'});
  if(app.querySelector('.chat-screen')){chatViewport.sync();requestAnimationFrame(chatViewport.sync);}
  setupShortFeed();
  if(ui.section==='discussion')publicationDiscussion.afterRender();
  if(ui.section==='chat'&&!keepScroll&&!ui.focusMessage&&!ui.messageSearch)scrollToLatestMessage();
  const mainTabs=app.querySelector('.main-tab-surface .tabs'),selectedTab=mainTabs?.querySelector('[aria-selected=true]');
  if(selectedTab&&selectedTab.offsetLeft+selectedTab.offsetWidth>mainTabs.clientWidth)mainTabs.scrollLeft=selectedTab.offsetLeft-18;
  const profileTabs=app.querySelector('.profile-tabs'),profileTab=profileTabs?.querySelector('[aria-selected=true]');if(profileTab&&profileTabs.scrollWidth>profileTabs.clientWidth)profileTabs.scrollLeft=Math.max(0,profileTab.offsetLeft-profileTabs.offsetLeft-(profileTabs.clientWidth-profileTab.offsetWidth)/2);
}
function openAssistantCatalog(mine=false){toolsUI.open({kind:'assistants',mine,query:'',tag:'',official:false});go('home',{homeTab:'tools',toolKind:'assistants',toolsMine:mine});}
let actionAnchor=null;
function postCard(post){return publicationRenderer.postCard(post);}
function searchInput(label) {
  return `<label class="search-field">${icon('search')}<input id="search" type="search" value="${esc(ui.search)}" placeholder="${label}" aria-label="${label}" autocomplete="off"></label>`;
}

function chatItems(global=false) {
  const items=conversationRecords(state);
  return (global?items:scoped(items)).map(item=>{
    const space=state.spaces.find(s=>s.id===item.spaceId);
    const nested=space?.chats.find(c=>c.id===item.id);
    const contact=presentedContact(state.contacts.find(p=>p.id===item.id));
    const last=visibleMessages(state.messages[item.id]).at(-1),clock=/^(\d{1,2}):(\d{2})$/.exec(last?.time||'');
    const order=last?.order||(clock?Number(clock[1])*60+Number(clock[2]):item.order||0);
    return {...item,kind:nested?.kind||item.kind,demoHidden:space?.demoHidden||(nested?.demoHidden??item.demoHidden),roleId:conversationContext(item,state.spaces),name:contact?.name||nested?.name||item.name||i18nText('Новый чат'),avatar:contact?.avatar||item.avatar,logo:item.logo,spaceLogo:space?.logo||spaceBrands[space?.id],online:contact?.status===i18nText('онлайн'),color:contact?.color||item.color||space?.color,icon:item.icon||'',space,last,order};
  }).sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||b.order-a.order);
}
function chatRow(c) {
 const meta=c.space?`<span class="chat-labels"><span class="chat-origin">${esc(c.space.name)}</span></span>`:'';
 return `<button class="list-row chat-row" data-kind="${esc(c.kind)}" data-context="${esc(c.roleId||'personal')}" data-action="chat" data-id="${esc(c.id)}" data-space="${esc(c.spaceId||'')}" style="--chat-row-tint:${contextTint(c.roleId||'personal',state.roles)};--chat-tint:${contextTint(c.roleId||'personal',state.roles)};--identity-gradient:${contextGradient(c.roleId||'personal',state.roles)}">${c.kind==='direct'?avatar({name:c.name,avatar:c.avatar,color:c.color},'',c.online,giftsUI.status(c.id,{interactive:false,placement:'avatar'})):conversationMark(c)}<span class="grow"><span class="row between"><h3 class="truncate identity-name"><span class="identity-name-text">${esc(c.name)}</span>${c.kind==='direct'?giftsUI.status(c.id,{interactive:false}):''}</h3><span class="chat-row-status"><small class="chat-time">${esc(c.last?.time||'')}</small>${c.unread?i18nTemplate`<span class="unread ${c.muted?'is-muted':''}" aria-label="Непрочитанных сообщений: ${c.unread}">${c.unread}</span>`:''}</span></span><span class="chat-preview"><span class="truncate">${c.last?.own?i18nText('<span class="accent">Вы: </span>'):c.kind==='group'&&c.last?.sender?`<span class="muted">${esc(c.last.sender.split(' ')[0])}: </span>`:''}${esc(c.last?.text||i18nText('Нет сообщений'))}</span>${c.last?.own?icon('checks','accent'):''}</span>${meta}</span></button>`;
}

function chatListFilters(){
 const saved=state.settings.chatFilters||{};
 return {mainOnly:saved.mainOnly===true,awaitingReply:saved.awaitingReply===true,spaceIds:Array.isArray(saved.spaceIds)?saved.spaceIds.filter(id=>state.spaces.some(s=>s.id===id&&!s.demoHidden&&isSpaceMember(s))):[]};
}
function filteredChats(){
 const filters=chatListFilters();
 return chatItems().filter(c=>c.kind!=='saved'&&followsConversation(state,c)&&(!filters.mainOnly||(c.roleId||'personal')==='personal')&&(!filters.spaceIds.length||filters.spaceIds.includes(c.spaceId))&&(!filters.awaitingReply||conversationNeedsReply(state,c)));
}
function chatFilterChips(){
 const filters=chatListFilters(),labels=[...(filters.mainOnly?[['mainOnly',i18nText('Основной профиль')]]:[]),...(filters.awaitingReply?[['awaitingReply',i18nText('Ждут ответа')]]:[]),...(filters.spaceIds.length?[['spaces',filters.spaceIds.length===1?state.spaces.find(s=>s.id===filters.spaceIds[0]).name:i18nText('Пространства: ')+filters.spaceIds.length]]:[])];
 return labels.length?`<div class="chat-filter-strip">${labels.map(([filter,label])=>`<button type="button" class="chip" data-action="chat-filter-clear" data-filter="${filter}">${esc(label)}${icon('close')}</button>`).join('')}</div>`:'';
}
function chatsList(query=ui.search) {
 const match={all:()=>true,unread:c=>c.unread>0,personal:c=>c.kind==='direct',groups:c=>c.kind==='group',channels:c=>c.kind==='channel'};
 const items=filteredChats().filter(match[ui.folder]||match.all).filter(c=>(c.name+' '+(c.last?.text||'')+' '+(c.space?.name||'')).toLowerCase().includes(query.toLowerCase()));
 return items.length?`<div class="chat-list">${items.map(chatRow).join('')}</div>`:empty(i18nText('Нет чатов'),i18nText('Попробуйте другой фильтр.'),'chat');
}
function chatFolders() {
  const all=filteredChats();
  return i18nTemplate`<div class="filter-strip" role="group" aria-label="Папки чатов">${[['all',i18nText('Все')],['unread',i18nText('Непрочитанные')],['personal',i18nText('Личные')],['groups',i18nText('Группы')],['channels',i18nText('Каналы')]].map(([id,label])=>`<button class="pill" data-action="chat-folder" data-folder="${id}" aria-pressed="${ui.folder===id}">${label}${id==='unread'&&all.some(c=>c.unread)?`<span class="filter-count">${all.filter(c=>c.unread).length}</span>`:''}</button>`).join('')}</div>`;
}
function contextMark(id,size='') {
 const role=roles().find(r=>r.id===id);
 return `<span class="context-mark ${size}" data-context="${esc(id)}" style="--context-tint:${contextTint(id,state.roles)};--identity-gradient:${contextGradient(id,state.roles)}" aria-hidden="true">${role?avatar(role.profile):icon('layers')}</span>`;
}
function storiesStrip() {
 const context=viewingContext(),role=roles().find(r=>r.id===context)||roles()[0],stories=visibleStories(state,context,ui.chatTab);
 const label=role.profile.name;
 const picker=i18nTemplate`<button type="button" class="story story-profile" data-action="role-picker" aria-label="Выбрать профиль: ${esc(label)}" aria-haspopup="dialog"><span class="story-profile-avatar">${contextMark(role.id)}<span class="story-profile-arrow">${icon('down')}</span></span><span class="story-label">${esc(label)}</span></button>`;
 return i18nTemplate`<div class="story-strip" aria-label="Профиль и ${ui.chatTab==='spaces'?i18nText('истории пространств'):i18nText('истории людей')}">${picker}${stories.map(story=>{const space=story.publisherType==='space'?state.spaces.find(s=>s.id===story.spaceId):null,p=space||lookupPerson(story.contactId,story.roleId);return i18nTemplate`<button class="story" data-publisher="${space?'space':'person'}" data-action="story" data-id="${esc(story.id)}" aria-label="История: ${esc(p.name)}" data-seen="${!!story.seen}"><span class="story-ring">${space?spaceMark(space):avatar(p)}</span><span>${esc(space?p.name:p.name.split(' ')[0])}</span></button>`;}).join('')}</div>`;
}
function chatsHeader(controls,search=''){
 const context=viewingContext(),role=roles().find(r=>r.id===context)||roles()[0];
 const marks=[contextMark(role.id),...visibleStories(state,context,ui.chatTab).slice(0,2).map(story=>{const space=story.publisherType==='space'?state.spaces.find(s=>s.id===story.spaceId):null;return `<span class="story-ring${story.seen?' is-seen':''}">${space?spaceMark(space):avatar(lookupPerson(story.contactId,story.roleId))}</span>`;})];
 const identity=i18nTemplate`<div class="chat-header-identity"><div class="chat-header-brand"><span class="brand-mark" aria-hidden="true"><img src="assets/telegram-mark.svg" alt=""></span><h1 class="appbar-title"><span>Telegram</span><small>Общение</small></h1></div><button type="button" class="chat-header-stack" data-action="chats-header-expand" aria-label="Показать истории и выбор профиля" inert>${marks.map((mark,i)=>`<span class="chat-compact-avatar" style="--avatar-index:${i}">${mark}</span>`).join('')}</button></div>`;
 return `<header class="chats-scroll-header" data-chat-header><div class="section-header"><div class="appbar">${identity}${controls}</div></div><div class="chat-header-expanded">${storiesStrip()}${search?`<div class="chat-header-search">${search}</div>`:''}</div>${search?`<div class="chat-header-folders">${chatFolders()}${chatFilterChips()}</div>`:''}</header>`;
}
function renderChats() {
 const spaces=contextSpaces(state.spaces,viewingContext());
 const tabs=headerSwitch([['conversations',i18nText('Чаты')],['spaces',i18nText('Пространства')]],ui.chatTab,'chat-tab',i18nText('Разделы чатов'),'chat-kind-tabs');
 const controls=`${tabs}<div class="chat-header-actions">${ui.chatTab==='conversations'?ibtn('search',i18nText('Поиск по чатам'),'chats-header-search',{},'chat-compact-search'):''}${headerMenuButton(i18nText('Меню чатов'))}</div>`;
 const filters=chatListFilters(),hasFilters=filters.mainOnly||filters.awaitingReply||filters.spaceIds.length;
 const filterButton=i18nTemplate`<button type="button" class="icon-button chat-filter-button" data-action="chat-filters" aria-label="Фильтры чатов" aria-pressed="${!!hasFilters}">${icon('sliders')}</button>`;
 const search=ui.chatTab==='conversations'?`${searchInput(i18nText('Поиск по чатам'))}${filterButton}`:'';
 const content=ui.chatTab==='spaces'?renderSpaceDirectory(spaces):`<div id="search-results">${chatsList()}</div>`;
 return `<main class="page chats-page">${chatsHeader(controls,search)}<section class="hub-surface content stack chats-content">${content}</section>${ui.chatTab==='conversations'?floatingAction(i18nText('Создать чат'),'create-chat'):''}</main>`;
}
function contactList(query=ui.search) {
  const items=selectContacts(state.contacts.map(c=>({...presentedContact(c),saved:c.saved,contextIds:contactContexts(c),tags:c.tags,status:c.status})),{context:ui.contactContext,tag:ui.contactTag,online:ui.contactFilter==='online',query});
  let group='';
  return items.sort((a,b)=>ui.contactGroup==='tag'?contactGroupLabel(a).localeCompare(contactGroupLabel(b),i18nLocale):0).map(p=>{
    const label=ui.contactGroup==='tag'?contactGroupLabel(p):ui.contactGroup==='letter'?p.name[0]:'';const heading=label&&label!==group?`<h2 class="directory-heading">${esc(label)}</h2>`:'';group=label;
    const last=state.messages[p.id]?.at(-1),minutes=(p.status||'').match(/(\d+) минут/)?.[1],status=p.status===i18nText('онлайн')?i18nText('В сети'):minutes?minutes+i18nText(' мин'):i18nText('недавно');
    return `${heading}<div class="directory-contact"><button class="list-row contact-row" data-action="visitor" data-id="${esc(p.id)}">${avatar(p,'',p.status===i18nText('онлайн'),giftsUI.status(p.id,{interactive:false,placement:'avatar'}))}<span class="grow"><span class="row between"><h3 class="truncate identity-name"><span class="identity-name-text">${esc(p.name)}</span>${giftsUI.status(p.id,{interactive:false})}</h3><span class="context-tag status-tag ${p.status===i18nText('онлайн')?'is-online':''}" aria-label="${esc(p.status)}" title="${esc(p.status)}">${esc(status)}</span></span><span class="caption muted truncate">${last?.own?i18nText('Вы: '):''}${esc(last?.text||p.occupation)}</span></span></button>${ibtn('more',i18nText('Действия с контактом: ')+p.name,'contact-menu',{id:p.id})}</div>`;
  }).join('')||empty(i18nText('Контакты не найдены'),i18nText('Попробуйте другое имя или фильтр.'),'users');
}
function contactGroupLabel(p){return p.tags?.[0]||i18nText('Без тега');}
function contactProfileLabel(id){
 if(id==='all')return i18nText('Все контакты');
 if(id==='personal')return i18nText('Основной профиль');
 const role=roles().find(r=>r.id===id);
 return role?role.profile.name:i18nText('Субпрофиль');
}
function activeContactFilters(){return [
 ['context',ui.contactContext!=='all'?contactProfileLabel(ui.contactContext):''],
 ['presence',ui.contactFilter==='online'?i18nText('В сети'):''],
 ['tag',ui.contactTag!=='all'?ui.contactTag:'']
].filter(([,label])=>label);}
function renderContacts() {
 const active=activeContactFilters(),groupLabel={none:i18nText('Без группировки'),letter:i18nText('По алфавиту'),tag:i18nText('По тегам')}[ui.contactGroup]||i18nText('Без группировки');
 return i18nTemplate`<main class="page contacts-page">${sectionHeader(i18nText('Контакты'),headerMenuButton(i18nText('Меню контактов')))}<section class="hub-surface content stack contacts-content"><div class="contacts-toolbar">${searchInput(i18nText('Поиск контактов'))}<button class="icon-button contact-tool" data-action="contact-options" aria-label="Фильтры контактов${active.length?': '+active.length:''}" aria-pressed="${!!active.length}">${icon('sliders')}${active.length?'<i class="contact-filter-dot" aria-hidden="true"></i>':''}</button><button class="icon-button contact-tool" data-action="contact-group-menu" aria-label="Группировка: ${esc(groupLabel)}" aria-pressed="${ui.contactGroup!=='none'}">${icon('layers')}</button></div>${active.length?i18nTemplate`<div class="contact-filter-strip" aria-label="Активные фильтры">${active.map(([kind,label])=>i18nTemplate`<button class="chip" data-action="contact-clear" data-kind="${kind}" aria-label="Убрать фильтр: ${esc(label)}">${esc(label)}${icon('close')}</button>`).join('')}</div>`:''}<div id="search-results">${contactList()}</div></section></main>`;
}
const appCatalog=[
 {id:'trail',name:'Trail',text:i18nText('Маршруты и путешествия'),icon:'compass',category:'travel',color:'#368ba5',rating:'4.9',users:i18nText('120 тыс.'),letter:'↗'},
 {id:'focus',name:'Focus',text:i18nText('Фокус и привычки'),icon:'clock',category:'tools',color:'#7d60d8',rating:'4.8',users:i18nText('85 тыс.'),letter:'◉'},
 {id:'canvas',name:'Canvas',text:i18nText('Доски для идей'),icon:'image',category:'tools',color:'#e18c53',rating:'4.7',users:i18nText('64 тыс.'),letter:'C'},
 {id:'lingo',name:'Lingo',text:i18nText('Языки каждый день'),icon:'globe',category:'education',color:'#4ba781',rating:'4.9',users:i18nText('210 тыс.'),letter:'Li'},
 {id:'pulse',name:'Pulse',text:i18nText('Музыка под настроение'),icon:'video',category:'media',color:'#d36699',rating:'4.8',users:i18nText('98 тыс.'),letter:'♪'},
];
const directoryQueries={spaces:'',apps:'',organizer:''};

const directorySearch=(scope,label)=>`<label class="search-field grow">${icon('search')}<input id="directory-search" data-scope="${scope}" type="search" value="${esc(directoryQueries[scope])}" placeholder="${label}" aria-label="${label}" autocomplete="off"></label>`;
const dashboardChats=()=>chatItems(true).filter(c=>c.kind!=='saved'&&followsConversation(state,c));
const spaceBrands={design:'assets/brand-ideas.svg',travel:'assets/lake.jpg',personal:'assets/brand-personal.svg','astra-team':'assets/astra-logo.svg','north-team':'assets/brand-north-v2.svg','creator-blog':'assets/brand-school.svg','creator-studio':'assets/brand-studio.svg'};
function spaceMark(s,decoration=''){
 const logo=s.logo||spaceBrands[s.id];
 return `<span class="space-logo ${logo?'':'space-monogram'}">${logo?`<img src="${esc(logo)}" alt="">`:esc(s.name.split(/\s+/).slice(0,2).map(word=>word[0]).join('').toUpperCase())}${decoration}</span>`;
}
function createSpaceButton(){return floatingAction(i18nText('Создать пространство'),'create-space');}

const canManageSpaceDirectory=()=>ui.section!=='profile'||owner();
const directoryPreferences=()=>spaceDirectoryPreferences(state.settings.spaceDirectory);
const directorySortLabel=sort=>({'name':i18nText('По названию'),'name-desc':i18nText('По названию: Я–А'),'activity':i18nText('По активности')})[sort]||i18nText('По названию');
function directoryRole(space){
 const membership=space.membership;if(!isSpaceMember(space))return '';
 return `<span class="space-directory-role is-${membership}">${membershipBadge(space)}</span>`;
}
function directorySpaceRow(space,personal=true){
 return i18nTemplate`<article class="space-directory-row" data-space-card="${esc(space.id)}"><button type="button" class="space-directory-open" data-action="space" data-id="${esc(space.id)}">${spaceMark(space)}<span class="grow"><span class="space-directory-title-line"><strong>${esc(space.name)}</strong><span class="space-directory-meta">${personal?directoryRole(space):''}<span class="space-directory-members" aria-label="Участников: ${esc(space.members)}">${icon('users')}${esc(space.members)}</span></span></span><small>${esc(space.description||'')}</small></span></button>${personal?ibtn('more',i18nText('Действия с пространством ')+space.name,'space-card-menu',{id:space.id}):''}</article>`;
}
function directoryPinnedCard(space){
 return `<article class="space-directory-pin"><button type="button" class="space-directory-pin-open" data-action="space" data-id="${esc(space.id)}">${spaceMark(space)}<span class="grow"><span class="space-directory-title-line"><strong>${esc(space.name)}</strong><span class="space-directory-meta">${directoryRole(space)}</span></span><small>${esc(space.description||'')}</small></span></button>${ibtn('more',i18nText('Действия с пространством ')+space.name,'space-card-menu',{id:space.id})}</article>`;
}
function renderSpaceDirectory(spaces,personal=true){
 const prefs=directoryPreferences(),activity={};
 for(const chat of dashboardChats())if(chat.spaceId)activity[chat.spaceId]=Math.max(activity[chat.spaceId]||0,Number(chat.order)||0);
 const selection=selectSpaceDirectory(spaces,personal?prefs:{...prefs,filter:'all',pinnedIds:[]},directoryQueries.spaces,activity);
 const heading=(label,name,controls='')=>`<div class="space-directory-heading"><h2>${icon(name)}${label}</h2>${controls}</div>`;
 const sort=ibtn('sort',i18nText('Сортировка: ')+directorySortLabel(prefs.sort),'space-directory-sort-menu');
 const group=(label,name,items,controls='')=>`<section>${heading(label,name,controls)}<div class="space-directory-rows">${items.map(s=>directorySpaceRow(s,personal)).join('')}</div></section>`;
 const sections=personal?`${selection.owned.length?group(i18nText('Мои'),'star',selection.owned):''}${selection.member.length?group(i18nText('Участвую'),'users',selection.member):''}`:selection.all.length?group(i18nText('Пространства'),'layers',selection.all):'';
 return `<div class="space-directory space-directory-friendly stack-lg"><div class="space-directory-search">${directorySearch('spaces',i18nText('Поиск пространств'))}${personal?i18nTemplate`<button type="button" class="icon-button" data-action="space-directory-filter-menu" aria-label="Фильтр пространств: ${prefs.filter==='owned'?i18nText('Мои'):prefs.filter==='member'?i18nText('Участвую'):i18nText('Все')}" aria-pressed="${prefs.filter!=='all'}">${icon('sliders')}</button>`:''}${sort}</div>${personal&&prefs.filter!=='all'?`<div class="space-directory-active-filter"><button class="pill" type="button" data-action="space-directory-filter" data-id="all">${prefs.filter==='owned'?i18nText('Мои'):i18nText('Участвую')}${icon('close')}</button></div>`:''}${personal?`<section>${heading(i18nText('Закреплённые'),'pushpin',btn(i18nText('Настроить'),'space-pins-manage','sliders','button-ghost'))}${selection.pinned.length?i18nTemplate`<div class="space-directory-pins" aria-label="Закреплённые пространства">${selection.pinned.map(directoryPinnedCard).join('')}</div>`:directoryQueries.spaces||prefs.filter!=='all'?i18nText('<p class="caption muted">Нет закреплённых по этому запросу.</p>'):i18nTemplate`<button type="button" class="space-directory-pin-empty" data-action="space-pins-manage">${icon('pushpin')}<span>Закрепите важные пространства<small>Они будут под рукой вверху списка</small></span>${icon('plus')}</button>`}</section>`:''}${sections||`<div class="space-directory-empty">${icon('layers')}<h3>${selection.pinned.length?i18nText('Все выбранные пространства закреплены выше'):directoryQueries.spaces||prefs.filter!=='all'?i18nText('Ничего не найдено'):i18nText('Пока нет пространств')}</h3>${directoryQueries.spaces||prefs.filter!=='all'?btn(i18nText('Сбросить поиск и фильтр'),'space-directory-reset','close','button-ghost'):personal&&!spaces.length?btn(i18nText('Создать пространство'),'new-space','plus','button-ghost'):''}</div>`}${personal?createSpaceButton():''}</div>`;
}
async function saveSpaceDirectory(changes){
 const previous=state.settings.spaceDirectory;
 state.settings.spaceDirectory={...directoryPreferences(),...changes};
 try{await persist();}catch(error){if(previous===undefined)delete state.settings.spaceDirectory;else state.settings.spaceDirectory=previous;throw error;}
 closeSheet();render();
}
async function toggleSpacePin(id){
 if(!canManageSpaceDirectory()||!state.spaces.some(s=>s.id===id))return;
 const ids=directoryPreferences().pinnedIds,exists=ids.includes(id);
 await saveSpaceDirectory({pinnedIds:exists?ids.filter(x=>x!==id):[...ids,id]});toast(exists?i18nText('Пространство откреплено'):i18nText('Пространство закреплено'));
}
function manageSpacePins(){
 if(!canManageSpaceDirectory())return;
 const pinned=directoryPreferences().pinnedIds,context=ui.section==='chats'?viewingContext():'all',spaces=contextSpaces(state.spaces,context);
 showSheet(i18nText('Закреплённые пространства'),i18nTemplate`<form id="space-pins-form" class="stack" data-context="${esc(context)}"><p class="caption muted">Выберите пространства для быстрого перехода. Закрепления общие для Чатов и вашего профиля.</p><div class="dashboard-choice-group">${spaces.map(space=>`<label class="dashboard-choice"><span class="dashboard-choice-art">${spaceMark(space)}</span><span class="grow"><strong>${esc(space.name)}</strong><small>${esc(membershipLabel(space))}</small></span><input type="checkbox" name="pinned" value="${esc(space.id)}" ${pinned.includes(space.id)?'checked':''}></label>`).join('')||i18nText('<p class="caption muted mt">Сначала создайте пространство.</p>')}</div><p class="form-error" role="alert"></p><button class="button button-primary button-block" type="submit">Сохранить</button></form>`);
}
function spaceDirectoryFilterMenu(){
 const prefs=directoryPreferences();
 showPopover(i18nText('Показывать'),card([['all',i18nText('Все пространства'),'layers'],['owned',i18nText('Мои'),'star'],['member',i18nText('Участвую'),'users']].map(([id,label,name])=>row(label,'','space-directory-filter',name,{id},prefs.filter===id?icon('check'):icon('arrow','chevron'))).join(''),'card-tight'));
}
function spaceDirectorySortMenu(){
 const prefs=directoryPreferences();
 showPopover(i18nText('Сортировка'),card(['name','name-desc','activity'].map(id=>row(directorySortLabel(id),'','space-directory-sort','list',{id},prefs.sort===id?icon('check'):icon('arrow','chevron'))).join(''),'card-tight'));
}
const {view:dashboardOverview,customize:dashboardCustomize,savePreferences:saveDashboardPreferences,openShortcut:dashboardOpenShortcut}=createDashboard({
 getState:()=>state,getChats:()=>chatItems(true),getDashboardChats:()=>dashboardChats(),getCatalog:()=>toolsUI.catalog(),assets:()=>assetsUI.view(),spaceMark,
 openChat:data=>actions.chat({dataset:data}),openAssistant:data=>assistantDirectory.actions['helper-open']({dataset:data}),
 openDashboardChat:id=>actions['dashboard-chat']({dataset:{id}}),openSpace:id=>actions.space({dataset:{id}}),
 openList:id=>savedUI.actions['saved-list']({dataset:{id}}),openTool:data=>toolsUI.actions['tool-detail']({dataset:data}),
 esc,icon,ibtn,avatar,conversationMark,title,persist,go,showSheet,closeSheet,render,toast
});

function renderSaved(){return `<main class="page saved-page">${sectionHeader(i18nText('Сохранённое'),ibtn('back',i18nText('Назад'),'app-back'))}<section class="content saved-content">${savedUI.view()}</section></main>`;}
function renderAssistantSettings(){return `<main class="page">${sectionHeader(i18nText('Помощь'),ibtn('back',i18nText('Назад'),'app-back'))}<section class="content">${assistantDirectory.view({type:'profile',id:state.profile.id})}</section></main>`;}
function renderHome() {
 const market=ui.homeTab==='tools';
 const content=market?toolsUI.view({kind:ui.toolKind,mine:ui.toolsMine}):dashboardOverview();
 return `<main class="page dashboard-page${market?'':' dashboard-home'}">${sectionHeader(market?i18nText('Расширения'):i18nText('Главная'),headerMenuButton(market?i18nText('Меню расширений'):i18nText('Меню главной')),'','','',market?ibtn('back',i18nText('На главную'),'dashboard-home'):'')}<section class="hub-surface content${market?' dashboard-market-content':''}" id="dashboard-content">${content}</section>${floatingAction(i18nText('Создать'),'create-chat')}</main>`;
}
function sourceAudienceOptions(spaceId){
 const space=state.spaces.find(s=>s.id===spaceId);
 if(space)return space.visibility==='public'?[['public',i18nText('Всем')],['members',i18nText('Участникам пространства')]]:[['members',i18nText('Участникам пространства')]];
 return state.settings.publicProfile===false?[['private',i18nText('Только мне')]]:[['public',i18nText('Всем')],['private',i18nText('Только мне')]];
}
function capturePublicationDraft(form){
 const draft=ui.publicationDraft;if(!draft||!form)return;
 const values=Object.fromEntries(new FormData(form));
 draft.fields={...draft.fields,...values};draft.spaceId=form.dataset.space;draft.format=form.dataset.format;draft.listStyle=form.dataset.listStyle;
 draft.audience=values.audience;draft.allowRecommendations=values.allowRecommendations==='on';
 if(form.querySelector('.collection-fields-list')){
  const fields=new FormData(form);draft.collection=fields.getAll('collectionTitle').map((title,i)=>({title,meta:fields.getAll('collectionMeta')[i]||'',detail:fields.getAll('collectionDetail')[i]||''}));
 }
}
function newPost(spaceId='',format='record'){
 const space=state.spaces.find(s=>s.id===spaceId);
 if(spaceId&&!canPublishSpace(space)){toast(i18nText('Публиковать от лица пространства могут его администраторы'));return;}
 const audience=sourceAudienceOptions(spaceId)[0][0];
 ui.publicationDraft={spaceId,format:format==='thought'?'record':format,fields:{presentation:format==='thought'?'quote':'plain'},images:[],listStyle:'checks',audience,allowRecommendations:audience==='public'};
 renderPostComposer();
}
function newShort(spaceId=''){newPost(spaceId);}
function composeShort(format){newPost(ui.shortComposeSpace||'',format);}
function collectionItemFields(item={}){return i18nTemplate`<fieldset class="collection-item-fields"><legend>Элемент подборки</legend><label>Название<input class="input" name="collectionTitle" value="${esc(item.title||'')}" maxlength="120" required></label><label>Коротко<input class="input" name="collectionMeta" value="${esc(item.meta||'')}" maxlength="240"></label><label>Подробности<textarea class="input" name="collectionDetail" rows="3" maxlength="3000" required>${esc(item.detail||'')}</textarea></label>${btn(i18nText('Убрать элемент'),'short-remove-item','close','button-ghost')}</fieldset>`;}
function publicationImages(draft){return draft.images.map((src,i)=>i18nTemplate`<div><img src="${esc(src)}" alt="Прикреплённая фотография">${ibtn('close',i18nText('Убрать фотографию'),'publication-remove-image',{index:i})}</div>`).join('');}
function renderPostComposer(){publicationUI.show();}

const shortActions={
 'open-shorts':()=>go('shorts'),'short-exit':exitShorts,
 'shorts-menu':()=>showSheet('Live',card(`${row(i18nText('Создать публикацию'),'','new-short','plus')}${row(i18nText('Обновление Telegram'),'','short-example','sparkle',{format:'update'})}${row(i18nText('На главную'),'','navigate','home',{to:'home'})}`,'card-tight')),
 'short-example':el=>{const target=shortPosts().find(p=>p.short.format===el.dataset.format);if(!target)return;closeSheet();ui.shortActive=target.id;ui.shortSteps[target.id]=0;if(!ui.shortImmersive)enterShorts(target.id);else render(false);},
 'short-author':el=>{const p=byId(el.dataset.id);if(!p)return;const space=p.author?.startsWith('hub:')?state.spaces.find(s=>s.id===p.author.slice(4)):null;if(space){go('space',{space:space.id,spaceTab:'overview'});return;}go('profile',{profile:ownAuthor(p.author)?profileView(p.roleId||'personal'):p.author,guest:!ownAuthor(p.author),tab:'wall'});},
 'perspective-vote':el=>liveController.votePerspective(el),
 'short-collection-item':el=>showPublicationStep(el.dataset.id,Number(el.dataset.step)),
 'open-publication':el=>openPublication(el.dataset.id),'publication-remove-image':el=>{const form=el.closest('form');if(form.dataset.uploading)return;capturePublicationDraft(form);ui.publicationDraft.images.splice(Number(el.dataset.index),1);form.querySelector('#publication-images-preview').innerHTML=publicationImages(ui.publicationDraft);},'new-short':el=>newShort(el.dataset.space||''),'short-compose':el=>composeShort(el.dataset.format),
 'short-add-item':el=>{const list=el.closest('form').querySelector('.collection-fields-list');if(list.children.length>=20){toast(i18nText('До 20 элементов в подборке'));return;}list.insertAdjacentHTML('beforeend',collectionItemFields());list.lastElementChild.querySelector('input').focus();},
 'short-remove-item':el=>el.closest('fieldset').remove(),
 'short-step':el=>showPublicationStep(el.dataset.id,Number(el.dataset.step)||0),
 'serial-read':el=>readSerialChapter(byId(el.dataset.id),Number(el.dataset.step)||0),
  'publication-source':el=>publicationDiscussion.openSource(el.dataset.id),
  'publication-discussion-open':el=>publicationDiscussion.openFull(el.dataset.id),
 'short-share':el=>forwardPublicationPicker(el.dataset.id),'short-read':el=>{const p=byId(el.dataset.id);if(p)readShort(p);},
 'short-menu':el=>showSheet(i18nText('Публикация'),card(`${row(i18nText('Читать целиком'),'','short-read','note',{id:el.dataset.id})}${row(state.bookmarks.includes(el.dataset.id)?i18nText('Убрать из сохранённого'):i18nText('Сохранить публикацию'),'',state.bookmarks.includes(el.dataset.id)?'bookmark-remove':'bookmark','bookmark',{id:el.dataset.id})}${byId(el.dataset.id)?.short.format==='checklist'?row(i18nText('В личный чек-лист'),'','short-save-list','check',{id:el.dataset.id}):row(i18nText('Сохранить фрагмент в заметки'),'','short-save','note',{id:el.dataset.id})}${row(i18nText('Поделиться'),'','short-share','forward',{id:el.dataset.id})}`,'card-tight')),
 'short-choice':async el=>{const p=byId(el.dataset.id);if(p?.short.format!=='poll')return;const step=Number(el.dataset.step??shortStep(p)),choice=Number(el.dataset.choice);if(!p.short.slides[step].choices?.[choice])return;const prior=p.short.answers?.[step];if(p.short.format==='poll'&&prior!==choice){if(prior!==undefined)p.short.slides[step].choices[prior].votes=Math.max(0,(p.short.slides[step].choices[prior].votes||0)-1);else p.short.votes=(p.short.votes||0)+1;p.short.slides[step].choices[choice].votes=(p.short.slides[step].choices[choice].votes||0)+1;}(p.short.answers||={})[step]=choice;if(ui.section==='shorts')updateShort(p.id);else refreshPost(p);await persist();},
 'short-save-list':async el=>{const p=byId(el.dataset.id),lists=state.settings.organizer.checklists;const old=lists.find(l=>l.sourceShort===p.id);if(old){toast(i18nText('Список уже в Сохранённом'));return;}lists.unshift({id:uid(),title:p.short.title,collectionId:'',sourceShort:p.id,items:p.short.slides[0].items.map((text,i)=>({text,done:false}))});updateShort(p.id);await persist();toast(i18nText('Список в Сохранённом'));},
 'short-save':async el=>{const p=byId(el.dataset.id),step=shortStep(p),slide=p.short.slides[step],old=state.notes.find(n=>n.sourceShort===p.id&&n.sourceStep===step);if(old){noteSheet(old.id);return;}
  const text=[p.event?[formatEventDate(p.event.date),p.event.timeZone,p.event.location].filter(Boolean).join(' · '):'',slide.body,slide.argument,slide.quote,...(slide.sections||[]).map(section=>section.title+'\n'+section.text),...(slide.items||[]),...(slide.dialogue||[]).map(([name,text])=>name+': '+text),...(slide.views||[]).map(v=>[v.title,v.summary,v.argument,v.example].filter(Boolean).join('\n\n')),...(slide.points||slide.steps||slide.books||[]).map(x=>[x.label||x.number||x.title,x.text||x.meta].filter(Boolean).join(': ')),slide.choices?.[p.short.answers?.[step]]?.response].filter(Boolean).join('\n\n');
  state.notes.unshift({id:uid(),roleId:'personal',title:slide.title,text:text+'\n\n'+p.short.title+'\n'+shortUrl(p.id),updated:i18nText('Только что'),collectionId:'',sourceShort:p.id,sourceStep:step});closeSheet();updateShort(p.id);await persist();toast(i18nText('Мысль сохранена в заметки'));},
};
function renderSettings() {
 const identity=selectedIdentity(),p=identity.profile,access=profileAccess(identityPreferences(identity.roleId),identityContexts()),audience={everyone:i18nText('Все'),contacts:i18nText('Мои контакты'),nobody:i18nText('Никто')}[access.audience];
 return i18nTemplate`<main class="page identity-settings-page">${sectionHeader(i18nText('Настройки'))}<div class="content stack-lg settings-content"><div class="settings-identity"><button type="button" data-action="settings-identity-picker" aria-label="Выбрать профиль для настройки">${avatar(p)}<span class="grow"><strong>${esc(p.name)}</strong><small>${esc(identityDescription(p))}</small><span class="profile-kind-chip">${identity.kind==='main'?i18nText('Основной профиль'):i18nText('Субпрофиль')}</span></span>${icon('down')}</button></div><section class="identity-settings-section">${row(i18nText('Редактировать профиль'),i18nText('Имя, фото и описание'),'edit-profile','edit')}${row(i18nText('Приватность и доступ'),audience,'privacy','lock')}</section></div></main>`;
}
function createHub(s) {
  const hub=structuredClone(hubKits._default);
  hub.folders=[{id:'general',name:i18nText('Общие'),parentId:'',chatIds:s.chats.map(c=>c.id)}];
  return hub;
}
const currentSpace = () => state.spaces.find(s=>s.id===ui.space);
function refreshSpaceAppearance() {
 const logos={'assets/brand-north.svg':'assets/brand-north-v2.svg','assets/brand-journal.svg':'assets/brand-journal-v2.svg'};
 for(const space of state.spaces){
  if(logos[space.logo])space.logo=logos[space.logo];
  if(space.id==='design'&&space.name==='Telegram'&&space.hub&&!space.hub.telegramPaletteRevision){
   if(space.hub.appearance?.palette==='lavender')space.hub.appearance.palette='ice';
   space.hub.telegramPaletteRevision=1;
  }
  if(space.id!=='personal'||space.name!=='Lina Studio'||!space.hub||space.hub.studioPaletteRevision)continue;
  if(space.hub.appearance?.palette==='sand')space.hub.appearance.palette='turquoise';
  space.hub.studioPaletteRevision=1;
 }
}
function appearanceDefaults(s) {
  const palette={design:'ice',travel:'ice',personal:'turquoise','astra-team':'ocean','north-team':'lavender','creator-blog':'lavender'}[s.id]||(s.color==='blue'?'ice':s.color==='pink'?'dawn':'lavender');
  return {palette,mode:'gradient',cover:s.hub?.cover||'assets/cover.jpg',position:50};
}
function hubAppearance(s) {
  const stored=ui.appearanceDraft?.spaceId===s.id?ui.appearanceDraft:s.hub?.appearance||{},a={...appearanceDefaults(s),...stored};
  if(!hubPalettes[a.palette])a.palette='lavender';
  if(!['pattern','gradient','solid'].includes(a.mode))a.mode='gradient';
  if(!/^(?:assets\/|\/uploads\/)[\w./-]+$/.test(a.cover||''))a.cover='assets/cover.jpg';
  a.position=Math.min(100,Math.max(0,Number(a.position)||0));
  return a;
}
function spaceBackdrop(s){const a=hubAppearance(s),p=hubPalettes[a.palette],i=state.settings.theme==='dark'?1:0,ground=i?'#101214':'#f4f3f0';return a.mode==='solid'?ground:`linear-gradient(180deg,color-mix(in srgb,${p.accent[i]} 5%,${ground}),${ground} 85%)`;}
function applyHubTheme(s) {
 for(const target of [app,overlays]){for(const key of hubTokenNames)target.style.removeProperty(key);delete target.dataset.hubPalette;}
 if(!s)return;
 const a=hubAppearance(s),p=hubPalettes[a.palette],i=state.settings.theme==='dark'?1:0;
 const ground=i?'#101214':'#f4f3f0';
 const tokens={'--bg':ground,'--surface':i?'#1b1e22':'#ffffff','--surface-raised':i?'#282c31':'#e9e8e4','--glass':i?'rgba(29,32,36,.94)':'rgba(255,255,255,.96)','--accent':p.accent[i],'--accent-strong':p.strong[i],'--accent-soft':`color-mix(in srgb,${p.accent[i]} 13%,transparent)`,'--line':i?'rgba(232,236,240,.1)':'rgba(43,49,55,.12)','--hub-backdrop':spaceBackdrop(s),'--hub-ink':i?'#dfe3e6':'#30363b'};
 for(const target of [app,overlays]){target.dataset.hubPalette=a.palette;for(const [key,value]of Object.entries(tokens))target.style.setProperty(key,value);}
 document.querySelector('meta[name="theme-color"]').content=ground;
 try{telegram?.setHeaderColor(ground);telegram?.setBackgroundColor(ground);telegram?.setBottomBarColor(ground);}catch{}
}

const hubCover=a=>a.mode==='pattern'?'<div class="hub-vector" aria-hidden="true"></div>':'';
function appearanceEditor() {
 const s=currentSpace();if(!canPublishSpace(s))return;
 applyHubTheme(s);
 if(ui.appearanceDraft?.spaceId!==s.id)ui.appearanceDraft={spaceId:s.id,...hubAppearance(s)};
 const a=ui.appearanceDraft,i=state.settings.theme==='dark'?1:0,focusAction=document.activeElement?.dataset.action;
 showSheet(i18nText('Оформление пространства'),i18nTemplate`<form class="stack" id="hub-appearance-form"><div class="theme-preview" aria-label="Предпросмотр оформления"><div class="hub-header" data-backdrop="${a.mode}">${hubCover(a)}<div class="hub-header-body"><div class="hub-identity">${spaceMark(s)}<div class="grow"><h3>${esc(s.name)}</h3><small>${esc(s.description)}</small></div></div></div></div><div class="hub-surface"><div class="row">${badge('chat')}<div><h3>Одна тема пространства</h3><small class="muted">Карточка, разделы и чаты используют эту палитру</small></div></div></div></div><div><h3>Палитра</h3><div class="palette-grid mt" role="group" aria-label="Палитра пространства">${Object.entries(hubPalettes).map(([id,p])=>`<button type="button" class="palette-choice" data-action="hub-palette" data-palette="${id}" aria-pressed="${a.palette===id}"><span class="palette-swatch" style="background:${p.gradient[i]}" aria-hidden="true">${a.palette===id?icon('check'):''}</span><span>${p.label}</span></button>`).join('')}</div></div><div><h3>Фон шапки</h3><div class="segments mt" role="group" aria-label="Фон шапки">${[['gradient',i18nText('Градиент')],['pattern',i18nText('Узор')],['solid',i18nText('Цвет')]].map(([id,label])=>`<button type="button" data-action="hub-backdrop" data-mode="${id}" aria-pressed="${a.mode===id}">${label}</button>`).join('')}</div></div><p class="form-error" role="alert"></p><button class="button button-primary button-block" type="submit">Сохранить оформление</button></form>`);
 if(['hub-palette','hub-backdrop'].includes(focusAction))overlays.querySelector(`[data-action="${focusAction}"][aria-pressed=true]`)?.focus({preventScroll:true});
}
const spacePersona = s => roles().find(r=>r.id===(s.roleId||'personal'))?.profile||activeProfile();
const hubMembers = s => state.contacts.filter(p=>contactInSpace(p,s.id));
const roomItems = s => chatItems(true).filter(c=>!c.demoHidden&&c.spaceId===s.id&&c.kind!=='direct'&&canReadConversation(state,c));
const materialIcon = m => ({document:'file',checklist:'check',image:'image',link:'link'}[m.kind]||'file');
function hubTabs(s) {
  const entries=[['overview',i18nText('Обзор'),'home'],['feed',i18nText('Лента'),'note'],['files',i18nText('Материалы'),'folder'],['about',i18nText('Инфо'),'info']];
  const selected=['chats','members'].includes(ui.spaceTab)?'overview':ui.spaceTab;
  return i18nTemplate`<div class="tabs hub-tabs hub-tabs-friendly" role="tablist" aria-label="Разделы пространства">${entries.map(([id,label,name])=>`<button class="tab" role="tab" aria-selected="${ui.section!=='chat'&&selected===id}" data-action="space-tab" data-tab="${id}">${icon(name)}<span>${label}</span></button>`).join('')}</div>`;
}
async function joinSpace(id,trigger){
 const s=state.spaces.find(s=>s.id===id);if(!s||['owner','admin','member'].includes(s.membership))return;
 const before={membership:s.membership,role:s.role,requests:state.settings.spaceJoinRequests?state.settings.spaceJoinRequests.slice():undefined};
 if(trigger?.disabled)return;if(trigger)trigger.disabled=true;
 if(s.visibility==='public'){s.membership='member';s.role=i18nText('Участник');}
 else state.settings.spaceJoinRequests=[...new Set([...(state.settings.spaceJoinRequests||[]),id])];
 try{await persist();render();toast(s.visibility==='public'?i18nText('Вы вступили в пространство'):i18nText('Заявка на вступление отправлена'));}
 catch(error){if(before.membership===undefined)delete s.membership;else s.membership=before.membership;if(before.role===undefined)delete s.role;else s.role=before.role;if(before.requests===undefined)delete state.settings.spaceJoinRequests;else state.settings.spaceJoinRequests=before.requests;throw error;}
 finally{if(trigger?.isConnected)trigger.disabled=false;}
}
function hubSpaceActions(s,{contact,assistant}) {
 const owner=s.membership==='owner',member=isSpaceMember(s),requested=state.settings.spaceJoinRequests?.includes(s.id);
 const communications=[contact?i18nTemplate`<button type="button" class="hub-space-contact" data-action="hub-contact" data-id="${esc(s.id)}" aria-label="Написать администратору пространства">${icon('chat')}<span><strong>Написать</strong><small>Администратору</small></span></button>`:'',assistant?i18nTemplate`<button type="button" class="hub-space-contact" data-action="helper-open" data-context="space" data-target="${esc(s.id)}" aria-label="Спросить ассистента по материалам пространства">${icon('bot')}<span><strong>Ассистент</strong><small>По материалам</small></span></button>`:''].filter(Boolean);
 let subscription;
 if(owner)subscription='';
 else if(member)subscription=i18nTemplate`<button type="button" class="hub-space-control hub-space-subscription is-subscribed" data-action="hub-subscription-menu" data-id="${esc(s.id)}" aria-haspopup="menu">${icon('check')}<span>Вы участник</span>${icon('down')}</button>`;
 else if(requested)subscription=i18nTemplate`<button type="button" class="hub-space-control hub-space-subscription" disabled>${icon('clock')}<span>Заявка отправлена</span></button>`;
 else subscription=`<button type="button" class="hub-space-control hub-space-subscription is-primary" data-action="space-join" data-id="${esc(s.id)}">${icon(s.visibility==='public'?'plus':'lock')}<span>${s.visibility==='public'?i18nText('Вступить'):i18nText('Запросить доступ')}</span></button>`;
 return i18nTemplate`<div class="hub-space-actions${owner?' is-owner':''}${communications.length===1?' has-one-contact':''}${!communications.length?' has-no-contact':''}">${communications.length?`<div class="hub-space-communication">${communications.join('')}</div>`:''}<div class="hub-space-utilities">${subscription}<button type="button" class="hub-space-control hub-space-share" data-action="share-space" aria-label="Поделиться пространством" title="Поделиться">${icon('share')}</button></div></div>`;
}
function hubHeader(s) {
 const a=hubAppearance(s),details=s.hub.details||{},contact=s.headerActions?.contact===false?null:details.contactId,member=isSpaceMember(s),assistant=member&&s.headerActions?.assistant!==false;
 const role=({owner:i18nText('Владелец'),admin:i18nText('Администратор'),member:i18nText('Участник')})[s.membership],persona=spacePersona(s),subprofile=s.roleId&&s.roleId!=='personal';
 return i18nTemplate`<header class="hub-header hub-header-friendly" data-backdrop="${a.mode}">${hubCover(a)}<div class="hub-header-body"><div class="hub-identity">${spaceMark(s,giftsUI.status(s.id,{type:'space',placement:'avatar'}))}<div class="grow"><div class="hub-heading-row"><h1>${esc(s.name)}${giftsUI.status(s.id,{type:'space'})}</h1>${ibtn('more',i18nText('Меню пространства'),'hub-menu',{},'glass')}</div><p>${esc(s.description)}</p><div class="hub-identity-meta">${subprofile?i18nTemplate`<button type="button" class="hub-persona-button" data-action="participation-preview" data-id="${esc(s.roleId)}" title="${esc(persona.occupation||'')}">${icon('user')}<span>Субпрофиль: <strong>${esc(persona.name)}</strong></span></button>`:''}${role?i18nTemplate`<span class="hub-own-role" aria-label="Ваша роль: ${esc(role)}">${subprofile?'':i18nText('<span>Ваша роль:</span>')}<strong class="hub-role${subprofile?' member-role':''}" data-role="${esc(s.membership)}">${esc(role)}</strong></span>`:''}<button type="button" class="hub-members-button" data-action="space-tab" data-tab="members" aria-label="Участники: ${esc(s.members)}" title="Участники" aria-pressed="${ui.spaceTab==='members'}">${icon('users')}<span>${esc(s.members)}</span></button></div>${giftsUI.collectionPreview(s)}</div></div>${hubSpaceActions(s,{contact,assistant})}</div></header><div class="section-tab-surface hub-tab-surface hub-friendly-tab-surface">${hubTabs(s)}</div>`;
}

function hubRoomRow(c) {
 const followed=followsConversation(state,c);
 return `<button class="list-row hub-room-row" data-kind="${esc(c.kind)}" data-action="chat" data-id="${esc(c.id)}">${conversationMark(c)}<span class="grow"><h3 class="truncate">${esc(c.name)}</h3><div class="caption muted truncate">${c.kind==='group'&&c.last?.sender?esc(c.last.own?i18nText('Вы: '):c.last.sender.split(' ')[0]+': '):''}${esc(c.last?.text||i18nText('Нет сообщений'))}</div></span>${followed&&c.unread?`<span class="unread">${c.unread}</span>`:icon('arrow','chevron')}</button>`;
}
function materialRows(s, items) {
  return items.map(m=>row(m.title,m.kind==='checklist'?i18nTemplate`${(m.items||[]).length} пунктов`:m.kind==='document'?i18nText('Документ'):m.kind==='image'?i18nText('Фотография'):i18nText('Ссылка'),'hub-material',materialIcon(m),{id:m.id})).join('');
}
function initializeEventPosts(){
 for(const space of state.spaces){
  if(!space.hub||space.hub.eventContentMigrated)continue;
  for(const event of (space.hub.events||[]).filter(e=>!e.demoHidden)){
   const id='event-'+space.id+'-'+event.id;if(space.hub.posts.some(p=>p.id===id))continue;
   const cover=event.cover||space.hub.cover||'assets/shorts/worlds.webp';
   space.hub.posts.push({id,spaceId:space.id,author:'hub:'+space.id,roleId:space.roleId||'personal',time:i18nText('Событие'),text:[event.title,event.description].filter(Boolean).join('\n\n'),images:[cover],likes:0,comments:[],event:{date:event.date,location:event.location,description:event.description||'',attending:!!event.attending,timeZone:event.timeZone||''},short:{format:'event',inShorts:false,type:i18nText('Мероприятие'),title:event.title,cover,slides:[{label:i18nText('Мероприятие'),title:event.title,body:event.description||''}],order:10000}});
  }
  space.hub.eventContentMigrated=true;
 }
}
function spaceEvents(space){return (space.hub?.posts||[]).filter(p=>!p.demoHidden&&p.event&&p.short?.format==='event').map(post=>({...post.event,id:post.id,title:post.short.title,post})).sort((a,b)=>{const now=Date.now(),pastA=new Date(a.date).getTime()<now,pastB=new Date(b.date).getTime()<now;return Number(pastA)-Number(pastB)||String(a.date).localeCompare(String(b.date));});}
function eventDetails(post){
 const event=post.event;if(!event)return '';
 let url='';try{const parsed=new URL(event.location);if(['https:','http:'].includes(parsed.protocol))url=parsed.href;}catch{}
 return `<div class="event-details"><div>${icon('calendar')}<time datetime="${esc(event.date)}">${esc(formatEventDate(event.date))}</time></div>${event.timeZone?`<small class="event-timezone">${esc(event.timeZone)}</small>`:''}<div>${icon('pin')}<span>${url?i18nTemplate`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">Подключиться онлайн</a>`:esc(event.location)}</span></div><button class="button button-ghost event-rsvp" data-action="hub-rsvp" data-id="${esc(post.id)}" aria-pressed="${!!event.attending}">${icon(event.attending?'check':'plus')}${event.attending?i18nText('Вы участвуете'):i18nText('Участвовать')}</button></div>`;
}
function formatEventDate(value) {
  const date=new Date(value);
  return Number.isNaN(date.getTime())?value:date.toLocaleString(i18nLocale,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
}
function hubRoomGroups(s,selection) {
  return spaceRoomGroups(selection.items,s.hub.folders).filter(group=>group.items.length).map(({folder,items})=>{
    const open=!folder.collapsed||!!ui.roomSearch,target='hub-folder-'+folder.id;
    return `<section class="card folder-group"><div class="row"><button class="folder-heading grow" data-action="hub-toggle-folder" data-id="${esc(folder.id)}" aria-expanded="${open}" aria-controls="${esc(target)}"><h3>${esc(folder.name)}</h3>${folder.private?icon('lock'):''}${icon(open?'down':'arrow','chevron')}</button>${ibtn('more',i18nText('Меню раздела ')+folder.name,'hub-folder-menu',{id:folder.id})}</div><div id="${esc(target)}">${open?items.map(hubRoomRow).join(''):''}</div></section>`;
  }).join('');
}
function hubRoomSectionItems(s) {
 const rooms=roomItems(s),folders=s.hub.folders;
 const roots=spaceRoomGroups(rooms,folders).filter(group=>group.items.length).map(group=>group.folder);
 const entries=[{id:'all',name:i18nText('Все')},...roots.map(f=>({id:f.id,name:f.name}))];
 if(selectSpaceRooms(rooms,folders,{folderId:'__unfiled'}).items.length&&folders.length)entries.push({id:'__unfiled',name:i18nText('Без раздела')});
 return entries;
}
function hubRoomSections(s) {
 const selected=selectSpaceRooms(roomItems(s),s.hub.folders,{folderId:ui.spaceRoomSection}).folderId;
 return i18nTemplate`<div class="filter-strip space-room-chips" role="group" aria-label="Разделы чатов">${hubRoomSectionItems(s).map(entry=>`<button type="button" class="pill" data-action="hub-room-section" data-id="${esc(entry.id)}" aria-pressed="${selected===entry.id}">${esc(entry.name)}</button>`).join('')}</div>`;
}

function hubRoomResults(s) {
 const selection=selectSpaceRooms(roomItems(s),s.hub.folders,{folderId:ui.spaceRoomSection,query:ui.roomSearch,unread:ui.spaceRoomUnread});
 if(!selection.items.length&&ui.roomSearch)return empty(i18nText('Чаты не найдены'),i18nText('Попробуйте другое название или раздел.'),'search');
 if(!selection.items.length&&ui.spaceRoomUnread)return empty(i18nText('Нет непрочитанных'),i18nText('В этом разделе все сообщения прочитаны.'),'check');
 if(state.settings.spaceChatView==='recent')return selection.items.length?card(selection.items.map(hubRoomRow).join(''),'space-recent-rooms card-tight'):empty(i18nText('Пока нет чатов'),i18nText('Добавьте первый чат в этот раздел.'),'chat');
 const tree=selection.folderId==='__unfiled'?'':hubRoomGroups(s,selection);
 const other=selection.unfiled.length?card(selection.unfiled.map(hubRoomRow).join(''),'space-recent-rooms card-tight'):'';
 return other+tree||empty(i18nText('Пока нет чатов'),i18nText('Создайте раздел или добавьте первый чат.'),'chat');
}
function hubRooms(s) {
 const grouped=state.settings.spaceChatView!=='recent';
 return i18nTemplate`<div class="stack space-rooms-friendly"><div class="space-room-tools"><label class="search-field">${icon('search')}<input id="hub-search" type="search" value="${esc(ui.roomSearch)}" placeholder="Поиск чатов" aria-label="Поиск в чатах пространства"></label>${ibtn(grouped?'layers':'list',grouped?i18nText('Вид чатов: по разделам'):i18nText('Вид чатов: последние'),'hub-room-view-menu',{},'glass')}<button type="button" class="icon-button glass" data-action="hub-room-filters" aria-label="Фильтры чатов пространства" aria-pressed="${!!ui.spaceRoomUnread||ui.spaceRoomSection!=='all'}">${icon('sliders')}</button></div>${hubRoomSections(s)}<div id="hub-room-results" class="stack">${hubRoomResults(s)}</div>${canPublishSpace(s)?i18nTemplate`<button type="button" class="floating-action space-room-fab" data-action="hub-room-create" aria-label="Создать чат, тему или раздел">${icon('plus')}</button>`:''}</div>`;
}

function hubFiles(s){
 const category=['all','document','checklist','media','link'].includes(ui.materialCategory)?ui.materialCategory:'all',items=s.hub.materials.filter(m=>!m.demoHidden);
 const images=[...new Set([...s.hub.gallery,...items.filter(m=>m.kind==='image').map(m=>m.src||m.content)].filter(src=>/^(?:assets\/|\/?uploads\/)[\w./-]+$/.test(src||'')))];
 const media=images.length?`<div class="media-grid">${images.map(src=>i18nTemplate`<button data-action="photo" data-src="${esc(src)}"><img src="${esc(src)}" alt="Медиа пространства" loading="lazy"></button>`).join('')}</div>`:'';
 const groups=[['document',i18nText('Документы'),'file'],['checklist',i18nText('Чек-листы'),'check'],['media',i18nText('Медиа'),'image'],['link',i18nText('Ссылки'),'link']].map(([id,label,mark])=>({id,label,mark,body:id==='media'?media:materialRows(s,items.filter(m=>m.kind===id))}));
 const visible=groups.filter(group=>(category==='all'||category===group.id)&&group.body);
 const body=visible.map(group=>`<section class="space-material-group">${category==='all'?`<h3>${group.label}</h3>`:''}${card(group.body,'space-material-list')}</section>`).join('')||empty(category==='all'?i18nText('Пока нет материалов'):i18nText('В этом разделе пока пусто'),i18nText('Добавленные материалы появятся здесь.'),groups.find(group=>group.id===category)?.mark||'file');
 return i18nTemplate`<div class="stack space-materials">${title(i18nText('Материалы'),canPublishSpace(s)?'hub-new-material':'',canPublishSpace(s)?i18nText('Добавить'):'')}<div class="filter-strip" role="group" aria-label="Тип материалов">${[['all',i18nText('Все')],...groups.map(group=>[group.id,group.label])].map(([id,label])=>`<button class="pill" data-action="hub-material-category" data-id="${id}" aria-pressed="${category===id}">${label}</button>`).join('')}</div>${body}</div>`;
}

function hubPoll(poll) {
  const total=poll.options.reduce((n,o)=>n+o.votes,0);
  return card(i18nTemplate`<small class="accent">Опрос</small><h3 class="mt-sm">${esc(poll.question)}</h3><div class="stack mt">${poll.options.map((o,i)=>`<button class="poll-option" data-action="hub-vote" data-id="${esc(poll.id)}" data-option="${i}" aria-pressed="${poll.selected===i}"><span class="poll-fill" style="width:${total?o.votes/total*100:0}%"></span><span>${esc(o.text)}</span><small>${total?Math.round(o.votes/total*100):0}%</small></button>`).join('')}</div><small class="muted mt">${total} голосов</small>`);
}
function memberRole(s,p){
 if(p.id===state.profile.id)return s.membership==='owner'?i18nText('Владелец'):s.membership==='admin'?i18nText('Администратор'):i18nText('Участник');
 const membership=p.memberships?.find(m=>m.spaceId===s.id),role=membership?.accessRole||membership?.role;
 return [i18nText('Владелец'),i18nText('Администратор'),i18nText('Участник')].includes(role)?role:i18nText('Участник');
}
function hubMemberList(s){
 const people=[...(isSpaceMember(s)?[{...spacePersona(s),id:state.profile.id,self:true}]:[]),...hubMembers(s)];
 const found=people.filter(p=>(ui.memberRole==='all'||memberRole(s,p)===ui.memberRole)&&(p.name+' '+(p.occupation||'')).toLowerCase().includes(ui.memberSearch.toLowerCase()));
 return found.map(p=>`<button class="list-row ${p.self?'participant-self':''}" data-action="${p.self?'participation-preview':'visitor'}" data-id="${esc(p.self?s.roleId||'personal':p.id)}">${avatar(p,'',p.status===i18nText('онлайн'))}<span class="grow"><h3>${esc(p.name)}${p.self?`<span class="participant-identity-label">${s.roleId&&s.roleId!=='personal'?i18nText('Вы · субпрофиль'):i18nText('Вы')}</span>`:''}</h3><small class="muted">${esc(p.occupation||'')}</small></span><span class="member-role" data-role="${memberRole(s,p)===i18nText('Владелец')?'owner':memberRole(s,p)===i18nText('Администратор')?'admin':'member'}">${esc(memberRole(s,p))}</span></button>`).join('')||empty(i18nText('Никого не найдено'),i18nText('Попробуйте другое имя или роль.'),'users');
}
function hubParticipants(s){
 const assigned=[...new Set([...(isSpaceMember(s)?[{...spacePersona(s),id:state.profile.id}]:[]),...hubMembers(s)].map(p=>memberRole(s,p)))];
 return i18nTemplate`<div class="stack"><label class="search-field">${icon('search')}<input type="search" id="member-search" value="${esc(ui.memberSearch)}" placeholder="Поиск участников" aria-label="Поиск участников"></label><div class="filter-strip" aria-label="Роли участников">${['all',...assigned].map(role=>`<button class="pill" data-action="member-role" data-id="${esc(role)}" aria-pressed="${ui.memberRole===role}">${role==='all'?i18nText('Все роли'):esc(role)}</button>`).join('')}</div><div class="participant-list" id="member-results">${hubMemberList(s)}</div></div>`;
}
const hubBlockLabels={about:i18nText('Описание'),information:i18nText('Информация'),links:i18nText('Ссылки')};
function hubBlockMenu(s,block){return canPublishSpace(s)?ibtn('more',i18nText('Меню блока: ')+hubBlockLabels[block],'hub-block-menu',{block},'glass'):'';}
function hubAbout(s){
 const details=s.hub.details||{},facts=(details.facts||[]).filter(f=>f.value?.trim()),hidden=details.hiddenBlocks||[];
 const heading=(label,block)=>`<div class="row between space-block-heading"><h2>${label}</h2>${hubBlockMenu(s,block)}</div>`;
 const links=(details.links||[]).map(link=>{
  let url;try{url=new URL(link.url);if(!['https:','http:'].includes(url.protocol))return '';}catch{return '';}
  return `<a class="list-row" href="${esc(url.href)}" target="_blank" rel="noopener noreferrer">${badge(link.icon||'globe')}<span class="grow"><h3>${esc(link.title||url.hostname)}</h3><div class="muted">${esc(url.hostname)}</div></span>${icon('external')}</a>`;
 }).join('');
 const description=s.hub.about||s.description;
 return `<div class="stack-lg space-about">${description&&!hidden.includes('about')?card(`${heading(i18nText('О пространстве'),'about')}<p class="text-body muted mt">${esc(terminology(description))}</p>${details.tags?.length?i18nTemplate`<div class="chips mt" aria-label="Сфера деятельности">${details.tags.map(tag=>`<span class="chip">${esc(tag)}</span>`).join('')}</div>`:''}`):''}${facts.length&&!hidden.includes('information')?card(`${heading(i18nText('Информация'),'information')}${facts.map(f=>`<div class="info-row">${icon(f.icon||'info')}<span class="muted">${esc(f.label)}</span><span>${esc(f.value)}</span></div>`).join('')}`):''}${links&&!hidden.includes('links')?card(`${heading(i18nText('Ссылки'),'links')}${links}`):''}</div>`;
}
async function setHubBlock(block,visible){
 const s=currentSpace();if(!canPublishSpace(s)||!Object.hasOwn(hubBlockLabels,block))return;
 const previous=s.hub.details;s.hub.details={...previous,hiddenBlocks:visible?(previous?.hiddenBlocks||[]).filter(id=>id!==block):[...new Set([...(previous?.hiddenBlocks||[]),block])]};
 try{await persist();}catch(error){s.hub.details=previous;throw error;}
 closeSheet();render();
}

function renderSpace() {
  const s=currentSpace();
  if(!s)return `<main class="page">${empty(i18nText('Пространство не найден'),i18nText('Вернитесь к своим пространствам.'),'layers')}</main>`;
  s.hub||=createHub(s);
  const content={overview:()=>`<div class="stack-lg space-overview">${giftsUI.overview(s)}${hubRooms(s)}</div>`,chats:()=>hubRooms(s),files:()=>hubFiles(s),feed:()=>`<div class="stack">${s.hub.polls.filter(p=>!p.demoHidden).map(hubPoll).join('')}${s.hub.posts.filter(p=>!p.demoHidden).map(postCard).join('')||empty(i18nText('На стене пока тихо'),i18nText('Поделитесь новостью с участниками.'),'note')}</div>${canPublishSpace(s)?floatingAction(i18nText('Создать пост'),'hub-post'):''}`,events:()=>`<div class="stack">${title(i18nText('События'),canPublishSpace(s)?'hub-new-event':'',canPublishSpace(s)?i18nText('Создать'):'')}${spaceEvents(s).map(e=>postCard(e.post)).join('')||empty(i18nText('Нет событий'),i18nText('Запланируйте первую встречу.'),'calendar')}</div>`,members:()=>hubParticipants(s),assistants:()=>assistantDirectory.view({type:'space',id:s.id}),about:()=>hubAbout(s)};
  return `<main class="page hub-context">${sectionHeader(i18nText('Пространство'),headerMenuButton(i18nText('Меню Telegram')))}${hubHeader(s)}<div class="hub-surface"><section class="content hub-content">${(content[ui.spaceTab]||content.overview)()}</section></div></main>`;
}

function chatInfo() {
  const item=chatItems(true).find(c=>c.id===ui.chat);
  if(item?.kind==='direct')return {...lookupPerson(item.id),status:state.contacts.find(p=>p.id===item.id)?.status,subtitle:item.space?.name||roleLabel(item.roleId),roleId:item.roleId,kind:'direct'};
  if(item)return {...item,subtitle:item.space?.name||roleLabel(item.roleId)};
  return {id:ui.chat,name:i18nText('Разговор'),subtitle:i18nText('Личный чат'),icon:'chat'};
}
function messageAuthor(s,message) {
  if(message.own)return spacePersona(s);
  return hubMembers(s).find(p=>p.id===message.contactId||p.name.split(' ')[0]===message.sender)||state.contacts.find(p=>p.id===message.contactId)||{name:message.sender||s.name,avatar:'',color:s.color};
}
function channelLinks(message) {
  const links=(message.links||[]).map(link=>{
    const label=`<span>${esc(link.label)}</span>`;
    if(link.chatId)return `<button type="button" class="channel-link" data-action="chat" data-id="${esc(link.chatId)}">${label}${icon('arrow')}</button>`;
    if(/^https?:\/\//i.test(link.url||''))return `<a class="channel-link" href="${esc(link.url)}" target="_blank" rel="noopener noreferrer">${label}${icon('external')}</a>`;
    return '';
  }).join('');
  return links?`<div class="channel-links">${links}</div>`:'';
}
function messageReactions(message,channel=false){
 const choices=[['heart','❤️'],['fire','🔥'],['like','👍']];
 return `<div class="message-reactions">${choices.filter(([key])=>channel||message.reactions?.[key]?.count>0).map(([key,label])=>i18nTemplate`<button class="pill" data-action="message-reaction" data-id="${esc(message.id)}" data-reaction="${key}" aria-label="Реакция ${label}" aria-pressed="${!!message.reactions?.[key]?.selected}">${label}${message.reactions?.[key]?.count||''}</button>`).join('')}</div>`;
}
function initializeChannelReactions(){
 for(const chat of conversationRecords(state).filter(c=>c.kind==='channel')){
  for(const message of state.messages[chat.id]||[]){
   if(message.reactions||!/^scenario-|^example-|^telegram-update-/.test(message.id||''))continue;
   const n=[...message.id].reduce((sum,c)=>sum+c.codePointAt(0),0);
   message.reactions={heart:{count:12+n%47,selected:false},fire:{count:4+n%19,selected:false},like:{count:18+n%63,selected:false}};
  }
 }
}
function roomMessage(s,message,kind,publisher='') {
  const author=messageAuthor(s,message),material=s.hub.materials.find(m=>m.id===message.materialId);
  if(kind==='channel')return `<article class="channel-post" data-message="${esc(message.id)}"><div class="bubble" ${messageTools.attributes(message,conversationKey(),ui.chat)}><strong class="channel-publisher">${esc(publisher||s.name)}</strong>${message.image?i18nTemplate`<button type="button" class="channel-image" data-action="photo" data-src="${esc(message.image)}" aria-label="Открыть изображение к публикации"><img src="${esc(message.image)}" alt="${esc(message.imageAlt||i18nText('Изображение к публикации'))}" loading="lazy" width="600" height="408"></button>`:''}${message.title?`<h2>${esc(message.title)}</h2>`:''}<p>${esc(message.text)}</p>${channelLinks(message)}${message.sourceUrl?`<a class="channel-source" href="${esc(message.sourceUrl)}" target="_blank" rel="noopener noreferrer">${message.excerpt?i18nText('Читать полный анонс'):i18nText('Официальное обновление')} ${icon('external')}</a>`:''}<small>${message.views?`<span class="channel-views">${icon('eye')}${esc(message.views)}</span>`:''}${esc(message.time)}</small>${messageReactions(message,true)}</div></article>`;
  return `<div class="room-message ${message.own?'own':''}" data-message="${esc(message.id)}">${message.own?'':avatar(author,'avatar-sm')}<div class="grow"><div class="bubble ${message.own?'own':''}" ${messageTools.attributes(message,conversationKey(),ui.chat)}>${message.own?'':`<strong class="message-author">${esc(author.name.split(' ')[0])}</strong>`}${message.forwardedFrom?`<span class="forwarded-label">${icon('forward')}${esc(message.forwardedFrom)}</span>`:''}<p>${esc(message.text)}</p>${message.image?i18nTemplate`<button data-action="photo" data-src="${esc(message.image)}"><img class="message-photo" src="${esc(message.image)}" alt="Фото в сообщении"></button>`:''}${material?`<button class="attachment" data-action="hub-material" data-id="${esc(material.id)}">${badge(materialIcon(material))}<span class="grow"><strong>${esc(material.title)}</strong><small>${material.kind==='checklist'?i18nTemplate`${material.items.length} пунктов`:i18nText('Документ')}</small></span>${icon('arrow')}</button>`:''}<small>${esc(message.time)}${message.own?icon('checks'):''}</small></div>${messageReactions(message)}</div></div>`;
}
const chatTopics = () => currentSpace()?.chats.find(c=>c.id===ui.chat)?.topics||conversationRecords(state).find(c=>c.id===ui.chat)?.topics||[];
const conversationKey = () => chatTopics().length&&ui.topic!=='general'?ui.chat+':'+ui.topic:ui.chat;
function topicMark(topic){
 const known={general:['chat','#79b8e7'],planning:['check','#a990e7'],ideas:['compass','#e5b67d']},fallback=['book','calendar','image','chat'];
 const index=[...String(topic.id)].reduce((n,c)=>n+c.codePointAt(0),0),preset=known[topic.id]||[fallback[index%fallback.length],'#83c9ae'];
 const name=topic.icon||preset[0],color=/^#[0-9a-f]{3,8}$/i.test(topic.color||'')?topic.color:preset[1];
 return `<span class="topic-mark" style="--topic-tint:${color}" data-topic-icon="${esc(name)}" aria-hidden="true">${topic.emoji?esc(topic.emoji):icon(name)}</span>`;
}
function conversationHeader(c,s=null,topics=[]) {
  const topic=topics.find(t=>t.id===ui.topic)||topics[0],isRoom=c.kind!=='direct';
  const subtitle=isRoom?conversationLocation(c,s,!!topic):c.status||c.subtitle;
  const identity=c.kind==='direct'?avatar(c,'avatar-sm',false,giftsUI.status(c.id,{interactive:false,placement:'avatar'})):conversationMark(c);
  return `<header class="conversation-header ${isRoom?'room-chat-header':''} ${c.kind==='channel'?'channel-chat-header':''}">${ibtn('back',i18nText('Назад'),'app-back',{},'glass')}<button type="button" class="conversation-person glass" data-action="${isRoom?'room-info':'visitor'}" data-id="${esc(c.id)}">${identity}<span class="grow"><strong${isRoom?'':' class="identity-name"'}>${isRoom?esc(topic?.name||c.name):`<span class="identity-name-text">${esc(c.name)}</span>${giftsUI.status(c.id,{interactive:false})}`}</strong>${subtitle?`<small title="${esc(subtitle)}">${esc(subtitle)}</small>`:''}</span></button><div class="conversation-actions glass">${isRoom?'':ibtn('phone',i18nText('Звонок'),'call')}${ibtn('more',isRoom?i18nText('Меню чата'):i18nText('Меню разговора'),isRoom?'room-menu':'conversation-menu')}</div></header>`;
}
function renderChat() {
  const c=chatInfo(),space=currentSpace(),isRoom=c.kind!=='direct',s=space||{id:'',name:c.name,roleId:c.roleId||'personal',color:c.color,hub:{materials:[],pins:{}},chats:[]};
  if(isRoom&&!canReadConversation(state,c))return `<main class="chat-screen">${conversationHeader(c,space)}${empty(i18nText('Доступ по приглашению'),i18nText('Настройка списка чатов не меняет права доступа.'),'lock')}</main>`;
  const messages=visibleMessages(state.messages[conversationKey()],ui.focusMessage);
  const composer=i18nTemplate`<form class="message-input glass" id="message-form">${ibtn('paperclip',i18nText('Прикрепить фото'),'message-attach')}<input name="message" aria-label="Сообщение" placeholder="Сообщение…" autocomplete="off" readonly aria-readonly="true"><button class="icon-button message-send" type="button" data-action="voice-message" aria-label="Голосовое сообщение" aria-disabled="true">${icon('microphone')}</button></form>`;
  if(!isRoom)return i18nTemplate`<main class="chat-screen" data-sender-context="${esc(c.roleId||'personal')}">${conversationHeader(c)}<div class="chat-messages" id="messages"><span class="chat-date">Сегодня</span>${messages.map(m=>`<div class="direct-message ${m.own?'own':''}" data-message="${esc(m.id)}"><div class="bubble ${m.own?'own':''}" ${messageTools.attributes(m,conversationKey(),ui.chat)}>${m.forwardedFrom?`<span class="forwarded-label">${icon('forward')}${esc(m.forwardedFrom)}</span>`:''}${m.image?i18nTemplate`<button data-action="photo" data-src="${esc(m.image)}"><img class="message-photo" src="${esc(m.image)}" alt="Фото в сообщении"></button>`:''}${esc(m.text)}<small>${esc(m.time)}${m.own?icon('checks'):''}</small></div></div>`).join('')||empty(i18nText('Начните разговор'),i18nText('Напишите первое сообщение.'),'chat')}</div>${composer}</main>`;
  const topics=chatTopics(),query=ui.messageSearch.toLowerCase();
  const foundMessages=messages.filter(m=>!query||m.text.toLowerCase().includes(query));
  return `<main class="chat-screen hub-context space-conversation" data-sender-context="${esc(s.roleId||'personal')}">${conversationHeader(c,space,topics)}${query?`<div class="room-search-label">${esc(ui.messageSearch)}${btn(i18nText('Сбросить'),'room-search-clear','close','button-ghost')}</div>`:''}<div class="room-workspace ${topics.length?'has-topics':''}" data-layout="${ui.roomLayout}">${topics.length?i18nTemplate`<nav class="room-navigation glass" aria-label="Темы чата"><div class="topic-items">${topics.filter(t=>!t.demoHidden||t.id===ui.topic).map(item=>`<button data-action="chat-topic" data-id="${esc(item.id)}" aria-label="${esc(item.name)}" ${item.id===ui.topic?'aria-current="page"':''}>${topicMark(item)}<span>${esc(item.name)}</span></button>`).join('')}</div>${ibtn('more',i18nText('Расположение тем'),'topic-layout-menu')}</nav>`:''}<div class="chat-messages" id="messages">${c.kind==='channel'?'':i18nText('<span class="chat-date">Сегодня</span>')}${foundMessages.map(m=>(m.dateLabel?`<span class="chat-date">${esc(m.dateLabel)}</span>`:'')+roomMessage(s,m,c.kind,c.name)).join('')||empty(query?i18nText('Ничего не найдено'):i18nText('Начните разговор'),query?i18nText('Попробуйте другое слово.'):i18nText('Напишите первое сообщение.'),'chat')}</div></div>${followingUI.footer(c)||(canWriteConversation(state,c)?composer:'')}</main>`;
}

const field = (label,name,value='',type='text') => `<label class="field">${label}<input class="input" name="${name}" type="${type}" value="${esc(value)}" maxlength="${name==='name'?60:500}" ${name==='name'?'required':''}></label>`;
function roleSelect() {
  const options=roles();
  return i18nTemplate`<label class="field">Профиль<select class="input" name="roleId" aria-label="Профиль">${options.map(r=>`<option value="${esc(r.id)}" ${r.id===activeRole().id?'selected':''}>${esc(r.label)}</option>`).join('')}</select></label>`;
}
const personaSpaces = roleId => state.spaces.filter(s=>!s.demoHidden&&isSpaceMember(s)&&(s.roleId||'personal')===roleId);
const membershipBadge = s => `<span class="context-tag" aria-label="${esc(membershipLabel(s))}">${s.membership==='owner'?icon('star'):''}${s.membership==='admin'?i18nText('Админ'):membershipLabel(s)}</span>`;
const membershipLabel = s => ({owner:i18nText('Владелец'),admin:i18nText('Администратор'),member:i18nText('Участник')}[s.membership]||i18nText('Не участник'));

function rolePicker() {
 if(ui.section!=='chats')return;
 const selected=viewingContext(),items=roles(),main=items.find(r=>r.id==='personal'),subprofiles=items.filter(r=>r.id!=='personal');
 const item=r=>`<button class="list-row" data-action="select-role" data-id="${esc(r.id)}" aria-pressed="${selected===r.id}">${contextMark(r.id)}<span class="grow"><h3>${esc(r.profile.name)}</h3><small class="muted">${esc(identityDescription(r.profile,r.id==='personal'?i18nText('Основной профиль'):i18nText('Субпрофиль')))}</small></span>${selected===r.id?icon('check','accent'):''}</button>`;
 showPopover(i18nText('Выбрать профиль'),`<div class="compact-picker profile-identity-menu">${main?item(main):''}${subprofiles.length?i18nTemplate`<div class="profile-picker-divider"><span>Мои субпрофили</span>${ibtn('help',i18nText('Что такое субпрофили'),'subprofile-help',{},'subprofile-help')}</div>${subprofiles.map(item).join('')}`:''}</div>`);
}

function personaAssignment(id) {
  const space=state.spaces.find(s=>s.id===id);if(!space)return;
  showSheet(i18nText('Профиль в пространстве'),i18nTemplate`<form id="persona-assignment-form" class="stack" data-space="${esc(id)}"><h3>${esc(space.name)}</h3><label class="field">Представление<select class="input" name="personaId" aria-label="Представление">${roles().map(r=>`<option value="${esc(r.id)}" ${r.id===(space.roleId||'personal')?'selected':''}>${esc(r.profile.name)} · ${esc(identityDescription(r.profile,r.id==='personal'?i18nText('Основной профиль'):i18nText('Субпрофиль')))}</option>`).join('')}</select></label>${space.membership==='owner'?field(i18nText('Роль в пространстве'),'title',space.role):i18nTemplate`<div class="field">Роль в пространстве<div class="input" aria-label="Назначенная роль">${esc(membershipBadge(space))} · назначена администрацией</div></div>`}<div class="row"><span class="context-tag">${space.membership==='owner'?icon('star'):''}${membershipLabel(space)}</span></div><p class="form-error" role="alert"></p><button class="button button-primary button-block" type="submit">Сохранить</button></form>`);
}
async function selectRole(id) {
 if(id==='all')id='personal';
 if(ui.section!=='chats'||!roles().some(r=>r.id===id))return;
 const previous=state.settings.chatContext,filters=state.settings.chatFilters;
 state.settings.chatContext=id;
 state.settings.chatFilters={...chatListFilters(),mainOnly:false,spaceIds:[]};
 try{await persist();}catch(error){state.settings.chatContext=previous;if(filters===undefined)delete state.settings.chatFilters;else state.settings.chatFilters=filters;throw error;}
 ui.folder='all';
 go('chats',{profile:state.profile.id,guest:false,tab:'wall',space:null,chat:null});
}

function storyViewer(id) {
  const stories=visibleStories(state,viewingContext(),ui.chatTab),index=stories.findIndex(s=>s.id===id),story=stories[index];
  if(!story)return;
  ui.story=id;const p=story.publisherType==='space'?state.spaces.find(s=>s.id===story.spaceId):lookupPerson(story.contactId,story.roleId);
  showSheet(p.name,i18nTemplate`<div class="story-view"><img src="${esc(story.image)}" alt="История ${esc(p.name)}"><div class="story-caption"><small>${esc(story.time)}</small><p>${esc(story.text)}</p></div></div><div class="form-actions">${index>0?btn(i18nText('Предыдущая'),'story','back','',{id:stories[index-1].id}):''}${index<stories.length-1?btn(i18nText('Следующая'),'story','arrow','',{id:stories[index+1].id}):btn(i18nText('Готово'),'close-sheet','check')}</div>`);
  if(!story.seen){if(story.publisherType==='space'&&!state.stories.includes(story))(state.settings.spaceStorySeen||={})[story.id]=true;else story.seen=true;persist().catch(e=>toast(e.message));render();}
}
function editProfile() {
  if(ui.section!=='settings'&&!ownsViewedProfile())return;
  if(identityRole()!=='personal')return editParticipation(identityRole());
  const p = state.profile;
  showEditor(i18nText('Редактировать профиль'),i18nTemplate`<form id="profile-form" class="stack" data-role="personal">${field(i18nText('Имя'),'name',p.name)}${field(i18nText('Имя пользователя'),'username',p.username)}<div class="row"><span id="profile-avatar-preview">${avatar(p)}</span><label class="button">${icon('image')}Аватар<input type="file" class="sr-only" id="profile-avatar-image" accept="image/jpeg,image/png,image/webp"></label></div><label class="field">Короткое описание<textarea class="input" name="bio" maxlength="180">${esc(p.bio)}</textarea></label><label class="field">О себе<textarea class="input" name="about" maxlength="1500">${esc(p.about)}</textarea></label>${field(i18nText('Город'),'city',p.city)}${field(i18nText('Занятие'),'occupation',p.occupation)}${field(i18nText('Сайт'),'website',p.website,'url')}${interestFields(p)}<p class="form-error" role="alert"></p><button class="button button-primary button-block" type="submit">Сохранить</button></form>`);
  overlays.querySelector('.editor-overlay').classList.add('profile-editor-overlay');
  overlays.querySelector('.editor-panel').classList.add('profile-editor');
}
function privacy() {
 if(ui.section!=='settings'&&!ownsViewedProfile())return;
 const identity=selectedIdentity(),id=identity.roleId,prefs=identityPreferences(id),access=profileAccess(prefs,identityContexts());
 const sections=id==='personal'?[['publicProfile',i18nText('Показывать стену')],['showCareer',i18nText('Показывать карьеру')],['showSpaces',i18nText('Показывать открытые пространства')]]:[['showSpaces',i18nText('Показывать открытые пространства')],['showMainProfile',i18nText('Ссылка на основной профиль')]];
 showSheet(i18nText('Приватность и доступ'),i18nTemplate`<form id="profile-privacy-form" data-role="${esc(id)}"><div class="row">${avatar(identity.profile)}<span class="grow"><h3>${esc(identity.profile.name)}</h3><small class="muted">${id==='personal'?i18nText('Основной профиль'):i18nText('Субпрофиль')}</small></span></div><fieldset class="profile-audience-options"><legend>Кто видит ${id==='personal'?i18nText('основной профиль'):i18nText('этот субпрофиль')}</legend>${[['everyone',i18nText('Все')],['contacts',i18nText('Мои контакты')],['nobody',i18nText('Никто')]].map(([value,label])=>`<label class="radio-row"><input type="radio" name="audience" value="${value}" ${access.audience===value?'checked':''}><span>${label}</span></label>`).join('')}</fieldset><fieldset class="profile-contact-scopes" ${access.audience==='contacts'?'':'hidden disabled'}><legend>Контакты каких профилей</legend><p class="caption muted">Те, кого вы сохранили в выбранных профилях.</p>${roles().map(r=>`<label class="scope-row"><input type="checkbox" name="contextId" value="${esc(r.id)}" ${access.contextIds.includes(r.id)?'checked':''}>${avatar(r.profile)}<span><strong>${esc(r.profile.name)}</strong><small>${esc(identityDescription(r.profile,r.id==='personal'?i18nText('Основной профиль'):i18nText('Субпрофиль')))}</small></span></label>`).join('')}</fieldset><fieldset class="profile-section-toggles"><legend>Что видно в карточке</legend>${sections.map(([key,label])=>`<label><input type="checkbox" name="${key}" ${prefs[key]!==false&&(key!=='showMainProfile'||prefs[key]===true)?'checked':''}><span>${label}</span></label>`).join('')}</fieldset>${id==='personal'?'':i18nText('<p class="caption muted">Основной профиль открывается только тем, кому разрешён доступ к нему.</p>')}<p class="form-error" role="alert"></p><button class="button button-primary button-block" type="submit">Сохранить</button></form>`);
}

function editCareer() {
  const p=state.profile,j=p.experience[0];
  showSheet(i18nText('Карьера'),i18nTemplate`<form id="career-form" class="stack">${field(i18nText('Должность'),'title',j.title)}${field(i18nText('Компания'),'company',j.company)}${field(i18nText('Период'),'period',j.period)}${field(i18nText('Навыки через запятую'),'skills',p.skills.join(', '))}<p class="form-error" role="alert"></p><button class="button button-primary button-block" type="submit">Сохранить</button></form>`);
}
function noteSheet(id, collectionId = '') {
 const n=state.notes.find(n=>n.id===id)||{id:'',title:'',text:''};
 const source=n.sourceLabel?`<div class="saved-note-source">${icon('link')}<span>${esc(n.sourceLabel)}</span>${n.sourceUrl?btn(i18nText('К источнику'),'external','arrow','button-ghost',{url:n.sourceUrl}):''}</div>`:'';
 showEditor(n.id?i18nText('Заметка'):i18nText('Новая заметка'),i18nTemplate`<form id="note-form" data-id="${esc(n.id)}" class="stack note-editor">${source}${listField(n.collectionId||collectionId||(ui.savedList==='all'?'':ui.savedList))}${field(i18nText('Заголовок'),'name',n.title)}<label class="field">Текст<textarea class="input" name="text" rows="8" maxlength="10000" placeholder="Что хочется сохранить?">${esc(n.text)}</textarea></label>${n.images?.length?`<div class="saved-note-images">${n.images.map(src=>i18nTemplate`<button type="button" data-action="photo" data-src="${esc(src)}" aria-label="Открыть сохранённое фото"><img src="${esc(src)}" alt="Сохранённое фото"></button>`).join('')}</div>`:''}<p class="form-error" role="alert"></p><div class="form-actions">${n.id?btn(i18nText('Удалить'),'delete-note','trash','button-ghost',{id:n.id}):''}<button type="submit" class="button button-primary">Сохранить</button></div></form>`);
}

function share(kind='profile') {
  if(kind==='profile')return profileSharing.open();
  const space=currentSpace();if(!space)return;
  showSheet(i18nText('Поделиться пространством'),demoShareCard());
}
function newSpace() {
  showSheet(i18nText('Новое пространство'),i18nTemplate`<form id="space-form" class="stack">${field(i18nText('Название'),'name')}${roleSelect()}<label class="field">Описание<textarea class="input" name="description" maxlength="250" placeholder="Что объединяет это пространство?"></textarea></label><label class="field">Доступ<select class="input" name="visibility"><option value="private">Личное — только для меня</option><option value="public">Публичное — видно в профиле</option></select></label><p class="form-error" role="alert"></p><button class="button button-primary button-block" type="submit">Создать пространство</button></form>`);
}
async function copy(text) {
  try {await navigator.clipboard.writeText(text);toast(i18nText('Ссылка скопирована'));}
  catch {const input=overlays.querySelector('input[readonly]');input?.select();toast(i18nText('Выделите и скопируйте ссылку'));}
}
function materialSheet(id) {
  const s=currentSpace(),m=s?.hub.materials.find(m=>m.id===id);
  if(!m)return;
  const body=m.kind==='checklist'?m.items.map(item=>`<div class="list-row">${icon('check','muted')}<span class="grow">${esc(item.text)}</span></div>`).join(''):`<p class="text-body document-body">${esc(m.content)}</p>`;
  showSheet(m.title,`<div class="stack">${card(body)}${m.kind==='link'?btn(i18nText('Открыть ссылку'),'external','external','button-block',{url:m.content}):''}</div>`);
}
function hubFolderForm(id='') {
  const s=currentSpace(),folder=s?.hub.folders.find(f=>f.id===id);
  if(!canPublishSpace(s))return;
  showSheet(folder?i18nText('Раздел'):i18nText('Новый раздел'),i18nTemplate`<form class="stack" id="hub-folder-form" data-id="${esc(id)}">${field(i18nText('Название'),'name',folder?.name||'')}<input type="hidden" name="parentId" value="${esc(folder?.parentId||'')}"><p class="form-error" role="alert"></p><button class="button button-primary" type="submit">Сохранить</button></form>`);
}
function folderPermissions(id){
 const s=currentSpace(),folder=s?.hub.folders.find(f=>f.id===id);if(!canPublishSpace(s)||!folder)return;
 const access=folder.access||{audience:folder.private?'roles':'all',roles:[i18nText('Владелец'),i18nText('Администратор')],write:'all'};
 showSheet(i18nText('Доступ и роли'),i18nTemplate`<form id="hub-access-form" class="stack" data-id="${esc(id)}"><h3>${esc(folder.name)}</h3><fieldset class="access-options"><legend>Кому доступен раздел</legend>${[['all',i18nText('Всем участникам пространства')],['roles',i18nText('Выбранным ролям')]].map(([value,label])=>`<label class="list-row"><input type="radio" name="audience" value="${value}" ${access.audience===value?'checked':''}><span>${label}</span></label>`).join('')}<div class="access-role-options">${[i18nText('Владелец'),i18nText('Администратор'),i18nText('Участник')].map(role=>`<label class="row caption"><input type="checkbox" name="roles" value="${role}" ${access.roles?.includes(role)?'checked':''}>${role}</label>`).join('')}</div></fieldset><fieldset class="access-options"><legend>Кто может писать в чатах раздела</legend>${[['all',i18nText('Все, у кого есть доступ')],['admins',i18nText('Владелец и администраторы')]].map(([value,label])=>`<label class="list-row"><input type="radio" name="write" value="${value}" ${access.write===value?'checked':''}><span>${label}</span></label>`).join('')}</fieldset><input type="hidden" name="inherit" value="${access.inherit!==false?'on':''}"><p class="form-error" role="alert"></p><button class="button button-primary" type="submit">Сохранить</button></form>`);
}
function hubRoomForm(folderId='') {
  const s=currentSpace();if(!canPublishSpace(s))return;
  showSheet(i18nText('Новый чат'),i18nTemplate`<form class="stack" id="hub-room-form">${field(i18nText('Название'),'name')}<label class="field">Раздел<select name="folderId" class="input" aria-label="Раздел">${spaceRoomGroups([],s.hub.folders).map(({folder:f})=>`<option value="${esc(f.id)}" ${f.id===folderId?'selected':''}>${esc(f.name)}</option>`).join('')}</select></label><label class="field">Тип<select name="kind" class="input"><option value="group">Групповой чат</option><option value="channel">Канал</option></select></label><p class="form-error" role="alert"></p><button class="button button-primary" type="submit">Создать чат</button></form>`);
}
function hubTopicForm() {
 const s=currentSpace();if(!canPublishSpace(s))return;
 const chats=roomItems(s).filter(c=>c.kind!=='channel');
 if(!chats.length){toast(i18nText('Сначала создайте групповой чат'));return;}
 const filtered=selectSpaceRooms(chats,s.hub.folders,{folderId:ui.spaceRoomSection}).items,preferred=filtered[0]?.id||chats[0].id;
 showSheet(i18nText('Новая тема'),i18nTemplate`<form class="stack" id="hub-topic-form">${field(i18nText('Название темы'),'name')}<label class="field">Чат<select name="chatId" class="input">${chats.map(c=>`<option value="${esc(c.id)}" ${c.id===preferred?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label><p class="form-error" role="alert"></p><button class="button button-primary" type="submit">Создать тему</button></form>`);
}
async function saveHubTopic(s,chatId,name) {
 if(!canPublishSpace(s))throw new Error(i18nText('Только администратор может создавать темы'));
 const chat=s.chats.find(c=>c.id===chatId),entry=state.chats.find(c=>c.id===chatId&&c.spaceId===s.id);
 if(!chat||entry?.kind==='channel')throw new Error(i18nText('Выберите групповой чат пространства'));
 name=name.trim();if(!name||name.length>100)throw new Error(i18nText('Название темы — от 1 до 100 символов'));
 const existing=chat.topics?.length?chat.topics:[{id:'general',name:i18nText('Общее')}];
 if(existing.some(t=>t.name.toLocaleLowerCase()===name.toLocaleLowerCase()))throw new Error(i18nText('Такая тема уже есть'));
 const previousTopics=chat.topics,id=uid(),key=chatId+':'+id;
 chat.topics=[...existing,{id,name}];
 state.messages[key]=[];
 try{await persist();}catch(error){if(previousTopics===undefined)delete chat.topics;else chat.topics=previousTopics;delete state.messages[key];throw error;}
 closeSheet();go('chat',{chat:chatId,space:s.id,previous:'space',topic:id,messageSearch:''});toast(i18nText('Тема создана'));
}
function hubEventForm(){if(!canPublishSpace(currentSpace()))return;ui.shortComposeSpace=currentSpace().id;composeShort('event');}

function hubPollForm(){if(canPublishSpace(currentSpace()))newPost(currentSpace().id,'poll');}
function hubMaterialForm() {
  if(!canPublishSpace(currentSpace()))return;
  showSheet(i18nText('Новый материал'),i18nTemplate`<form class="stack" id="hub-material-form">${field(i18nText('Название'),'name')}<label class="field">Тип<select class="input" name="kind" aria-label="Тип"><option value="document">Документ</option><option value="checklist">Чек-лист</option><option value="link">Ссылка</option></select></label><label class="field">Содержание<textarea class="input" name="content" rows="7" maxlength="10000" placeholder="Для чек-листа — каждый пункт с новой строки" required></textarea></label><p class="form-error" role="alert"></p><button class="button button-primary" type="submit">Добавить материал</button></form>`);
}
function hubEditForm() {
  const s=currentSpace();if(!canPublishSpace(s))return;
  showSheet(i18nText('Настроить пространство'),i18nTemplate`<form class="stack" id="hub-edit-form">${field(i18nText('Название'),'name',s.name)}${field(i18nText('Короткое описание'),'description',s.description)}<label class="field">О пространстве<textarea class="input" name="about" maxlength="3000">${esc(s.hub.about)}</textarea></label><label class="field">Доступ<select class="input" name="visibility"><option value="private" ${s.visibility==='private'?'selected':''}>Закрытый пространство</option><option value="public" ${s.visibility==='public'?'selected':''}>Открытый пространство</option></select></label><p class="form-error" role="alert"></p><button class="button button-primary" type="submit">Сохранить</button></form>`);
}
function refreshPost(post) {
  render();
  const modalPost=overlays.querySelector(`[data-post="${CSS.escape(post.id)}"]`);
  if(modalPost)modalPost.outerHTML=postCard(post);
}
const hubActions = {
'hub-appearance':appearanceEditor,
'hub-palette':el=>{if(!ui.appearanceDraft||!hubPalettes[el.dataset.palette])return;ui.appearanceDraft.palette=el.dataset.palette;render();appearanceEditor();},
'hub-backdrop':el=>{if(!ui.appearanceDraft||!['pattern','gradient','solid'].includes(el.dataset.mode))return;ui.appearanceDraft.mode=el.dataset.mode;render();appearanceEditor();},
'hub-view-persona':()=>{const s=currentSpace();if(!s)return;go('profile',{profile:profileView(s.roleId||'personal'),guest:false,tab:'wall'});},
'hub-menu':()=>{const s=currentSpace();showPopover(i18nText('Пространство'),`${canPublishSpace(s)?`${row(i18nText('Создать публикацию'),'','hub-post','edit')}${row(i18nText('Добавить материал'),'','hub-new-material','file')}${row(i18nText('Управление подарками'),'','gift-author-manage','gift',{target:s.id})}${row(i18nText('Оформление'),'','hub-appearance','sliders')}${row(i18nText('Настроить пространство'),'','hub-edit','settings')}`:''}${canPublishSpace(s)&&(s.hub.details?.hiddenBlocks||[]).some(id=>Object.hasOwn(hubBlockLabels,id))?row(i18nText('Скрытые блоки'),'','hub-hidden-blocks','eye'):''}${isSpaceMember(s)?row(followingUI.label,'','following-open','list',{id:s.id}):''}`);},
'hub-contact':el=>{const s=state.spaces.find(s=>s.id===el.dataset.id);if(s?.hub.details?.contactId&&s.hub.details.contactId!==state.profile.id)return openPersonChat(s.hub.details.contactId,'personal');},
'hub-block-menu':el=>{const s=currentSpace(),block=el.dataset.block;if(!canPublishSpace(s)||!Object.hasOwn(hubBlockLabels,block))return;showPopover(hubBlockLabels[block],`${row(i18nText('Редактировать'),'','hub-block-edit','edit').replace('<button ','<button aria-disabled="true" ')}${row(i18nText('Скрыть'),'','hub-block-hide','eye',{block})}`);},
'hub-block-edit':()=>{},
'hub-block-hide':el=>setHubBlock(el.dataset.block,false),
'hub-block-show':el=>setHubBlock(el.dataset.block,true),
'hub-hidden-blocks':()=>{const s=currentSpace();if(canPublishSpace(s))showPopover(i18nText('Скрытые блоки'),(s.hub.details?.hiddenBlocks||[]).filter(id=>Object.hasOwn(hubBlockLabels,id)).map(block=>row(i18nText('Показать: ')+hubBlockLabels[block],'','hub-block-show','eye',{block})).join(''));},
'hub-post':()=>{const s=currentSpace();if(s)newPost(s.id);},
'hub-announcement':()=>{const s=currentSpace();const p=s?.hub.posts.find(p=>p.id===s.hub.announcementId)||s?.hub.posts[0];if(p)showSheet(i18nText('Закреплённая запись'),postCard(p));},
'hub-material':el=>materialSheet(el.dataset.id),
'hub-room-section':el=>{const s=currentSpace(),id=el.dataset.id;if(!s||!['all','__unfiled',...s.hub.folders.map(f=>f.id)].includes(id))return;ui.spaceRoomSection=ui.spaceRoomSection===id?'all':id;closeSheet();render();},
'hub-room-mode':async el=>{if(!['recent','grouped'].includes(el.dataset.id))return;state.settings.spaceChatView=el.dataset.id;closeSheet();render();await persist();},
'hub-room-filters':()=>{const s=currentSpace();if(!s)return;showPopover(i18nText('Фильтры чатов'),i18nTemplate`<button class="list-row" data-action="hub-room-unread" role="checkbox" aria-checked="${!!ui.spaceRoomUnread}">${badge('chat')}<span class="grow"><h3>Непрочитанные</h3></span>${ui.spaceRoomUnread?icon('check','accent'):''}</button><div class="context-menu-group">${hubRoomSectionItems(s).map(entry=>row(entry.id==='all'?i18nText('Все разделы'):entry.name,'','hub-room-section','folder',{id:entry.id},ui.spaceRoomSection===entry.id?icon('check','accent'):'')).join('')}</div>`);},
'hub-room-unread':()=>{ui.spaceRoomUnread=!ui.spaceRoomUnread;closeSheet();render();},
'hub-room-view-menu':()=>{const mode=state.settings.spaceChatView==='recent'?'recent':'grouped';showPopover(i18nText('Вид чатов'),`${row(i18nText('Последние'),'','hub-room-mode','list',{id:'recent'},mode==='recent'?icon('check'):'')}${row(i18nText('По разделам'),'','hub-room-mode','layers',{id:'grouped'},mode==='grouped'?icon('check'):'')}`);},
'hub-room-create':()=>{if(!canPublishSpace(currentSpace()))return;showPopover(i18nText('Добавить'),`${row(i18nText('Новый чат'),'','hub-new-room','chat',{folder:currentSpace()?.hub.folders.some(f=>f.id===ui.spaceRoomSection)?ui.spaceRoomSection:''})}${row(i18nText('Новая тема'),'','hub-new-topic','note')}${row(i18nText('Новый раздел'),'','hub-new-folder','folder')}`);},
'hub-toggle-folder':async el=>{const f=currentSpace()?.hub.folders.find(f=>f.id===el.dataset.id);if(f){f.collapsed=!f.collapsed;render();await persist();}},
'hub-folder-menu':el=>{const s=currentSpace();if(!s)return;const folder=s.hub.folders.find(f=>f.id===el.dataset.id);if(!folder)return;showPopover(folder.name,`${followingUI.folderMenu(s.id,folder.id)}${canPublishSpace(s)?`${row(i18nText('Доступ и роли'),'','folder-permissions','lock',{id:folder.id})}${row(i18nText('Переименовать'),'','hub-edit-folder','edit',{id:folder.id})}${row(i18nText('Новый чат'),'','hub-new-room','chat',{folder:folder.id})}`:''}`);},
'hub-new-folder':()=>hubFolderForm(),
'hub-edit-folder':el=>hubFolderForm(el.dataset.id),
'hub-new-room':el=>hubRoomForm(el.dataset.folder||''),
'hub-new-topic':hubTopicForm,
'hub-new-event':hubEventForm,
'hub-new-poll':hubPollForm,
'hub-new-material':hubMaterialForm,
'hub-edit':hubEditForm,
'hub-event':el=>openPublication(el.dataset.id),
'hub-rsvp':async el=>{const post=byId(el.dataset.id);if(!post?.event)return;post.event.attending=!post.event.attending;await persist();if(ui.section==='shorts')updateShort(post.id);else render();},
'hub-vote':async el=>{const poll=currentSpace()?.hub.polls.find(p=>p.id===el.dataset.id),index=Number(el.dataset.option);if(!poll||!poll.options[index]||poll.selected===index)return;if(Number.isInteger(poll.selected)&&poll.options[poll.selected])poll.options[poll.selected].votes=Math.max(0,poll.options[poll.selected].votes-1);poll.options[index].votes++;poll.selected=index;await persist();render();},
'room-list':appBack,
'message-reaction':async el=>{const message=state.messages[conversationKey()]?.find(m=>m.id===el.dataset.id);if(!message)return;const reactions=message.reactions||={},reaction=reactions[el.dataset.reaction]||={count:0,selected:false};reaction.selected=!reaction.selected;reaction.count=Math.max(0,reaction.count+(reaction.selected?1:-1));haptic();await persist();render();}
};

function initializeChatIndicators(){
 if(state.settings.chatIndicatorsRevision===1)return;
 const examples=[['artem',i18nText('Привет! Я на связи. Как твои дела?')],['sofia',i18nText('Посмотри, пожалуйста, новые варианты, когда будет минутка.')],['ivan',i18nText('Есть идея для следующей встречи. Обсудим?')],['eva',i18nText('Собрала идеи для следующей публикации. Посмотришь?')]];
 for(const [index,[id,text]]of examples.entries()){
  const contact=state.contacts.find(p=>p.id===id);if(!contact)continue;
  contact.status=i18nText('онлайн');let chat=state.chats.find(c=>c.id===id);
  if(!chat){chat={id,roleId:contact.roleId||'personal',spaceId:contact.spaceIds?.[0]||'',kind:'direct',unread:0};state.chats.push(chat);}
  const messages=state.messages[id]||=[];
  if(!messages.some(m=>m.id==='indicator-example-'+id)){messages.push({id:'indicator-example-'+id,text,own:false,time:nowTime(),order:Date.now()-index*60000});chat.unread=(chat.unread||0)+1;}
 }
 state.settings.chatIndicatorsRevision=1;
}
function initializeDashboard(){
 ui.roomLayout=({vertical:'left',horizontal:'top'}[state.settings.roomLayout]||(['left','top','bottom'].includes(state.settings.roomLayout)?state.settings.roomLayout:'left'));
 for(const contact of state.contacts)contact.privacy||={showCareer:!['sofia','alisa','ivan'].includes(contact.id),showSpaces:true,publicProfile:true};
 for(const space of state.spaces){if(space.id==='astra-team'&&space.name===i18nText('Astra · Продукт'))space.name='Astra';if(space.id==='north-team'&&space.name===i18nText('North · Проекты'))space.name='North Studio';}

 const sample=state.spaces.find(s=>s.id==='design'),folders=sample?.hub?.folders;
 if(folders?.length===2&&folders[0].id==='general'&&folders[0].name===i18nText('Общие')&&folders[0].chatIds.join(',')==='design-general'&&folders[1].id==='projects'&&folders[1].name===i18nText('Проекты')&&folders[1].chatIds.join(',')==='design-feedback'){folders[0].name=i18nText('Обсуждения');folders[0].chatIds.push('design-feedback');sample.hub.folders=[folders[0]];}

 ui.spaceView=state.settings.spaceView==='list'?'list':'grid';
 if(!['all','owned','member'].includes(ui.homeFilter))ui.homeFilter='all';
 state.settings.installedApps||=['trail','focus'];
 if(!state.settings.dashboard?.pinnedApps?.some(id=>appCatalog.some(a=>a.id===id)))state.settings.dashboard={...state.settings.dashboard,pinnedApps:['trail','focus','canvas']};
 state.settings.dashboard||={pinnedApps:['notes','wallet','bots','store']};
 state.settings.organizer||={checklists:[{id:'first-list',title:i18nText('Подготовка к поездке'),items:[{text:i18nText('Выбрать маршрут'),done:true},{text:i18nText('Проверить снаряжение'),done:false},{text:i18nText('Забронировать жильё'),done:false}]}]};
 for(const p of state.contacts){p.tags||=[p.roleId==='astra'||p.roleId==='north'?i18nText('Коллеги'):p.roleId==='creator'?i18nText('Творчество'):i18nText('Личные')];p.memberships||=(p.spaceIds||[]).map(spaceId=>({spaceId,role:p.occupation||i18nText('Участник')}));}
 initializeChatIndicators();
 initializeShorts();initializePublications();
}

function subprofileColors(role){
 const selected=contextTint(role?.id||'astra',role?[role]:[]),choices=[['#8dbde5',i18nText('Голубой')],['#d69cc5',i18nText('Розовый')],['#b69af2',i18nText('Фиолетовый')],['#87c9ae',i18nText('Зелёный')],['#e4ad85',i18nText('Персиковый')],['#6f9ce5',i18nText('Синий')]];
 if(!choices.some(([color])=>color===selected))choices.push([selected,i18nText('Текущий цвет')]);
 return i18nTemplate`<fieldset class="subprofile-colors"><legend>Цвет субпрофиля</legend><div class="subprofile-color-options">${choices.map(([color,label])=>`<label title="${label}"><input class="sr-only" type="radio" name="gradientColor" value="${color}" aria-label="${label}" ${selected===color?'checked':''}><span class="identity-color-swatch" style="--subprofile-tint:${color}">${icon('check')}</span></label>`).join('')}</div></fieldset>`;
}
function editParticipation(id=''){
 if(id==='personal')return editProfile();
 const r=roles().find(r=>r.id===id),p=r?.profile||{name:state.profile.name,avatar:'',occupation:'',bio:''},spaces=r?personaSpaces(id):[];
 showSheet(r?i18nText('Субпрофиль'):i18nText('Создать субпрофиль'),i18nTemplate`<form id="${r?'participation-form':'role-form'}" class="stack" data-id="${esc(id)}"><div class="subprofile-editor-identity"><div class="profile-avatar-editor"><span id="profile-avatar-preview" class="subprofile-avatar-preview" style="--identity-gradient:${contextGradient(r?.id||'astra',state.roles)}">${avatar(p,'avatar-lg')}</span><label class="subprofile-avatar-edit" title="Изменить фото">${icon('edit')}<span class="sr-only">Изменить фото</span><input type="file" class="sr-only" id="profile-avatar-image" accept="image/jpeg,image/png,image/webp"></label></div><div class="stack">${field(i18nText('Имя'),'name',p.name)}${field(i18nText('Должность'),'occupation',p.occupation)}</div></div><label class="field">Краткий статус<textarea class="input" name="bio" maxlength="180" rows="2">${esc(p.bio)}</textarea></label>${subprofileColors(r)}${r?i18nTemplate`<div class="subprofile-memberships"><h3>Используется в пространствах</h3>${spaces.length?spaces.map(space=>`<button type="button" class="list-row" data-action="space" data-id="${esc(space.id)}">${spaceMark(space)}<span class="grow"><h3>${esc(space.name)}</h3><small class="muted">${esc(membershipLabel(space))}</small></span>${icon('arrow','chevron')}</button>`).join(''):i18nText('<p class="muted mt-sm">Пока не используется.</p>')}</div>`:''}<p class="form-error" role="alert"></p><button class="button button-primary button-block" type="submit">${r?i18nText('Сохранить'):i18nText('Создать')}</button></form>`);
 overlays.querySelector('.sheet').classList.add('subprofile-editor');
 positionSheet();
}

let contactContextAnchor=null;
function contactContextPicker(id,keepAnchor=false) {
 const contact=state.contacts.find(p=>p.id===id);if(!contact)return;
 if(!keepAnchor)contactContextAnchor=actionAnchor;
 const selected=contactContexts(contact);
 showPopover(i18nText('В моих профилях'),i18nTemplate`<p class="caption muted contact-context-help">${esc(contact.name)} · выберите один или несколько своих профилей.</p><div class="compact-picker">${roles().map(r=>`<button class="list-row" data-action="contact-context-toggle" data-id="${esc(id)}" data-context="${esc(r.id)}" role="checkbox" aria-checked="${selected.includes(r.id)}">${contextMark(r.id)}<span class="grow"><h3>${esc(r.profile.name)}</h3><small class="muted">${esc(identityDescription(r.profile,r.id==='personal'?i18nText('Основной профиль'):i18nText('Субпрофиль')))}</small></span>${selected.includes(r.id)?icon('check','accent'):''}</button>`).join('')}</div>${btn(i18nText('Готово'),'close-sheet','check','button-ghost button-block')}`,contactContextAnchor);
}
async function toggleContactContext(id,context) {
 const contact=state.contacts.find(p=>p.id===id);if(!contact||!roles().some(r=>r.id===context))return;
 const previous=contact.contextIds,ids=contactContexts(contact);
 contact.contextIds=ids.includes(context)?ids.filter(x=>x!==context):[...ids,context];
 try{await persist();}catch(error){if(previous===undefined)delete contact.contextIds;else contact.contextIds=previous;throw error;}
 render();contactContextPicker(id,true);
}
async function setContactSaved(id,saved) {
 const contact=state.contacts.find(p=>p.id===id);if(!contact)return;
 const previous=contact.saved;contact.saved=saved;
 try{await persist();}catch(error){if(previous===undefined)delete contact.saved;else contact.saved=previous;throw error;}
 closeSheet();render();
}
async function openPersonChat(id,context) {
 const contact=state.contacts.find(p=>p.id===id);if(!contact)return;
 if(state.chats.some(c=>c.id===id&&c.kind==='direct'))return actions.chat({dataset:{id}});
 const selected=context==='all'?'personal':context||contact.myRoleId||viewingContext();
 if(!roles().some(r=>r.id===selected))return;
 const chat={id,roleId:selected,kind:'direct',spaceId:'',unread:0,order:Date.now()};
 state.chats.push(chat);
 try{await persist();}catch(error){state.chats=state.chats.filter(c=>c!==chat);throw error;}
 go('chat',{chat:id,space:null,previous:ui.section,messageSearch:'',topic:'general'});
}
function contactOptions(){
 const context=contactProfileLabel(ui.contactContext);
 showPopover(i18nText('Фильтры контактов'),`${row(i18nText('Контакты профиля'),context,'contact-context-picker','user')}${row(i18nText('Только в сети'),'','contact-presence','users',{id:ui.contactFilter==='online'?'all':'online'},ui.contactFilter==='online'?icon('check','accent'):'')}${row(ui.contactTag==='all'?i18nText('Все теги'):ui.contactTag,'','contact-tag-picker','bookmark')}${activeContactFilters().length?row(i18nText('Сбросить фильтры'),'','contact-reset','close'):''}`);
}
function appMenu(){
 const muted=state.settings.notifications===false;
 const quiet=row(i18nText('Не беспокоить'),'','toggle-dnd',muted?'bell-off':'bell',{},muted?icon('check'):i18nText('<span class="caption muted">Выкл.</span>')).replace('<button ','<button role="switch" aria-checked="'+muted+'" ');
 showPopover(i18nText('Приложение'),`${row(i18nText('Настройки'),'','navigate','settings',{to:'settings'})}${row(i18nText('Сохранённое'),'','open-saved','bookmark')}${quiet}`);
}
function mainMenu(){
 const label=actionAnchor?.element?.getAttribute('aria-label')||i18nText('Меню');
 const languageRow=row(i18nText('Язык'),i18nLanguage==='en'?'English':'Русский','app-language','globe');
 if(ui.section==='contacts')return showPopover(label,row(i18nText('Пригласить друзей'),'','invite-friends','adduser')+languageRow);
 if(ui.section==='profile'){if(!ownsViewedProfile())return;const muted=profileNotificationsMuted();return showPopover(label,`${row(muted?i18nText('Включить уведомления'):i18nText('Отключить уведомления'),'','profile-notifications',muted?'bell-off':'bell')}${row(i18nText('Приватность и доступ'),'','privacy','lock')}${row(i18nText('Поделиться профилем'),'','share','link')}${row(i18nText('Посмотреть как гость'),'','preview','eye')}${languageRow}`);}
 showPopover(label,`<div class="context-menu-group">${row(i18nText('Контакты'),'','navigate','user',{to:'contacts'})}${row(i18nText('Звонки'),'','calls','phone')}</div><div class="context-menu-group">${row(i18nText('Создать группу'),'','create-group','users')}${row(i18nText('Избранное'),'','open-saved','bookmark')}</div><div class="context-menu-group">${row(i18nText('Прокси'),i18nText('Отключён'),'proxy','shield')}</div><div class="context-menu-group">${languageRow}</div>`);
}
function languageMenu(){
 const menu=overlays.querySelector('.context-menu');if(!menu)return;
 menu.languageParent={html:menu.innerHTML,label:menu.getAttribute('aria-label'),scrollTop:menu.scrollTop};
 menu.setAttribute('aria-label',i18nText('Язык'));
 menu.innerHTML=`<header class="language-menu-header">${ibtn('back',i18nText('Назад'),'app-language-back')}<strong>${i18nText('Язык')}</strong></header><div class="language-options" role="radiogroup" aria-label="${i18nText('Язык')}">${[['ru','Русский'],['en','English']].map(([id,label])=>`<button type="button" class="list-row" data-action="app-language-select" data-language="${id}" role="radio" aria-checked="${i18nLanguage===id}"><span class="grow" lang="${id}"><h3>${label}</h3></span>${i18nLanguage===id?icon('check','accent'):''}</button>`).join('')}</div>`;
 menu.scrollTop=0;menu.querySelector('[data-action="app-language-back"]')?.focus({preventScroll:true});
}
function languageMenuBack(){
 const menu=overlays.querySelector('.context-menu'),parent=menu?.languageParent;if(!parent)return;
 menu.innerHTML=parent.html;menu.setAttribute('aria-label',parent.label);menu.scrollTop=parent.scrollTop;
 delete menu.languageParent;
 menu.querySelector('[data-action="app-language"]')?.focus({preventScroll:true});
}
function profileNotificationsMuted(){
 return state.settings.profileNotifications?.[profileRoleId()]===false;
}
async function toggleProfileNotifications(){
 if(profileNotificationSaving||ui.section!=='profile'||!ownsViewedProfile())return;
 const id=profileRoleId();
 if(!roles().some(role=>role.id===id))return;
 const previous=state.settings.profileNotifications;
 state.settings.profileNotifications={...previous,[id]:previous?.[id]===false};
 profileNotificationSaving=true;
 try{await persist();}catch(error){
  if(previous===undefined)delete state.settings.profileNotifications;
  else state.settings.profileNotifications=previous;
  throw error;
 }finally{profileNotificationSaving=false;}
 render();
}

async function toggleDoNotDisturb(){
 const previous=state.settings.notifications;
 state.settings.notifications=previous===false;
 try{await persist();}catch(error){state.settings.notifications=previous;throw error;}
 render();
}
function contactGroupMenu(){
 showPopover(i18nText('Группировка контактов'),card(`${[['none',i18nText('Без группировки')],['letter',i18nText('По алфавиту')],['tag',i18nText('По тегам')]].map(([id,label])=>row(label,'','contact-group','list',{id},ui.contactGroup===id?icon('check','accent'):'')).join('')}`,'card-tight'));
}
function applyContactFilter(changes){Object.assign(ui,changes);closeSheet();render();}

function chatFiltersMenu(){
 const filters=chatListFilters(),active=filters.mainOnly||filters.awaitingReply||filters.spaceIds.length;
 const checkbox=(key,label,description='')=>`<button type="button" class="list-row" data-action="chat-filter-toggle" data-filter="${key}" role="checkbox" aria-checked="${filters[key]}"><span class="grow"><h3>${label}</h3>${description?`<small class="muted">${description}</small>`:''}</span><span class="chat-filter-check" aria-hidden="true">${filters[key]?icon('check'):''}</span></button>`;
 const trigger=app.querySelector('[data-action="chat-filters"]');
 showPopover(i18nText('Фильтры чатов'),`<div class="chat-filter-menu">${checkbox('mainOnly',i18nText('Только основной профиль'))}${checkbox('awaitingReply',i18nText('Ждут ответа'),i18nText('Обращения к вам без ответа'))}${row(i18nText('Пространства'),filters.spaceIds.length?i18nText('Выбрано: ')+filters.spaceIds.length:i18nText('Выбрать'),'chat-filter-spaces','layers',{},icon('arrow','chevron'))}${active?row(i18nText('Сбросить фильтры'),'','chat-filters-reset','close'):''}</div>`,trigger?{element:trigger,rect:trigger.getBoundingClientRect(),action:'chat-filters'}:actionAnchor);
}
function chatSpaceFilterRows(){
 const selected=chatListFilters().spaceIds,query=ui.chatFilterQuery.toLocaleLowerCase(i18nLocale);
 const spaces=contextSpaces(state.spaces,viewingContext()).filter(s=>s.name.toLocaleLowerCase(i18nLocale).includes(query)).sort((a,b)=>a.name.localeCompare(b.name,i18nLocale));
 return spaces.map(space=>`<button type="button" class="list-row" data-action="chat-filter-space-toggle" data-id="${esc(space.id)}" role="checkbox" aria-checked="${selected.includes(space.id)}">${spaceMark(space)}<span class="grow"><h3>${esc(space.name)}</h3></span><span class="chat-filter-check" aria-hidden="true">${selected.includes(space.id)?icon('check'):''}</span></button>`).join('')||i18nText('<p class="caption muted chat-filter-empty">Пространства не найдены</p>');
}
function chatSpaceFilterMenu(){
 const trigger=app.querySelector('[data-action="chat-filters"]');
 showPopover(i18nText('Пространства'),i18nTemplate`<div class="chat-space-filter"><header>${ibtn('back',i18nText('Назад к фильтрам'),'chat-filter-back')}<strong>Пространства</strong></header><label class="search-field">${icon('search')}<input id="chat-filter-space-search" type="search" value="${esc(ui.chatFilterQuery)}" placeholder="Поиск пространств" aria-label="Поиск пространств"></label><div id="chat-filter-space-results">${chatSpaceFilterRows()}</div></div>`,trigger?{element:trigger,rect:trigger.getBoundingClientRect(),action:'chat-filters'}:actionAnchor);
}
async function saveChatFilters(changes,menu='main'){
 const previous=state.settings.chatFilters,context=state.settings.chatContext;
 state.settings.chatFilters={...chatListFilters(),...changes};
 if(state.settings.chatFilters.mainOnly)state.settings.chatContext='personal';
 try{await persist();}catch(error){if(previous===undefined)delete state.settings.chatFilters;else state.settings.chatFilters=previous;state.settings.chatContext=context;throw error;}
 render(false);
 if(menu==='spaces')chatSpaceFilterMenu();else if(menu==='main')chatFiltersMenu();else closeSheet();
}
function listField(selected=''){
 return i18nTemplate`<label class="field">Список<select name="collectionId" class="input" aria-label="Список"><option value="">Без списка</option>${state.collections.map(c=>`<option value="${esc(c.id)}" ${c.id===selected?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label>`;
}
function saveToList(kind,id){
 const item=kind+':'+id,saved=kind==='post'&&state.bookmarks.includes(id);
 showSheet(i18nText('Сохранить в список'),`<div class="saved-destination-picker">${row(i18nText('Все сохранённое'),'','saved-assign','bookmark',{id:'',item})}${state.collections.map(c=>row(c.name,'','saved-assign','folder',{id:c.id,item},state.settings.savedLists?.[c.id]?.includes(item)?icon('check','accent'):'')).join('')}${row(i18nText('Новый список'),'','saved-new-list','plus',{item})}${saved?row(i18nText('Убрать из сохранённого'),'','bookmark-remove','trash',{id}):''}</div>`);
}
function assignSavedItem(item,listId){
 if(listId&&!state.collections.some(c=>c.id===listId))throw new Error(i18nText('Список не найден'));
 if(listId){state.settings.savedLists||={};const list=state.settings.savedLists[listId]||=[];if(!list.includes(item))list.push(item);}
 if(item.startsWith('post:')&&!state.bookmarks.includes(item.slice(5)))state.bookmarks.push(item.slice(5));
 if(item.startsWith('checklist:')){const checklist=state.settings.organizer.checklists.find(c=>c.id===item.slice(10));if(checklist)checklist.collectionId=listId;}
}
function forwardPublicationPicker(id){
 const post=byId(id);if(!canViewPublication(post))return;
 const destinations=chatItems().filter(canForwardPublicationTo);
 showSheet(i18nText('Переслать в чат'),`<div class="publication-forward-picker">${destinations.map(c=>`<button type="button" class="list-row" data-action="post-forward-to" data-id="${esc(c.id)}" data-post="${esc(id)}">${c.kind==='direct'?avatar(c):conversationMark(c)}<span class="grow"><h3>${esc(c.name)}</h3>${c.space?`<small class="muted">${esc(c.space.name)}</small>`:''}</span>${icon('forward','accent')}</button>`).join('')||empty(i18nText('Нет доступных чатов'),i18nText('Здесь появятся диалоги, в которые можно переслать публикацию.'),'chat')}</div>`);
}
function canForwardPublicationTo(chat){
 return ['direct','group'].includes(chat.kind)&&!chat.demoHidden&&(chat.kind==='direct'||canWriteConversation(state,chat))&&followsConversation(state,chat);
}
async function forwardPublication(el){
 const post=byId(el.dataset.post),chat=chatItems().find(c=>c.id===el.dataset.id);
 if(!canViewPublication(post)||!chat||!canForwardPublicationTo(chat))return;
 const source=publicationSource(post),role=roles().find(r=>r.id===(chat.roleId||'personal'))||roles()[0];
 const message={id:uid(),own:true,contactId:state.profile.id,sender:role.profile.name,roleId:role.id,text:(post.text||post.short?.title||i18nText('Публикация')).slice(0,4000),forwardedFrom:source?.name||lookupPerson(post.author,post.roleId).name,sourcePostId:post.id,image:post.short?.cover||post.images?.[0]||'',time:new Date().toLocaleTimeString(i18nLocale,{hour:'2-digit',minute:'2-digit'})};
 const history=state.messages[chat.id]||=[];history.push(message);
 try{await persist();}catch(error){state.messages[chat.id]=history.filter(m=>m.id!==message.id);throw error;}
 closeSheet();toast(i18nText('Переслано в «')+chat.name+'»');
}
const dashboardActions={
'app-menu':appMenu,
'toggle-dnd':toggleDoNotDisturb,
'contact-write':async el=>{ui.profile=el.dataset.id;ui.space=null;await actions['write-person']();},
'space-pin':el=>toggleSpacePin(el.dataset.id),
'space-pins-manage':manageSpacePins,
'space-directory-filter-menu':spaceDirectoryFilterMenu,
'space-directory-sort-menu':spaceDirectorySortMenu,
'space-directory-filter':el=>saveSpaceDirectory({filter:['all','owned','member'].includes(el.dataset.id)?el.dataset.id:'all'}),
'space-directory-sort':el=>saveSpaceDirectory({sort:['name','name-desc','activity'].includes(el.dataset.id)?el.dataset.id:'name'}),
'space-directory-reset':()=>{directoryQueries.spaces='';return saveSpaceDirectory({filter:'all'});},
'space-card-menu':el=>{if(!canManageSpaceDirectory())return;const space=state.spaces.find(x=>x.id===el.dataset.id);if(!space)return;showPopover(i18nText('Действия с пространством'),card(`${row(directoryPreferences().pinnedIds.includes(space.id)?i18nText('Открепить'):i18nText('Закрепить'),'','space-pin','pushpin',{id:space.id})}${row(i18nText('Открыть пространство'),'','space',space.icon,{id:space.id})}${row(followingUI.label,'','following-open','list',{id:space.id})}${row(i18nText('Ассистенты'),'','space-quick-assistants','sparkle',{id:space.id})}${canPublishSpace(space)?`${row(i18nText('Оформление и цвет'),'','space-quick-appearance','sliders',{id:space.id})}${row(i18nText('Логотип и карточка'),'','space-card-edit','image',{id:space.id})}${row(i18nText('Настроить пространство'),'','space-quick-edit','settings',{id:space.id})}`:''}`,'card-tight'));},
'space-quick-assistants':el=>assistantDirectory.actions['helper-open']({dataset:{context:'space',target:el.dataset.id}}),
'space-quick-appearance':el=>{ui.space=el.dataset.id;appearanceEditor();},
'space-quick-edit':el=>{ui.space=el.dataset.id;hubActions['hub-edit']();},
'dashboard-tab':el=>go('home',{homeTab:el.dataset.tab}),
'dashboard-market':el=>{
 const kind=['bots','miniapps','assistants'].includes(el.dataset.kind)?el.dataset.kind:'miniapps';
 toolsUI.open({kind,mine:false,query:'',tag:el.dataset.tag||'',official:false});
 go('home',{homeTab:'tools',toolKind:kind,toolsMine:false});
},
'dashboard-chat':el=>actions.chat(el),
'dashboard-home':()=>go('home'),
'dashboard-customize':dashboardCustomize,
'dashboard-shortcut':el=>dashboardOpenShortcut(el.dataset.key),
'asset-detail':el=>assetsUI.open(el.dataset.id),
'new-checklist':()=>showEditor(i18nText('Новый чек-лист'),i18nTemplate`<form class="stack" id="checklist-form">${field(i18nText('Название'),'title')}${listField(ui.savedList==='all'?'':ui.savedList)}<label class="field">Пункты — каждый с новой строки<textarea class="input" name="items" rows="6" maxlength="5000" required></textarea></label><p class="form-error" role="alert"></p><button class="button button-primary" type="submit">Создать</button></form>`),
'checklist-item':async el=>{const item=state.settings.organizer.checklists.find(c=>c.id===el.dataset.id)?.items[Number(el.dataset.index)];if(!item)return;item.done=!item.done;await persist();render();},
'edit-participation':el=>editParticipation(el.dataset.id),
'contact-options':contactOptions,
'contact-tag':el=>{ui.contactTag=el.dataset.tag;render();},
'contact-tags':el=>{const c=state.contacts.find(c=>c.id===el.dataset.id);if(c)showSheet(i18nText('Теги контакта'),i18nTemplate`<form class="stack" id="contact-tags-form" data-id="${esc(c.id)}"><h3>${esc(c.name)}</h3>${field(i18nText('Теги через запятую'),'tags',(c.tags||[]).join(', '))}<button type="submit" class="button button-primary">Сохранить</button></form>`);}
};

const refinementActions={
discover:()=>go('shorts'),
'saved-create':()=>showPopover(i18nText('Добавить в Сохранённое'),card(`${row(i18nText('Заметка'),'','new-note','note')}${row(i18nText('Чек-лист'),'','new-checklist','check')}${row(i18nText('Новый список'),'','new-collection','folder')}`,'card-tight')),
'post-save-list':el=>saveToList('post',el.dataset.id),
'app-back':appBack,
'profile-agents-catalog':()=>openAssistantCatalog(),
'tools-assistants':()=>openAssistantCatalog(true),
'saved-assign':async el=>{const before=structuredClone({bookmarks:state.bookmarks,lists:state.settings.savedLists||{},checklists:state.settings.organizer.checklists});assignSavedItem(el.dataset.item,el.dataset.id||'');try{await persist();}catch(error){state.bookmarks=before.bookmarks;state.settings.savedLists=before.lists;state.settings.organizer.checklists=before.checklists;throw error;}closeSheet();render();toast(el.dataset.id?i18nText('Сохранено в список'):i18nText('Сохранено'));},
'post-forward-to':forwardPublication,
'saved-checklist-menu':el=>saveToList('checklist',el.dataset.id),
'main-menu':mainMenu,
'profile-notifications':toggleProfileNotifications,
'open-saved':()=>go('home',{homeTab:'organizer',organizerTab:'all',savedList:'all'}),
'chat-filters':chatFiltersMenu,
'chats-header-expand':()=>chatHeaderMotion?.expand(),
'chats-header-search':()=>chatHeaderMotion?.search(),
'chat-filter-toggle':el=>{const key=el.dataset.filter;if(['mainOnly','awaitingReply'].includes(key))return saveChatFilters({[key]:!chatListFilters()[key]});},
'chat-filter-spaces':()=>{ui.chatFilterQuery='';chatSpaceFilterMenu();},
'chat-filter-back':chatFiltersMenu,
'chat-filter-space-toggle':el=>{const ids=chatListFilters().spaceIds,id=el.dataset.id;if(!contextSpaces(state.spaces,viewingContext()).some(s=>s.id===id))return;return saveChatFilters({spaceIds:ids.includes(id)?ids.filter(x=>x!==id):[...ids,id]},'spaces');},
'chat-filter-clear':el=>{const key=el.dataset.filter;if(key==='spaces')return saveChatFilters({spaceIds:[]},'');if(['mainOnly','awaitingReply'].includes(key))return saveChatFilters({[key]:false},'');},
'chat-filters-reset':()=>saveChatFilters({mainOnly:false,awaitingReply:false,spaceIds:[]}),
'new-story':()=>showSheet(i18nText('Моя история'),i18nTemplate`<form id="story-form" class="stack"><div id="story-preview"></div><label class="button">${icon('image')}Выбрать фото<input type="file" class="sr-only" id="story-image" accept="image/jpeg,image/png,image/webp"></label><label class="field">Подпись<textarea class="input" name="text" maxlength="500" rows="3"></textarea></label><p class="form-error" role="alert"></p><button class="button button-primary" type="submit">Опубликовать историю</button></form>`)
};

const polishActions={
'subprofile-help':()=>showSheet(i18nText('Что такое субпрофиль'),i18nTemplate`<div class="stack"><p class="text-body">Субпрофиль — ваша отдельная карточка для работы или сообщества: своё имя, фото, занятие и статус.</p><p class="text-body muted">Аккаунт остаётся один. Вы выбираете, каким профилем представляться в чате или пространстве. Видимость субпрофиля и доступ к основному профилю настраиваются отдельно.</p></div>`),
'contact-reset':()=>applyContactFilter({contactContext:'all',contactFilter:'all',contactTag:'all'}),
'contact-clear':el=>{const key={context:'contactContext',presence:'contactFilter',tag:'contactTag'}[el.dataset.kind];if(key)applyContactFilter({[key]:'all'});},
'contact-context-picker':()=>showPopover(i18nText('Контакты профиля'),`<div class="compact-picker">${roles().map(r=>`<button class="list-row" data-action="contact-context-choice" data-id="${esc(r.id)}" role="checkbox" aria-checked="${ui.contactContext===r.id}">${contextMark(r.id)}<span class="grow"><h3>${esc(r.profile.name)}</h3><small class="muted">${esc(identityDescription(r.profile,r.id==='personal'?i18nText('Основной профиль'):i18nText('Субпрофиль')))}</small></span>${ui.contactContext===r.id?icon('check','accent'):''}</button>`).join('')}</div>`),
'contact-context-choice':el=>applyContactFilter({contactContext:ui.contactContext===el.dataset.id?'all':el.dataset.id}),
'contact-contexts':el=>contactContextPicker(el.dataset.id),
'contact-context-toggle':el=>toggleContactContext(el.dataset.id,el.dataset.context),
'contact-remove':el=>setContactSaved(el.dataset.id,false),
'contact-save':el=>{const contact=state.contacts.find(c=>c.id===el.dataset.id);const chat=state.chats.find(c=>c.id===contact?.id&&c.kind==='direct');profileSharing.addContact(contact,chat?.roleId||contact?.myRoleId||viewingContext());},
'contact-presence':el=>applyContactFilter({contactFilter:el.dataset.id}),
'contact-group-menu':contactGroupMenu,
'contact-group':async el=>{ui.contactGroup=el.dataset.id;state.settings.contactGrouping=ui.contactGroup;closeSheet();render();await persist();},
'contact-tag-picker':()=>showPopover(i18nText('Теги контактов'),card(`${['all',...new Set(state.contacts.filter(c=>c.saved!==false).flatMap(c=>c.tags||[]))].map(id=>row(id==='all'?i18nText('Все теги'):id,'','contact-tag-choice','bookmark',{id},ui.contactTag===id?icon('check','accent'):'')).join('')}`,'card-tight')),
'contact-tag-choice':el=>applyContactFilter({contactTag:el.dataset.id}),
'space-card-edit':el=>{const s=state.spaces.find(s=>s.id===el.dataset.id);if(!canPublishSpace(s))return;showSheet(i18nText('Карточка пространства'),i18nTemplate`<form class="stack" id="space-card-form" data-id="${esc(s.id)}"><div class="row">${spaceMark(s)}<h3>${esc(s.name)}</h3></div><label class="button">${icon('image')}Загрузить логотип<input class="sr-only" type="file" id="space-logo-image" accept="image/jpeg,image/png,image/webp"></label><label class="button">${icon('image')}Загрузить фон карточки<input class="sr-only" type="file" id="space-card-image" accept="image/jpeg,image/png,image/webp"></label><label class="row"><input type="checkbox" name="clearCover">Убрать фон карточки</label><div id="space-art-preview"></div><p class="form-error" role="alert"></p><button class="button button-primary" type="submit">Сохранить</button></form>`);},
'share-post':el=>forwardPublicationPicker(el.dataset.id),
'message-attach':()=>{},
'voice-message':()=>{},
'conversation-menu':()=>{const c=chatInfo();showPopover(i18nText('Разговор'),`${state.contacts.find(p=>p.id===c.id)?.saved===false?row(i18nText('Добавить в контакты'),'','contact-save','adduser',{id:c.id}):''}${row(i18nText('Открыть профиль'),'','visitor','user',{id:c.id})}`);}
};

const conversationActions = {
 'folder-permissions':el=>folderPermissions(el.dataset.id),
 'member-role':el=>{ui.memberRole=el.dataset.id;render();},
 'chat-topic':el=>{if(!chatTopics().some(t=>t.id===el.dataset.id))return;go('chat',{topic:el.dataset.id,messageSearch:''});},
 'participation-preview':el=>go('profile',{profile:profileView(el.dataset.id),guest:false,profilePreview:false,profilePair:'',tab:'wall'}),
 'request-career':async()=>{const requests=state.settings.accessRequests||={};requests[ui.profile]||=[];if(!requests[ui.profile].includes('career'))requests[ui.profile].push('career');await persist();render();toast(i18nText('Запрос отмечен в прототипе'));},
 'contact-menu':el=>{const p=state.contacts.find(p=>p.id===el.dataset.id);if(p)showPopover(i18nText('Действия с контактом'),card(`${row(i18nText('Написать'),'','contact-write','chat',{id:p.id})}${row(i18nText('Открыть профиль'),'','visitor','user',{id:p.id})}${row(i18nText('В моих профилях'),'','contact-contexts','user',{id:p.id})}${row(i18nText('Изменить теги'),'','contact-tags','bookmark',{id:p.id})}${row(i18nText('Убрать из контактов'),'','contact-remove','close',{id:p.id})}`,'card-tight'));},
 'hub-material-category':el=>{if(!['all','document','checklist','media','link'].includes(el.dataset.id))return;ui.materialCategory=el.dataset.id;render();},
 'topic-layout-menu':()=>showPopover(i18nText('Расположение тем'),[['left',i18nText('Слева'),'list'],['top',i18nText('Сверху'),'grid'],['bottom',i18nText('Снизу'),'grid']].map(([id,label,mark])=>row(label,'','topic-layout',mark,{id},ui.roomLayout===id?icon('check','accent'):'')).join('')),
 'topic-layout':async el=>{if(!['left','top','bottom'].includes(el.dataset.id))return;ui.roomLayout=el.dataset.id;state.settings.roomLayout=ui.roomLayout;closeSheet();render();await persist();},
 'room-menu':()=>{const c=chatInfo();if(!canReadConversation(state,c))return;showPopover(c.name,`<div class="context-menu-group">${followingUI.menu(c)}</div><div class="context-menu-group">${row(i18nText('Поиск'),'','room-search','search')}${row(i18nText('Голоса'),'','room-boosts','bolt')}${row(i18nText('Пожаловаться'),'','room-report','shield')}</div>`);},
 'room-info':()=>{const s=currentSpace(),c=chatInfo();if(s&&canReadConversation(state,c))go('space',{space:s.id,spaceTab:'overview',roomSearch:'',spaceRoomSection:'all',spaceRoomUnread:false});},
 'room-search':()=>showSheet(i18nText('Поиск в чате'),i18nTemplate`<form id="room-search-form" class="stack">${field(i18nText('Сообщение'),'query',ui.messageSearch)}<button type="submit" class="button button-primary">Найти</button></form>`),
 'room-search-clear':()=>{ui.messageSearch='';render();},
};

const actions = {
 'app-language':()=>languageMenu(),
 'app-language-back':()=>languageMenuBack(),
 'app-language-select':el=>changeLanguage(el.dataset.language),
...shortActions,
...conversationActions,
...polishActions,
...refinementActions,
...dashboardActions,
...hubActions,
navigate: el => {const to=el.dataset.to;if(to==='profile')go('profile',{profile:state.profile.id,guest:false,profilePreview:false,profilePair:'',tab:'wall'});else go(to,to==='settings'?{settingsRole:ui.section==='profile'&&ownAuthor(ui.profile)?profileRoleId():ui.settingsRole}:to==='shorts'&&ui.section!=='shorts'?{shortActive:null}:{});},
'own-profile': () => go('profile',{profile:state.profile.id,guest:false,profilePreview:false,profilePair:'',tab:'wall'}),
visitor: el => {if(state.contacts.some(p=>p.id===el.dataset.id))go('profile',{profile:el.dataset.id,guest:true,profilePreview:false,profilePair:'',tab:'wall'});},
preview:()=>{if(ownsViewedProfile())go('profile',{guest:true,profilePreview:true,profilePair:'',tab:ui.tab});},
'profile-preview-exit':()=>{if(ui.profilePreview)go('profile',{guest:false,profilePreview:false,profilePair:'',tab:ui.tab});},
'profile-identity-picker':()=>{if(ownsViewedProfile())identityPicker('profile');},
'settings-identity-picker':()=>identityPicker('settings'),
'profile-identity-select':el=>{if(!roles().some(r=>r.id===el.dataset.id))return;if(el.dataset.mode==='settings')go('settings',{settingsRole:el.dataset.id});else go('profile',{profile:profileView(el.dataset.id),guest:false,profilePreview:false,profilePair:'',tab:'wall'});},
'role-picker':rolePicker,
'select-role':el=>selectRole(el.dataset.id),
'persona-assignment':el=>personaAssignment(el.dataset.id),
'profile-pair-switch':el=>{const related=relatedProfile();if(!related?.allowed||related.id!==el.dataset.id)return;go('profile',{profile:related.id,guest:ui.guest,profilePair:ui.guest?(ui.profile.startsWith('sub:')?ui.profile:ui.profilePair):'',tab:'wall'});},
'new-role':()=>editParticipation(),
'chat-folder':el=>{ui.folder=el.dataset.folder;render();},
'chat-tab':el=>go('chats',{chatTab:el.dataset.tab==='spaces'?'spaces':'conversations'}),
'contact-filter':el=>{ui.contactFilter=el.dataset.filter;render();},
story:el=>storyViewer(el.dataset.id),
'profile-tab':el=>{if(['notes','files'].includes(el.dataset.tab))return go('home',{homeTab:'organizer',organizerTab:el.dataset.tab,savedList:'all'});if(['personas','assistants'].includes(el.dataset.tab)&&!owner())return;if(el.dataset.tab==='spaces')directoryQueries.spaces='';go('profile',{tab:el.dataset.tab||'wall'});},

'edit-profile':editProfile,
'edit-career':editCareer,
privacy,
'new-post':()=>newPost(),
share:()=>share(),
'share-space':()=>share('space'),
'hub-subscription-menu':el=>{const s=state.spaces.find(s=>s.id===el.dataset.id);if(!isSpaceMember(s)||s.membership==='owner')return;showPopover(i18nText('Участие в пространстве'),row(i18nText('Выйти из пространства'),'','following-leave','logout',{id:s.id}));},
copy:el=>copy(el.dataset.text),
external:el=>{const url=el.dataset.url;if(!/^https?:\/\//i.test(url))return;if(telegram?.openLink)telegram.openLink(url);else window.open(url,'_blank','noopener,noreferrer');},
like:async el=>{const p=byId(el.dataset.id);p.liked=!p.liked;p.likes+=p.liked?1:-1;haptic();refreshPost(p);await persist();},
bookmark:el=>{if(canViewPublication(byId(el.dataset.id)))saveToList('post',el.dataset.id);},
'bookmark-remove':async el=>{const id=el.dataset.id,before=structuredClone({bookmarks:state.bookmarks,lists:state.settings.savedLists||{}});state.bookmarks=state.bookmarks.filter(x=>x!==id);for(const list of Object.keys(state.settings.savedLists||{}))state.settings.savedLists[list]=state.settings.savedLists[list].filter(item=>item!=='post:'+id);try{await persist();}catch(error){state.bookmarks=before.bookmarks;state.settings.savedLists=before.lists;throw error;}closeSheet();refreshPost(byId(id));toast(i18nText('Запись убрана из сохранённого'));},
comments:el=>publicationDiscussion.open(el.dataset.id),
photo:el=>photo(el.dataset.src),
follow:async()=>{const id=person().id;if(id===state.profile.id)return;state.following=state.following.includes(id)?state.following.filter(x=>x!==id):[...state.following,id];render();await persist();toast(state.following.includes(id)?i18nText('Вы подписались'):i18nText('Подписка отменена'));},
'post-menu':el=>{const p=byId(el.dataset.id);showSheet(i18nText('Запись'),card(`${row(i18nText('Сохранить в заметки'),'','post-save-note','note',{id:p.id})}${row(i18nText('Поделиться'),'','share-post','forward',{id:p.id})}${row(i18nText('В список'),'','post-save-list','folder',{id:p.id})}${row(state.bookmarks.includes(p.id)?i18nText('Убрать из сохранённого'):i18nText('Сохранить запись'),'',state.bookmarks.includes(p.id)?'bookmark-remove':'bookmark','bookmark',{id:p.id})}${(ownAuthor(p.author)||canPublishSpace(state.spaces.find(s=>s.id===p.spaceId))&&p.author==='hub:'+p.spaceId)?row(i18nText('Удалить запись'),'','delete-post','trash',{id:p.id}):''}`,'card-tight'));},
'delete-post':async el=>{state.posts=state.posts.filter(p=>p.id!==el.dataset.id);for(const s of state.spaces)if(s.hub)s.hub.posts=s.hub.posts.filter(p=>p.id!==el.dataset.id);closeSheet();render();await persist();toast(i18nText('Запись удалена'));},
'open-to-work':async()=>{state.profile.openToWork=!state.profile.openToWork;render();await persist();},
setting:async el=>{const key=el.dataset.key;if(!['notifications'].includes(key))return;state.settings[key]=!state.settings[key];el.setAttribute('aria-checked',state.settings[key]);await persist();},
'new-note':el=>noteSheet('',el?.dataset.collection || ''),
note:el=>noteSheet(el.dataset.id),
'delete-note':async el=>{state.notes=state.notes.filter(n=>n.id!==el.dataset.id);closeSheet();render();await persist();toast(i18nText('Заметка удалена'));},
'all-spaces':()=>go('chats',{chatTab:'spaces'}),
'space-join':el=>joinSpace(el.dataset.id,el),
space:el=>{if(state.spaces.some(s=>s.id===el.dataset.id))go('space',{space:el.dataset.id,spaceTab:'overview',roomSearch:'',spaceRoomSection:'all',spaceRoomUnread:false,materialCategory:'all',memberSearch:'',memberRole:'all'});},
'space-tab':el=>go('space',{spaceTab:el.dataset.tab==='events'?'feed':el.dataset.tab==='chats'?'overview':el.dataset.tab}),
'new-space':newSpace,
chat:async el=>{const chat=chatItems(true).find(c=>c.id===el.dataset.id);if(!chat||!canReadConversation(state,chat))return;const meta=state.chats.find(c=>c.id===chat.id);if(meta?.unread)meta.unread=0;await persist();go('chat',{chat:chat.id,space:chat.spaceId||null,previous:ui.section,messageSearch:'',topic:'general'});},
'write-person':async()=>openPersonChat(person().id),
'chat-back':appBack,
saved:()=>go('home',{homeTab:'organizer',organizerTab:'saved',savedList:'all'}),
collections:()=>showSheet(i18nText('Подборки'),`<div class="stack">${card(state.collections.map(c=>row(c.name,i18nText('Сохранённые материалы'),'collection','bookmark',{id:c.id})).join(''),'card-tight')}${btn(i18nText('Новая подборка'),'new-collection','plus','button-primary button-block')}</div>`),
collection:el=>savedUI.actions['saved-list'](el),
project:el=>showSheet(el.dataset.id==='nova'?i18nText('Nova — трекер привычек'):i18nText('Trail — путешествия'),i18nTemplate`<div class="stack"><img src="assets/${el.dataset.id==='nova'?'workspace':'cover'}.jpg" alt="Обложка проекта" class="image-preview">${card(i18nTemplate`<h3>${el.dataset.id==='nova'?i18nText('Маленькие шаги каждый день'):i18nText('Большое начинается с маршрута')}</h3><p class="text-body muted mt-sm">Исследование, прототипирование и визуальный язык цифрового продукта. Проект из демонстрационного портфолио.</p>`)}${btn(i18nText('Открыть пространство проекта'),'space','layers','button-primary',{id:el.dataset.id==='nova'?'personal':'travel'})}</div>`),
recommendations:()=>showSheet(i18nText('Рекомендации'),card(i18nTemplate`<div class="row">${avatar(colleague())}<div><h3>${esc(colleague().name)}</h3><small class="muted">${esc(colleague().occupation)}</small></div></div><p class="text-body muted mt-lg">Очень внимательный подход к деталям и к тому, как люди пользуются продуктом. С Линой приятно работать над сложными задачами.</p>`)),
collaborate:()=>{},
call:()=>{},
dismiss:el=>{if(el===eventTarget)closeSheet();},
'close-sheet':closeSheet
};
let eventTarget;
document.addEventListener('click',async event=>{
  eventTarget=event.target;
  const el=event.target.closest('[data-action]');
  if(!el||el.getAttribute('aria-disabled')==='true')return;
  const short=el.closest('[data-short]');if(short)ui.shortActive=short.dataset.short;
  const action=actions[el.dataset.action];
  if(!action)return;
  const isMessage=el.dataset.action==='message-actions-menu';
  if(isMessage&&(event.target.closest('a')||window.getSelection()?.toString()))return;
  const rect=isMessage&&event.detail?{left:event.clientX,right:event.clientX,top:event.clientY,bottom:event.clientY}:el.getBoundingClientRect();
  actionAnchor={element:el,rect,action:el.dataset.action};
  if(el.closest('.context-menu')&&!['app-language','app-language-back'].includes(el.dataset.action))closeSheet();
  if(el.dataset.action==='profile-tab'&&overlays.contains(el))closeSheet();
  try{await action(el);}catch(error){toast(error.message || i18nText('Не удалось сохранить. Попробуйте ещё раз.'));}finally{actionAnchor=null;}
});
document.addEventListener('contextmenu',event=>{
  const bubble=event.target.closest('.bubble[data-action="message-actions-menu"]');
  if(!bubble||event.target.closest('button,a,input,textarea'))return;
  event.preventDefault();
  window.getSelection()?.removeAllRanges();
  bubble.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:event.clientX,clientY:event.clientY,detail:1}));
});
document.addEventListener('input',event=>{
 if(event.target.id==='chat-filter-space-search'){ui.chatFilterQuery=event.target.value;const results=document.getElementById('chat-filter-space-results');if(results)results.innerHTML=chatSpaceFilterRows();return;}
 publicationDiscussion.onInput(event);
 if(followingUI.onInput(event)||giftsUI.onInput(event)||publicationUI.onInput(event)||toolsUI.onInput(event)||savedUI.onInput?.(event)||assistantDirectory.onInput(event))return;
 if(event.target.id==='directory-search'){
  const input=event.target,scope=input.dataset.scope,value=input.value;directoryQueries[scope]=value;render();const next=document.getElementById('directory-search');next?.focus({preventScroll:true});return;
 }
 if(event.target.id==='member-search'){ui.memberSearch=event.target.value;document.getElementById('member-results').innerHTML=hubMemberList(currentSpace());return;}
 if(event.target.name==='message')return;
  if(event.target.id==='cover-position'&&ui.appearanceDraft){
    ui.appearanceDraft.position=Number(event.target.value);
    for(const image of document.querySelectorAll('.hub-cover'))image.style.objectPosition=`50% ${ui.appearanceDraft.position}%`;
    return;
  }
  if(event.target.id==='hub-search'){
    ui.roomSearch=event.target.value;
    const s=currentSpace(),target=document.getElementById('hub-room-results');
    if(s&&target)target.innerHTML=hubRoomResults(s);
    return;
  }
  if(event.target.id!=='search')return;
  ui.search=event.target.value;
  const target=document.getElementById('search-results');
  if(target)target.innerHTML=ui.section==='contacts'?contactList(event.target.value):chatsList(event.target.value);
});
document.addEventListener('change',async event=>{
 if(event.target.name==='gradientColor'&&['participation-form','role-form'].includes(event.target.form?.id)){event.target.form.querySelector('#profile-avatar-preview').style.setProperty('--identity-gradient',contextGradient('preview',[{id:'preview',gradientColor:event.target.value}]));return;}
 if(event.target.name==='audience'&&event.target.form?.id==='profile-privacy-form'){const scopes=event.target.form.querySelector('.profile-contact-scopes');scopes.hidden=event.target.value!=='contacts';scopes.disabled=scopes.hidden;positionSheet();return;}
 if(event.target.id==='profile-contact-role'){profileSharing.updateContactIdentity(event.target.form);positionSheet();return;}
 if(followingUI.onChange(event)||giftsUI.onChange(event)||publicationUI.onChange(event)||toolsUI.onChange(event)||savedUI.onChange?.(event))return;
 if(['space-logo-image','space-card-image'].includes(event.target.id)){
  const input=event.target,file=input.files[0];if(!file)return;const form=input.closest('form');form.dataset.uploading='1';
  try{const src=await uploadImage(file);
   form.dataset[input.id==='space-logo-image'?'logo':'cover']=src;form.querySelector('#space-art-preview').innerHTML=i18nTemplate`<img class="image-preview" src="${esc(src)}" alt="Предпросмотр">`;
  }catch(e){toast(e.message);}finally{delete form.dataset.uploading;}return;
 }
if(event.target.id==='story-image'){const form=event.target.closest('form'),file=event.target.files[0];if(!file)return;form.dataset.uploading='1';try{form.dataset.image=await uploadImage(file);form.querySelector('#story-preview').innerHTML=i18nTemplate`<img class="image-preview" src="${esc(form.dataset.image)}" alt="Предпросмотр истории">`;}catch(e){toast(e.message);}finally{delete form.dataset.uploading;}return;}});
document.addEventListener('keydown',event=>{
  if(event.target.matches('.bubble[data-action="message-actions-menu"]')&&['Enter',' ','ContextMenu'].includes(event.key)){
    event.preventDefault();event.target.click();return;
  }
  if(event.key==='Escape'){if(overlays.childElementCount)closeSheet();else if(ui.shortImmersive)exitShorts();}
  if(event.key!=='Tab'||!overlays.childElementCount)return;
  const targets=[...overlays.querySelectorAll('button:not(:disabled),input:not([type=file]),textarea,select,a[href],[tabindex="0"]')].filter(el=>!el.closest('[inert],[hidden]'));
  if(!targets.length)return;
  if(!targets.includes(document.activeElement)){event.preventDefault();(event.shiftKey?targets.at(-1):targets[0]).focus();return;}
  if(event.shiftKey&&document.activeElement===targets[0]){event.preventDefault();targets.at(-1).focus();}
  if(!event.shiftKey&&document.activeElement===targets.at(-1)){event.preventDefault();targets[0].focus();}
});

async function uploadImage(file) {
  if(file.size>5*1024*1024)throw new Error(i18nText('Выберите фотографию до 5 МБ'));
  const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=reject;reader.readAsDataURL(file);});
  return (await api('/api/upload','POST',{data,name:file.name})).url;
}
document.addEventListener('change',async event=>{
 const editor=event.target.closest('#publication-form');
 if(editor&&['publication-format','publication-source','publication-audience','publication-list-style'].includes(event.target.id)){
  if(editor.dataset.uploading){toast(i18nText('Дождитесь загрузки фотографий'));event.target.value=event.target.id==='publication-format'?ui.publicationDraft.format:event.target.id==='publication-source'?ui.publicationDraft.spaceId:event.target.id==='publication-list-style'?ui.publicationDraft.listStyle:ui.publicationDraft.audience;return;}
  capturePublicationDraft(editor);const draft=ui.publicationDraft;
  if(event.target.id==='publication-format'){draft.format=event.target.value;renderPostComposer();}
  else if(event.target.id==='publication-source'){draft.spaceId=event.target.value;draft.audience=sourceAudienceOptions(draft.spaceId)[0][0];draft.allowRecommendations=draft.audience==='public';renderPostComposer();}
  else if(event.target.id==='publication-list-style'){draft.listStyle=event.target.value;editor.dataset.listStyle=event.target.value;}
  else{draft.audience=event.target.value;const box=editor.elements.allowRecommendations;box.disabled=draft.audience!=='public';if(box.disabled){box.checked=false;draft.allowRecommendations=false;}}
  return;
 }
 if(event.target.id==='publication-images'){
  const form=editor,draft=ui.publicationDraft,files=[...event.target.files].slice(0,(['guide','serial'].includes(draft.format)?20:3)-draft.images.length);if(!files.length)return;
  const submit=form.querySelector('[type=submit]');form.dataset.uploading='true';submit.disabled=true;
  try{for(const file of files){const src=await uploadImage(file);if(!form.isConnected||ui.publicationDraft!==draft)return;draft.images.push(src);form.querySelector('#publication-images-preview').innerHTML=publicationImages(draft);}}
  catch(error){if(form.isConnected)form.querySelector('.form-error').textContent=error.message;}
  finally{delete form.dataset.uploading;submit.disabled=false;event.target.value='';}return;
 }
  if(event.target.id==='profile-avatar-image'){
    const file=event.target.files[0],form=event.target.closest('form');if(!file)return;
    const submit=form.querySelector('[type=submit]');form.dataset.uploading='true';submit.disabled=true;
    try{const src=await uploadImage(file);if(!form.isConnected)return;form.dataset.avatar=src;form.querySelector('#profile-avatar-preview').innerHTML=avatar({...((form.dataset.id&&roles().find(r=>r.id===form.dataset.id)?.profile)||state.profile),avatar:src},form.closest('.subprofile-editor')?'avatar-lg':'');}
    catch(error){if(form.isConnected)form.querySelector('.form-error').textContent=error.message||i18nText('Не удалось загрузить аватар');}
    finally{delete form.dataset.uploading;submit.disabled=false;}return;
  }

});
document.addEventListener('submit',async event=>{
  if(event.target.id==='following-form'){await followingUI.onSubmit(event);return;}
  if(['message-form','collaborate-form'].includes(event.target.id)){event.preventDefault();return;}
  if(event.target.id==='note-source-list-form'){await messageTools.onSubmit(event);return;}
  if(event.target.id==='publication-comment-form'){await publicationDiscussion.onSubmit(event);return;}
  if(giftsUI.onSubmit(event))return;
  if(event.target.id.startsWith('cocoon-')){event.preventDefault();try{await cocoonUI.onSubmit?.(event);}catch(error){toast(error.message||i18nText('Не удалось сохранить узел'));}return;}
  if(event.target.id.startsWith('assistant-')){event.preventDefault();try{await assistantDirectory.onSubmit(event);}catch(error){toast(error.message||i18nText('Не удалось сохранить подключение'));}return;}
  const form=event.target;
  if(form.id==='room-search-form'){event.preventDefault();ui.messageSearch=new FormData(form).get('query').trim();closeSheet();render();return;}
  if(!['profile-privacy-form','profile-contact-form','space-pins-form','dashboard-preferences-form','publication-form','space-card-form','story-form','participation-form','checklist-form','contact-tags-form','profile-form','career-form','note-form','space-form','collection-form','role-form','persona-assignment-form'].includes(form.id)&&!form.id.startsWith('hub-'))return;
  event.preventDefault();
  const values=Object.fromEntries(new FormData(form)),error=form.querySelector('.form-error'),submit=form.querySelector('[type=submit]');
  if(error)error.textContent='';submit.disabled=true;
  try{
    if(form.id==='profile-privacy-form'){
      const id=form.dataset.role;if(!identityContexts().includes(id))throw new Error(i18nText('Профиль не найден'));
      const target=id==='personal'?state.settings:(state.roles.find(r=>r.id===id).profile.preferences||={}),previous=structuredClone(target),data=new FormData(form);
      const audience=['everyone','contacts','nobody'].includes(values.audience)?values.audience:'nobody';
      target.profileAccess={audience,contextIds:audience==='contacts'?data.getAll('contextId').filter(context=>identityContexts().includes(context)):profileAccess(target,identityContexts()).contextIds};
      for(const key of id==='personal'?['publicProfile','showCareer','showSpaces']:['showSpaces','showMainProfile'])target[key]=data.has(key);
      try{await persist();}catch(error){for(const key of Object.keys(target))delete target[key];Object.assign(target,previous);throw error;}
      closeSheet();render();toast(i18nText('Приватность сохранена'));return;
    }
    if(form.id==='profile-contact-form'){
      const contact=state.contacts.find(c=>c.id===form.dataset.id);if(!contact||!identityContexts().includes(values.roleId))throw new Error(i18nText('Выберите профиль'));
      const previous=structuredClone(contact),chat=state.chats.find(c=>c.id===contact.id&&c.kind==='direct'),previousRole=chat?.roleId;contact.saved=true;contact.myRoleId=values.roleId;contact.contextIds=[...new Set([...contactContexts(contact),values.roleId])];if(chat)chat.roleId=values.roleId;
      try{await persist();}catch(error){for(const key of Object.keys(contact))delete contact[key];Object.assign(contact,previous);if(chat){if(previousRole===undefined)delete chat.roleId;else chat.roleId=previousRole;}throw error;}
      closeSheet();render();return;
    }
    if(form.id==='space-pins-form'){if(!canManageSpaceDirectory())throw new Error(i18nText('Закрепления доступны в вашем списке пространств'));const selected=new Set(new FormData(form).getAll('pinned')),visible=new Set(contextSpaces(state.spaces,form.dataset.context).map(s=>s.id)),ids=[...directoryPreferences().pinnedIds,...state.spaces.map(s=>s.id)].filter(id=>(visible.has(id)?selected.has(id):directoryPreferences().pinnedIds.includes(id))&&state.spaces.some(s=>s.id===id));await saveSpaceDirectory({pinnedIds:[...new Set(ids)]});return;}
    if(form.id==='dashboard-preferences-form'){await saveDashboardPreferences(form);return;}
    if(form.id==='publication-form'){
      if(form.dataset.uploading)throw new Error(i18nText('Дождитесь загрузки обложки'));
      const format=form.dataset.format,spec=publicationFormats.find(f=>f[0]===format),title=(values.title||'').trim(),subtitle=(values.subtitle||'').trim(),body=(values.body||'').trim(),images=[...ui.publicationDraft.images],name=title||body.split('\n')[0].slice(0,80)||i18nText('Фотографии');
      if(!spec)throw new Error(i18nText('Выберите формат'));
      if(images.length>(['guide','serial'].includes(format)?20:3))throw new Error(i18nText('Для этого формата оставьте не более трёх фото'));
      if(format!=='record'&&!title)throw new Error(i18nText('Добавьте заголовок'));
      const items=(values.items||'').split('\n').map(x=>x.trim()).filter(Boolean).slice(0,30),parts=body.split(/\n\s*---\s*\n/).map(x=>x.trim()).filter(Boolean).slice(0,20);
      const first={label:i18nText('Начало'),title:format==='record'?title:name,body:subtitle};
      let slides=[first];
      let eventContent=null;
      if(format==='record'){
        if(!title&&!body&&!images.length)throw new Error(i18nText('Добавьте текст или фотографию'));
        if(values.presentation==='quote'&&!title&&!body)throw new Error(i18nText('Добавьте текст цитаты'));first.body=body;
      }else if(format==='event'){
        const date=values.eventDate+'T'+values.eventTime;
        if(!values.eventDate||!values.eventTime||!Number.isFinite(new Date(date).getTime()))throw new Error(i18nText('Укажите дату и время'));
        if(!values.eventLocation.trim()||!body)throw new Error(i18nText('Укажите место и описание мероприятия'));
        eventContent={date,location:values.eventLocation.trim(),description:body,attending:false,timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone};first.subtitle=subtitle;first.body=body;
      }else if(format==='poll'){
        if(items.length<2)throw new Error(i18nText('Добавьте хотя бы два варианта'));
        first.body=[subtitle,body].filter(Boolean).join('\n\n');first.choices=items.slice(0,8).map(text=>({text,votes:0}));
      }else if(format==='perspectives'){
        if(!values.firstTitle.trim()||!values.secondTitle.trim()||!values.firstArgument.trim()||!values.secondArgument.trim())throw new Error(i18nText('Опишите обе точки зрения'));
        first.body=[subtitle,body].filter(Boolean).join('\n\n');first.views=[{title:values.firstTitle.trim(),argument:values.firstArgument.trim()},{title:values.secondTitle.trim(),argument:values.secondArgument.trim()}];
      }else if(format==='checklist'){
        if(!items.length)throw new Error(i18nText('Добавьте пункты'));first.items=items;first.body=[subtitle,body].filter(Boolean).join('\n\n');
      }else if(format==='collection'){
        first.body=[subtitle,body].filter(Boolean).join('\n\n');
        const fields=new FormData(form),titles=fields.getAll('collectionTitle'),metas=fields.getAll('collectionMeta'),details=fields.getAll('collectionDetail');
        first.books=titles.map((title,i)=>({title:String(title).trim(),meta:String(metas[i]||'').trim(),description:String(details[i]||'').trim(),image:images[0]||''}));
        if(first.books.length<2||first.books.some(item=>!item.title||!item.description))throw new Error(i18nText('Добавьте хотя бы два элемента с названием и подробностями'));
        slides.push(...first.books.map(book=>({label:book.title,title:book.title,cover:book.image,body:[book.meta,book.description].filter(Boolean).join('\n\n')})));
      }else if(format==='thought'){
        if(!body)throw new Error(i18nText('Добавьте текст мысли'));first.body=[subtitle,body].filter(Boolean).join('\n\n');
      }else{
        if(!body)throw new Error(i18nText('Добавьте текст'));
        const pages=parts.map((part,i)=>{const [heading,...rest]=part.split('\n');return {label:format==='guide'?i18nText('Шаг ')+(i+1):format==='serial'?i18nText('Эпизод ')+(i+1):i18nText('Страница ')+(i+1),title:rest.length?heading:(i===0?name:i18nText('Продолжение')),body:rest.length?rest.join('\n').trim():part,...(['guide','serial'].includes(format)&&images[i]?{cover:images[i]}:{})};});
        slides=format==='serial'?pages:[first,...pages];
      }
      const space=state.spaces.find(s=>s.id===form.dataset.space);
      if(form.dataset.space&&!canPublishSpace(space))throw new Error(i18nText('Нет прав на публикацию от лица пространства'));
      if(!sourceAudienceOptions(form.dataset.space).some(([id])=>id===values.audience))throw new Error(i18nText('Выберите аудиторию публикации'));
      const id=uid(),post={id,author:space?'hub:'+space.id:state.profile.id,roleId:space?.roleId||'personal',audience:values.audience,allowRecommendations:values.audience==='public'&&values.allowRecommendations==='on',text:[title,subtitle,body,items.join('\n'),...(format==='collection'?first.books.map(b=>[b.title,b.meta,b.description].join('\n')):format==='perspectives'?first.views.map(v=>v.title+'\n'+v.argument):[])].filter(Boolean).join('\n\n'),time:i18nText('Только что'),images,likes:0,liked:false,comments:[],views:'1',short:{format,type:spec[1],title:name,cover:images[0]||'',...(format==='record'?{presentation:values.presentation==='quote'?'quote':'plain'}:{}),...(format==='checklist'?{listStyle:form.dataset.listStyle||'checks'}:{}),slides,order:Math.min(0,...shortPosts().map(p=>p.short.order||0))-1}};
      initializePerspectives(post.short);
      if(eventContent)post.event=eventContent;
      if(space){post.spaceId=space.id;post.roleId=space.roleId;}
      const posts=space?space.hub.posts:state.posts;posts.unshift(post);
      try{await persist();}catch(error){const index=posts.findIndex(p=>p.id===id);if(index>=0)posts.splice(index,1);throw error;}
      ui.publicationDraft=null;closeSheet();
      if(space)go('space',{space:space.id,spaceTab:'feed'});else go('profile',{profile:state.profile.id,guest:false,tab:'wall'});
      toast(i18nText('Публикация на стене'));return;
    }
    if(form.id.startsWith('hub-')){
      const s=currentSpace();if(!s)throw new Error(i18nText('Откройте пространство заново'));
      if(!canPublishSpace(s))throw new Error(i18nText('Управление пространством доступно только администрации'));
      if(form.id==='hub-appearance-form'){
        if(ui.coverUploading)throw new Error(i18nText('Дождитесь загрузки обложки'));
        if(ui.appearanceDraft?.spaceId!==s.id)throw new Error(i18nText('Откройте оформление заново'));
        const previous=s.hub.appearance,{palette,mode,cover,position}=hubAppearance(s);
        s.hub.appearance={palette,mode,cover,position};
        try{await persist();}catch(error){if(previous)s.hub.appearance=previous;else delete s.hub.appearance;throw error;}
        closeSheet();toast(i18nText('Оформление сохранено'));return;
      }
      if(form.id==='hub-access-form'){
       const folder=s.hub.folders.find(f=>f.id===form.dataset.id);if(!folder)throw new Error(i18nText('Папка не найдена'));
       const selected=new FormData(form).getAll('roles');
       if(values.audience==='roles'&&!selected.length)throw new Error(i18nText('Выберите хотя бы одну роль'));
       folder.access={audience:values.audience,roles:selected,write:values.write,inherit:values.inherit==='on'};folder.private=values.audience==='roles';
       await persist();closeSheet();render();toast(i18nText('Доступ сохранён'));return;
      }
      if(!values.name?.trim())throw new Error(i18nText('Укажите название'));
      const name=values.name.trim();
      if(form.id==='hub-topic-form'){await saveHubTopic(s,values.chatId,name);return;}
      if(form.id==='hub-folder-form'){
        const old=s.hub.folders.find(f=>f.id===form.dataset.id),folder={id:old?.id||uid(),name,parentId:values.parentId||'',private:old?.private||false,chatIds:old?.chatIds||[]};
        if(old)Object.assign(old,folder);else s.hub.folders.push(folder);ui.spaceTab='chats';ui.roomSearch='';ui.spaceRoomSection='all';
      }else if(form.id==='hub-room-form'){
        const folder=s.hub.folders.find(f=>f.id===values.folderId);if(!folder)throw new Error(i18nText('Сначала создайте раздел'));
        const id=uid();s.chats.push({id,name,text:''});folder.chatIds.push(id);folder.collapsed=false;
        state.chats.push({id,roleId:s.roleId||'personal',kind:values.kind==='channel'?'channel':'group',spaceId:s.id,unread:0,order:Date.now()});ui.spaceTab='chats';ui.roomSearch='';ui.spaceRoomSection='all';
      }else if(form.id==='hub-material-form'){
        if(!values.content.trim())throw new Error(i18nText('Добавьте содержание'));
        if(values.kind==='link'&&!/^https?:\/\//i.test(values.content.trim()))throw new Error(i18nText('Укажите ссылку с https://'));
        ui.materialCategory=['link','checklist'].includes(values.kind)?values.kind:'document';
        s.hub.materials.unshift({id:uid(),title:name,kind:['checklist','link'].includes(values.kind)?values.kind:'document',content:values.content.trim(),items:values.content.split('\n').map(x=>x.trim()).filter(Boolean).map(text=>({text,done:false})),pinned:false});ui.spaceTab='files';
      }else if(form.id==='hub-edit-form'){
        s.name=name;s.description=values.description.trim();s.hub.about=values.about.trim();s.visibility=values.visibility==='public'?'public':'private';ui.spaceTab='about';
      }
      await persist();go('space');toast(i18nText('Сохранено'));return;
    }
    if(form.id==='persona-assignment-form'){
      const s=state.spaces.find(s=>s.id===form.dataset.space),r=roles().find(r=>r.id===values.personaId);
      if(!s||!r)throw new Error(i18nText('Выберите представление'));
      s.roleId=r.id;if(s.membership==='owner'&&values.title?.trim())s.role=values.title.trim();
      for(const c of state.chats)if(c.spaceId===s.id&&c.kind!=='direct')c.roleId=r.id;
      for(const post of [...state.posts,...(s.hub?.posts||[])])if(post.spaceId===s.id||s.hub?.posts.includes(post))post.roleId=r.id;
      await persist();closeSheet();
      render();
      toast(i18nText('Представление сохранено'));return;
    }
    if(form.id==='space-card-form'){
      if(form.dataset.uploading)throw new Error(i18nText('Дождитесь загрузки изображения'));
      const space=state.spaces.find(s=>s.id===form.dataset.id);if(!canPublishSpace(space))throw new Error(i18nText('Настройки пространства доступны только администрации'));
      if(form.dataset.logo)space.logo=form.dataset.logo;
      if(values.clearCover==='on')delete space.cardCover;else if(form.dataset.cover)space.cardCover=form.dataset.cover;
      await persist();closeSheet();render();return;
    }
    if(form.id==='story-form'){
      if(form.dataset.uploading)throw new Error(i18nText('Дождитесь загрузки'));
      if(!form.dataset.image)throw new Error(i18nText('Выберите фотографию'));
      state.stories.unshift({id:uid(),contactId:state.profile.id,roleId:activeRole().id,image:form.dataset.image,text:values.text.trim(),time:i18nText('Только что'),seen:false});
      await persist();closeSheet();render();return;
    }
    if(form.id==='participation-form'){
      const r=state.roles.find(r=>r.id===form.dataset.id);if(!r)return;
      if(!values.name.trim())throw new Error(i18nText('Укажите имя'));
      if(form.dataset.uploading)throw new Error(i18nText('Дождитесь загрузки аватара'));
      const previous=structuredClone(r);r.presentationEdited=true;
      r.profile.name=values.name.trim();r.profile.occupation=values.occupation.trim();r.profile.bio=values.bio.trim();r.profile.avatar=form.dataset.avatar||roles().find(role=>role.id===r.id)?.profile.avatar||'';if(form.dataset.avatar)r.avatarEdited=true;
      if(/^#[0-9a-f]{6}$/i.test(values.gradientColor||''))r.gradientColor=values.gradientColor;
      try{await persist();}catch(error){for(const key of Object.keys(r))delete r[key];Object.assign(r,previous);throw error;}closeSheet();render();toast(i18nText('Субпрофиль сохранён'));return;
    }
    if(form.id==='checklist-form'){
      const items=values.items.split('\n').map(x=>x.trim()).filter(Boolean).slice(0,100);
      if(!values.title.trim()||!items.length)throw new Error(i18nText('Добавьте название и пункты'));
      state.settings.organizer.checklists.unshift({id:uid(),title:values.title.trim(),collectionId:values.collectionId||'',items:items.map(text=>({text,done:false}))});
      await persist();closeSheet();render();return;
    }
    if(form.id==='contact-tags-form'){
      const c=state.contacts.find(c=>c.id===form.dataset.id);if(!c)return;
      c.tags=[...new Set(values.tags.split(',').map(x=>x.trim()).filter(Boolean))].slice(0,12);
      await persist();closeSheet();render();return;
    }
    if(form.id==='profile-form'){
      if(form.dataset.role!=='personal')throw new Error(i18nText('Профиль не найден'));
      if(!values.name.trim())throw new Error(i18nText('Введите имя'));
      if(form.dataset.uploading)throw new Error(i18nText('Дождитесь загрузки аватара'));
      const previous=structuredClone(state.profile),usernames=state.roles.map(r=>r.profile.username);
      const tags=interestSelection(state.profile,new FormData(form).getAll('interest'));
      for(const key of ['name','username','bio','about','city','occupation','website'])state.profile[key]=values[key].trim();
      state.profile.interestTags=tags;
      for(const r of state.roles)r.profile.username=state.profile.username;
      if(form.dataset.avatar)state.profile.avatar=form.dataset.avatar;
      try{await persist();}catch(error){state.profile=previous;state.roles.forEach((r,i)=>{r.profile.username=usernames[i];});throw error;}
      closeSheet();render();return;
    }
    if(form.id==='career-form'){
      state.profile.experience[0]={title:values.title.trim(),company:values.company.trim(),period:values.period.trim()};
      state.profile.skills=values.skills.split(',').map(s=>s.trim()).filter(Boolean).slice(0,20);
      await persist();closeSheet();render();toast(i18nText('Карьера обновлена'));
    }
    if(form.id==='note-form'){
      if(!values.name.trim())throw new Error(i18nText('Добавьте заголовок'));
      const n={...state.notes.find(n=>n.id===form.dataset.id),id:form.dataset.id||uid(),roleId:state.notes.find(n=>n.id===form.dataset.id)?.roleId||state.collections.find(c=>c.id===values.collectionId)?.roleId||'personal',title:values.name.trim(),text:values.text.trim(),updated:i18nText('Сегодня'),collectionId:values.collectionId || ''};
      const index=state.notes.findIndex(x=>x.id===n.id);if(index>=0)state.notes[index]=n;else state.notes.unshift(n);
      ui.organizerTab='notes';ui.savedList=values.collectionId||'all';await persist();go('home',{homeTab:'organizer'});toast(i18nText('Заметка сохранена'));
    }
    if(form.id==='space-form'){
      if(!values.name.trim())throw new Error(i18nText('Введите название'));
      const roleId=roles().some(r=>r.id===values.roleId)?values.roleId:'personal';
      const id=uid();state.spaces.push({id,roleId,name:values.name.trim(),description:values.description.trim(),visibility:values.visibility,icon:'layers',color:roles().find(r=>r.id===roleId)?.color||'purple',members:'1',role:i18nText('Владелец'),membership:'owner',chats:[{id:id+'-general',name:i18nText('Общий чат'),text:i18nText('Пока нет сообщений')}]});
      state.spaces.at(-1).hub=createHub(state.spaces.at(-1));
      if(activeRole().id==='personal'&&roleId!=='personal')state.settings.personalScope='all';
      await persist();go('space',{space:id,spaceTab:'overview'});toast(i18nText('Пространство создано'));
    }
    if(form.id==='collection-form'){
      if(!values.name.trim())throw new Error(i18nText('Введите название'));
      const before=structuredClone({collections:state.collections,bookmarks:state.bookmarks,lists:state.settings.savedLists||{},checklists:state.settings.organizer.checklists});
      const existing=state.collections.find(c=>c.id===form.dataset.id),list={...existing,id:existing?.id||uid(),roleId:existing?.roleId||'personal',name:values.name.trim(),...savedUI.appearance(values)};
      if(existing)state.collections[state.collections.indexOf(existing)]=list;else state.collections.push(list);
      if(form.dataset.item)assignSavedItem(form.dataset.item,list.id);
      try{await persist();}catch(error){state.collections=before.collections;state.bookmarks=before.bookmarks;state.settings.savedLists=before.lists;state.settings.organizer.checklists=before.checklists;throw error;}
      if(form.dataset.item){closeSheet();render();toast(i18nText('Сохранено в новый список'));return;}
      if(existing){closeSheet();render();toast(i18nText('Список обновлён'));return;}
      go('saved',{savedList:list.id,organizerTab:'all'});toast(i18nText('Список создан'));
    }
    if(form.id==='role-form'){
      if(!values.name.trim())throw new Error(i18nText('Укажите имя'));
      if(form.dataset.uploading)throw new Error(i18nText('Дождитесь загрузки аватара'));
      const id=uid(),profile={id:state.profile.id,username:state.profile.username,name:values.name.trim(),occupation:values.occupation.trim(),bio:values.bio.trim(),avatar:form.dataset.avatar||'',preferences:{showMainProfile:false,profileAccess:{audience:'everyone',contextIds:['personal']}}};
      state.roles.push({id,label:values.name.trim(),avatarEdited:!!form.dataset.avatar,presentationEdited:true,color:'blue',gradientColor:/^#[0-9a-f]{6}$/i.test(values.gradientColor||'')?values.gradientColor:'#8dbde5',palette:'lavender',icon:'briefcase',profile});
      try{await persist();}catch(error){state.roles=state.roles.filter(r=>r.id!==id);throw error;}go('profile',{profile:profileView(id),guest:false,profilePreview:false,profilePair:'',tab:'wall'});toast(i18nText('Субпрофиль создан'));
    }
  }catch(e){if(error)error.textContent=e.message;else toast(e.message);}
  finally{submit.disabled=false;}
});

async function boot() {
  try{
    try{telegram?.ready();}catch{}
    const [result,kits,shorts,scenarios]=localizeDemo(await Promise.all([api('/api/session','POST',{initData:telegram?.initData || ''}),api('/hubs.json'),api('/shorts.json?v=233'),api('/scenario-content.json?v=233')]));
    hubKits=kits;shortKits=shorts;
    state=result.state;
    if(!roles().some(r=>r.id===state.settings.activeRole))state.settings.activeRole='personal';
    ui.profile=state.profile.id;
    initializeDashboard();applyDemoScenarios(state,scenarios);refreshSpaceAppearance();initializeConversations(state,scenarios);initializeDemoWorlds(state,scenarios);initializeChannelReactions();followingUI.initialize();ui.roomLayout=state.settings.roomLayout||'top';initializeCommunication(state);initializePublications();initializeDemoDiscussions(allPosts(),shortKits);assistantUI.initialize();toolsUI.initialize();assistantDirectory.initialize();giftsUI.initialize();cocoonUI.initialize();ui.savedGrouped=state.settings.savedView==='grouped';if(state.settings.installedApps.includes('orbit')&&!state.settings.assistants.legacyOrbitMoved){if(!state.settings.assistants.installed.includes('orbit'))state.settings.assistants.installed.push('orbit');state.settings.assistants.legacyOrbitMoved=true;}ui.contactGroup=state.settings.contactGrouping||'none';
    const query=new URLSearchParams(location.search);
    if(roles().some(r=>r.id===query.get('identity'))){if(query.get('view')==='settings')ui.settingsRole=query.get('identity');if(query.get('view')==='profile')ui.profile=profileView(query.get('identity'));}
    ui.focusMessage=query.get('message')||'';ui.followingSpace=query.get('target')||'';
    if(['home','chats','contacts','settings','profile','shorts','saved','tool','cocoon','assistant','gifts','assistant-settings','following','discussion'].includes(query.get('view')))ui.section=query.get('view');
    if(query.get('view')==='studio'){ui.section='home';ui.homeTab='tools';ui.toolKind='miniapps';}
    if(ui.section==='discussion'){const post=byId(query.get('post'));if(canViewPublication(post))ui.discussionPost=post.id;else ui.section='home';}
    if(ui.section==='cocoon')cocoonUI.open(query.get('screen'));
    if(ui.section==='gifts'){ui.giftContext=query.get('context')==='space'?'space':'profile';ui.giftTarget=query.get('target')||state.profile.id;ui.giftPage=giftsUI.pages.includes(query.get('page'))?query.get('page'):'collection';ui.giftId=query.get('id')||'';ui.giftGuest=query.get('guest')==='1';}
    if(ui.section==='assistant'){ui.assistantId=query.get('id')||'';ui.assistantContext=query.get('context')||'profile';ui.assistantTarget=query.get('target')||state.profile.id;ui.assistantPage=['chat','choose','setup','account','model'].includes(query.get('page'))?query.get('page'):'chat';}
    if(ui.section==='profile'&&['wall','about','career','spaces','media','assistants','saved'].includes(query.get('tab')))ui.tab=query.get('tab');
    if(ui.section==='chats')ui.chatTab=query.get('tab')==='spaces'?'spaces':'conversations';
    if(ui.section==='home'&&query.get('tab')==='spaces'){ui.section='chats';ui.chatTab='spaces';}
    if(ui.section==='home'&&['overview','tools'].includes(query.get('tab')))ui.homeTab=query.get('tab');
    if(ui.section==='home'&&query.get('tab')==='organizer'||ui.section==='profile'&&query.get('tab')==='saved'){ui.section='saved';ui.profile=state.profile.id;ui.guest=false;}
    if(ui.section==='home'&&['apps','assistants'].includes(query.get('tab'))){ui.homeTab='tools';ui.toolKind=query.get('tab')==='assistants'?'assistants':'miniapps';}
    if(ui.section==='tool'){ui.toolId=query.get('id')||'';ui.toolKind=query.get('kind')||'miniapps';toolsUI.restoreRoute(ui);}
    if(ui.section==='home'&&['shorts','discover'].includes(query.get('tab')))ui.section='shorts';
    if(query.get('short')&&byId(query.get('short'))?.short&&!byId(query.get('short')).demoHidden){ui.section='shorts';ui.shortActive=query.get('short');ui.shortContext=ui.shortActive;ui.shortSteps[ui.shortActive]=Math.min(byId(ui.shortActive).short.slides.length-1,Math.max(0,Number(query.get('step'))||0));}
    if(query.get('profile')){ui.section='profile';const raw=query.get('profile'),legacy=state.roles.find(r=>r.legacyProfileId===raw);ui.profile=legacy?profileView(legacy.id):raw;ui.guest=true;ui.profilePreview=query.get('preview')==='1'&&ownAuthor(ui.profile);ui.profilePair=query.get('related')||'';ui.tab=['wall','about','career','spaces','media'].includes(query.get('tab'))?query.get('tab'):'wall';}
    if(query.get('space')&&state.spaces.some(s=>s.id===query.get('space'))){ui.section='space';ui.space=query.get('space');ui.spaceTab=query.get('tab')==='events'?'feed':['overview','feed','chats','files','members','assistants','about'].includes(query.get('tab'))?query.get('tab'):'overview';if(query.get('room')&&currentSpace().chats.some(c=>c.id===query.get('room'))){ui.section='chat';ui.chat=query.get('room');ui.previous='space';}}
    if(query.get('chat')){const c=chatItems(true).find(c=>c.id===query.get('chat'));if(c){ui.section='chat';ui.chat=c.id;ui.space=c.spaceId||null;ui.previous='chats';}}
    if(ui.section==='chat'&&query.get('topic')&&chatTopics().some(t=>t.id===query.get('topic')))ui.topic=query.get('topic');
    if(ui.section==='shorts'&&query.get('focus')==='1')ui.shortImmersive=true;
    installNavigationRoot();
    try{telegram?.BackButton.onClick(appBack);}catch{}
    if(ui.section==='space'&&ui.spaceTab==='assistants'){ui.section='assistant';ui.assistantContext='space';ui.assistantTarget=ui.space;ui.assistantPage='chat';ui.assistantId='';}
    render(false);
    if(query.get('message'))[...app.querySelectorAll('[data-message]')].find(el=>el.dataset.message===query.get('message'))?.scrollIntoView({block:'center'});
    const sharedPost=query.get('post');if(sharedPost){const target=[...app.querySelectorAll('[data-post]')].find(el=>el.dataset.post===sharedPost);target?.scrollIntoView({block:'start'});}
  }catch(error){app.innerHTML=i18nTemplate`<main class="error-screen"><h2>Не удалось открыть пространство</h2><p class="muted mt">${esc(error.message)}</p><button class="button button-primary" id="retry">Попробовать снова</button></main>`;document.getElementById('retry').onclick=()=>location.reload();}
}
const profileSharing=createProfileSharing({getIdentity:()=>ui.section==='settings'||ownAuthor(ui.profile)?selectedIdentity():{id:ui.profile,kind:receivedPresentation(person()).kind,profile:person()},getProfiles:identities,showSheet});
const assistantUI=createAssistants({getState:()=>state,persist,render,showSheet,closeSheet,toast,icon,esc,btn,ibtn,card,go,getChats:()=>chatItems(true)});
const toolsUI=createTools({getState:()=>state,getAssistants:()=>assistantUI.catalog(),getAppCatalog:()=>appCatalog,assistantAction:(name,data={})=>actions[name]?.({dataset:data}),persist,render,go,esc,icon,btn,ibtn,showSheet,closeSheet,toast,getChats:()=>chatItems(true)});
const assistantDirectory=createAssistantDirectory({getState:()=>state,getRoute:()=>ui,getCatalog:()=>toolsUI.catalog(),getChats:()=>chatItems(true),persist,render,go,back:appBack,esc,icon,btn,ibtn,showSheet,showPopover,closeSheet,toast,openCatalog:openAssistantCatalog,openMaterial:(space,id)=>{ui.space=space;materialSheet(id);}});
const followingUI=createConversationFollowing({getState:()=>state,getRoute:()=>ui,getRooms:()=>chatItems(true),persist,render,go,back:appBack,esc,icon,btn,ibtn,toggle,row,mark:conversationMark,closeSheet,showPopover,toast});
const giftsUI=createGifts({showGiftDialog:body=>{showSheet(i18nText('Подарки'),body,{className:'gift-viewer-sheet',centered:true});return overlays.querySelector('.gift-viewer');},getState:()=>state,getRoute:()=>ui,persist,render,go,back:appBack,esc,icon,btn,ibtn,toast,uid,showSheet,showPopover,closeSheet,uploadImage,giftHeader:controls=>sectionHeader(i18nText('Подарки'),controls,'','','',ibtn('back',i18nText('Назад'),'gift-back'))});
const assetsUI=createAssets({getState:()=>state,tools:toolsUI,gifts:giftsUI,esc,icon,ibtn,showPopover});
const cocoonUI=createCocoon({getState:()=>state,persist,render,go,esc,icon,btn,ibtn,showPopover});
const savedUI=createSaved({getState:()=>state,getUi:()=>ui,go,render,persist,esc,icon,btn,ibtn,card,row,postCard,allPosts,showPopover,showSheet,closeSheet,field});
const publicationUI=createPublicationEditor({getState:()=>state,getDraft:()=>ui.publicationDraft,formats:()=>publicationFormats,captureDraft:capturePublicationDraft,audienceOptions:sourceAudienceOptions,canPublishSpace,spaceMark,avatar,esc,icon,btn,collectionItemFields,publicationImages,showEditor,toast});
const messageTools=createMessageTools({getState:()=>state,getChats:()=>chatItems(true),getPost:byId,canViewPost:canViewPublication,persist,esc,row,showPopover,closeSheet,toast,uid});
Object.assign(actions,giftsUI.actions,followingUI.actions,assistantDirectory.actions,toolsUI.actions,cocoonUI.actions,savedUI.actions,publicationUI.actions,messageTools.actions);
boot();
