import {i18nText,i18nTemplate,i18nLocale,withLanguage} from '../web/i18n.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {spaceDirectoryPreferences,selectSpaceDirectory} from '../web/space-directory-model.js';
import {headerMenuButton,headerSwitch,floatingAction} from '../web/ui-kit.js';
import {contextSpaces} from '../web/communication-model.js';
import {createProfilePages} from '../web/profile-view.js';
import {isSpaceMember} from '../web/conversation-following.js';
const spaces=[{id:'owner',name:'Мастерская',description:'Мои проекты',membership:'owner',members:4},{id:'member',name:'Альфа',description:'Команда',membership:'member',members:8},{id:'admin',name:'Поездки',description:'Маршруты',membership:'admin',members:12}];
const before=JSON.stringify(spaces);
const prefs={pinnedIds:['admin','missing','admin'],sort:'name',filter:'all'};
let result=selectSpaceDirectory(spaces,prefs);
assert.deepEqual(result.pinned.map(s=>s.id),['admin']);
assert.deepEqual(result.owned.map(s=>s.id),['owner']);
assert.deepEqual(result.member.map(s=>s.id),['member']);
assert.equal(new Set([...result.pinned,...result.owned,...result.member].map(s=>s.id)).size,spaces.length);
assert.deepEqual(selectSpaceDirectory(spaces,{filter:'owned'}).all.map(s=>s.id),['owner']);
assert.deepEqual(selectSpaceDirectory(spaces,{filter:'member'}).all.map(s=>s.id),['member','admin']);
assert.deepEqual(selectSpaceDirectory(spaces,{},'  МАРШРУТЫ ').all.map(s=>s.id),['admin']);
assert.deepEqual(selectSpaceDirectory(spaces,{sort:'name-desc'}).all.map(s=>s.id),['admin','owner','member']);
assert.deepEqual(selectSpaceDirectory(spaces,{sort:'activity'},'',{owner:50,member:10,admin:30}).all.map(s=>s.id),['owner','admin','member']);
assert.equal(JSON.stringify(spaces),before);
assert.deepEqual(spaceDirectoryPreferences({pinnedIds:[],sort:'unknown'}),{pinnedIds:[],sort:'name',filter:'all'});
// Both entry points use one renderer; foreign profile views never expose private pins.
const source=fs.readFileSync(new URL('../web/app.js',import.meta.url),'utf8');
const state={spaces,settings:{dashboard:{overview:{shortcuts:['saved']}}}};
let mine=true,fail=false,sheet='';
const context={state,ui:{section:'home',homeTab:'overview'},spaceDirectoryPreferences,selectSpaceDirectory,headerMenuButton,headerSwitch,floatingAction,isSpaceMember,contextSpaces,
 directoryQueries:{spaces:''},directoryPreferences:()=>spaceDirectoryPreferences(state.settings.spaceDirectory),
 directorySortLabel:sort=>({'name':'По названию','name-desc':'Я–А','activity':'По активности'})[sort],canManageSpaceDirectory:()=>context.ui.section!=='profile'||mine,
 esc:value=>String(value??''),icon:name=>`<svg data-icon="${name}"></svg>`,spaceMark:s=>`<span class="space-logo">${s.id}</span>`,membershipBadge:s=>`<span>${s.membership}</span>`,membershipLabel:s=>s.membership,
 dashboardChats:()=>[],directorySearch:()=>'<input id="directory-search">',createSpaceButton:()=>'<button data-action="new-space"></button>',
 btn:(label,action)=>`<button data-action="${action}">${label}</button>`,ibtn:(icon,label,action)=>`<button data-action="${action}" aria-label="${label}"></button>`,owner:()=>mine,spacesForProfile:()=>mine?spaces:[spaces[1]],
 dashboardTabs:[['spaces','Пространства','layers']],dashboardOverview:()=>'',dashboardAssets:()=>'',sectionHeader:()=>'<header></header>',
 persist:async()=>{if(fail)throw new Error('offline');},closeSheet:()=>{},render:()=>{},toast:()=>{},showSheet:(label,body)=>{sheet=body;}
};
Object.assign(context,{i18nText,i18nTemplate,i18nLocale,withLanguage});
vm.createContext(context);
for(const name of ['directoryRole','directorySpaceRow','directoryPinnedCard','renderSpaceDirectory','saveSpaceDirectory','toggleSpacePin','manageSpacePins','renderHome']){
 const start=source.search(new RegExp('(?:async )?function '+name+'\\('));assert.ok(start>=0,name);
 const next=/\n(?:async function |function |const )/.exec(source.slice(start+1));
 vm.runInContext(source.slice(start,next?start+1+next.index:undefined),context);
}
const profilePages=createProfilePages({getState:()=>state,ui:context.ui,identity:{owner:()=>mine,ownAuthor:()=>mine,person:()=>({id:'anna',spaceIds:['member']})},renderSpaceDirectory:context.renderSpaceDirectory});
context.renderSpaces=()=>profilePages.spaces();
assert.match(context.renderSpaceDirectory(spaces),/Закрепите важные пространства/);
await context.toggleSpacePin('admin');
assert.deepEqual(Array.from(state.settings.spaceDirectory.pinnedIds),['admin']);
const directory=context.renderSpaceDirectory(spaces);
assert.equal((directory.match(/data-space-card="admin"/g)||[]).length,0);
assert.match(directory,/space-directory-pin/);assert.match(directory,/Мои/);assert.match(directory,/Участвую/);
for(const space of spaces){const pin=context.directoryPinnedCard(space);assert.match(pin,new RegExp('space-directory-role is-'+space.membership));assert.doesNotMatch(pin,/data-icon="(?:users|pushpin)"/);assert.match(pin,/data-action="space-card-menu"/);}
assert.ok(!context.renderHome().includes(directory),'space catalog moved out of Home');
context.ui.section='profile';assert.equal(context.renderSpaces(),directory);
context.manageSpacePins();assert.match(sheet,/value="admin" checked/);
context.directoryQueries.spaces='нет совпадений';assert.match(context.renderSpaces(),/Ничего не найдено/);context.directoryQueries.spaces='';
await context.saveSpaceDirectory({filter:'owned'});assert.doesNotMatch(context.renderSpaces(),/data-space-card="member"/);
assert.deepEqual(state.settings.dashboard.overview.shortcuts,['saved']);
const prior=JSON.stringify(state.settings.spaceDirectory);fail=true;
await assert.rejects(()=>context.toggleSpacePin('owner'),/offline/);assert.equal(JSON.stringify(state.settings.spaceDirectory),prior);fail=false;
mine=false;
const guest=context.renderSpaces();
assert.match(guest,/Альфа/);assert.doesNotMatch(guest,/Поездки|Мастерская|Закреплённые|space-pin|new-space|space-card-menu|Участвую|>Мои</);
await context.toggleSpacePin('member');assert.equal(JSON.stringify(state.settings.spaceDirectory),prior);
mine=true;await context.toggleSpacePin('admin');assert.deepEqual(Array.from(state.settings.spaceDirectory.pinnedIds),[]);
console.log('Space directory: owned/member/admin grouping, search/sort, shared home/profile renderer, pins, guest privacy and save rollback passed.');
