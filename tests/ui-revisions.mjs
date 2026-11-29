import {i18nText,i18nTemplate,i18nLocale,withLanguage} from '../web/i18n.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {floatingDialogPosition} from '../web/dialog-layout.js';
import {createDialogs} from '../web/dialogs.js';
import {createPublicationFeed} from '../web/publication-model.js';
import {isSpaceMember} from '../web/conversation-following.js';

const viewport={left:0,top:0,width:400,height:800},box={width:360,height:240};
assert.deepEqual(floatingDialogPosition(viewport,box),{left:20,top:280,maxHeight:768,maxWidth:368});
assert.equal(floatingDialogPosition(viewport,box,{right:390,top:20,bottom:56}).top,66);
assert.equal(floatingDialogPosition(viewport,box,{right:390,top:700,bottom:740}).top,450);
for(const v of [viewport,{left:10,top:120,width:360,height:310},{left:0,top:0,width:587,height:1060}]){
 const p=floatingDialogPosition(v,{width:480,height:1300},{right:v.width,top:v.top+10,bottom:v.top+50});
 assert.ok(p.top>=v.top+16);assert.ok(p.left>=v.left+16);assert.equal(p.maxHeight,v.height-32);
}

const source=fs.readFileSync(new URL('../web/app.js',import.meta.url),'utf8');
const posts=[{id:'update',short:{format:'update',order:-1000000,slides:[{}]}},{id:'ordinary',short:{format:'longread',order:-2000000,slides:[{}]}},{id:'read-lake-weekend',short:{format:'longread',order:-999999,slides:[{}]}},{id:'private',audience:'private',short:{format:'longread',order:-3000000,slides:[{}]}}].map(p=>({...p,allowRecommendations:true}));
const scope={state:{spaces:[]},ui:{shortContext:null},allPosts:()=>posts,byId:id=>posts.find(p=>p.id===id),canViewPublication:p=>!!p&&p.access!==false,publicationAudience:p=>p.audience||'public'};
Object.assign(scope,{i18nText,i18nTemplate,i18nLocale,withLanguage});
vm.createContext(scope);
scope.feed=createPublicationFeed({getState:()=>scope.state,ui:scope.ui,getPost:scope.byId,getPosts:scope.allPosts,canView:scope.canViewPublication,audience:scope.publicationAudience}).posts;
assert.deepEqual(Array.from(scope.feed(),p=>p.id),['update','ordinary','read-lake-weekend']);
posts[2].access=false;assert.equal(scope.feed()[0].id,'update');posts[2].access=true;
scope.ui.shortContext='ordinary';assert.deepEqual(Array.from(scope.feed(),p=>p.id),['ordinary']);
assert.match(source,/shortActive:null/);

// Exercise the shared dialog rather than a browser: only the dialog receives focus.
let markup='',currentSheet=null,focused=0,fieldFocused=0;
const sheet={style:{},getBoundingClientRect:()=>({...box,left:0,top:0,right:360,bottom:240}),focus:()=>focused++,contains:()=>false,querySelector:()=>({focus:()=>fieldFocused++})};
const overlays={childElementCount:0,querySelector:selector=>selector==='.sheet'?currentSheet:null,set innerHTML(value){markup=value;currentSheet=value?sheet:null;this.childElementCount=value?1:0;},get innerHTML(){return markup;}};
const context={overlays,window:{addEventListener(){},removeEventListener(){},visualViewport:{width:400,height:800,offsetLeft:0,offsetTop:0,addEventListener(){},removeEventListener(){}}},innerWidth:400,innerHeight:800,viewportSizing:{toCssPixels:n=>n,toCssRect:r=>r},floatingDialogPosition,actionAnchor:{action:'edit-career',rect:{right:390,top:20,bottom:56}},dialogAnchor:null,sheetFocus:null,menuTrigger:null,document:{activeElement:{isConnected:true,matches:()=>false,focus:()=>{}},body:{style:{}}},esc:x=>String(x),ibtn:()=>'<button>Закрыть</button>',showPopover:()=>{throw Error('Not a menu');}};
Object.assign(context,{i18nText,i18nTemplate,i18nLocale,withLanguage});
vm.createContext(context);
context.app={getBoundingClientRect:()=>({...viewport,right:400,bottom:800})};
const dialogs=createDialogs({...context,getActionAnchor:()=>context.actionAnchor,hasAppearanceDraft:()=>false,resetAppearanceDraft:()=>{},render:()=>{}});
dialogs.showSheet('Карьера','<form><input name="title"></form>');
assert.equal(focused,1);assert.equal(fieldFocused,0);assert.equal(sheet.style.top,'66px');
assert.doesNotMatch(markup,/sheet-handle/);assert.match(markup,/tabindex="-1"/);
assert.match(source,/comments:el=>publicationDiscussion.open/);

// Membership and requests preserve role boundaries and restore failed writes.
const publicSpace={id:'public',name:'Публичное',visibility:'public',membership:'visitor',role:'Посетитель'},privateSpace={id:'private',visibility:'private',membership:'visitor',role:'Посетитель'};
const membership={isSpaceMember,followingUI:{open(){}},state:{spaces:[publicSpace,privateSpace],settings:{}},esc:x=>String(x||''),icon:n=>`<svg>${n}</svg>`,membershipLabel:s=>({owner:'Владелец',admin:'Администратор',member:'Участник'})[s.membership],btn:(text,action)=>`<button data-action="${action}">${text}</button>`,persist:async()=>{},render:()=>{},toast:()=>{}};
Object.assign(membership,{i18nText,i18nTemplate,i18nLocale,withLanguage});
vm.createContext(membership);
for(const [name,next]of [['hubSpaceActions','\nfunction hubHeader'],['joinSpace','\nfunction hubSpaceActions']]){
 const a=source.search(new RegExp('(?:async )?function '+name+'\\(')),b=source.indexOf(next,a);vm.runInContext(source.slice(a,b),membership);
}
assert.match(membership.hubSpaceActions(publicSpace,{contact:null,assistant:false}),/Вступить/);assert.match(membership.hubSpaceActions(privateSpace,{contact:null,assistant:false}),/Запросить доступ/);
await membership.joinSpace('public');assert.equal(publicSpace.membership,'member');assert.equal(publicSpace.role,'Участник');assert.match(membership.hubSpaceActions(publicSpace,{contact:null,assistant:false}),/Вы участник/);
await membership.joinSpace('private');assert.equal(privateSpace.membership,'visitor');assert.deepEqual(Array.from(membership.state.settings.spaceJoinRequests),['private']);assert.match(membership.hubSpaceActions(privateSpace,{contact:null,assistant:false}),/Заявка отправлена/);
const failed={id:'failed',visibility:'public',membership:'visitor',role:'Посетитель'};membership.state.spaces.push(failed);membership.persist=async()=>{throw Error('offline');};
await assert.rejects(()=>membership.joinSpace('failed'),/offline/);assert.equal(failed.membership,'visitor');assert.equal(failed.role,'Посетитель');
console.log('UI: Telegram update first, access filters, anchored dialogs, discussion entry, membership/request states and rollback passed.');
