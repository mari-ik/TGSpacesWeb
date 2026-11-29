import assert from 'node:assert/strict';
import {createAssets} from '../web/assets.js';
import {createTools} from '../web/tools.js';

// One installed extension of each kind; include a previously saved custom bot.
const state={profile:{id:'self'},spaces:[],contacts:[],settings:{extensionShowcaseSeed:1,installedBots:['botfather','bot-remind'],installedApps:['wallet'],installedExternalAssistants:['mira']}};
const route={};
const esc=value=>String(value??'').replaceAll('"','&quot;').replaceAll('<','&lt;');
const attrs=data=>Object.entries(data||{}).map(([k,v])=>`data-${k}="${esc(v)}"`).join(' ');
const helpers={getState:()=>state,getAppCatalog:()=>[],getAssistants:()=>[],esc,icon:name=>`<svg data-icon="${name}"></svg>`,
 btn:(label,action,name,cls,data)=>`<button data-action="${action}" ${attrs(data)}>${label}</button>`,
 ibtn:(name,label,action,data)=>`<button aria-label="${label}" data-action="${action}" ${attrs(data)}></button>`,
 persist:async()=>{},go:(section,values)=>Object.assign(route,{section},values),render:()=>{},closeSheet:()=>{},toast:()=>{}};
const tools=createTools(helpers);tools.initialize();
const click=(action,dataset={})=>tools.actions[action]({dataset});
const ids=html=>[...html.matchAll(/class="market-product"[^>]*data-id="([^"]+)"/g)].map(match=>match[1]);
const before=JSON.stringify([state.settings.installedBots,state.settings.installedApps,state.settings.installedExternalAssistants]);
for(const [kind,installed]of [['bots','botfather'],['miniapps','wallet'],['assistants','mira']]){
 await click('tool-kind',{type:kind});
 const catalog=tools.view();
 assert.match(catalog,/market-installed-section/);assert.match(catalog,/data-action="tool-mine" data-mine="true"/);
 assert.doesNotMatch(catalog,/market-mine-check|type="checkbox"/);
 assert.ok(ids(catalog).includes(installed));
 await click('tool-mine',{mine:'true'});
 const library=tools.view();
 assert.doesNotMatch(library,/market-installed-section|market-mine-check/);
 assert.match(library,/aria-label="Вернуться в каталог"/);
 assert.deepEqual(ids(library),kind==='bots'?['botfather','bot-remind']:[installed]);
 await click('tool-sort',{sort:'name'});assert.equal(tools.getRoute().toolsMine,true);
 tools.restoreRoute({...route});assert.deepEqual(new Set(ids(tools.view())),new Set(kind==='bots'?['botfather','bot-remind']:[installed]));
 await click('tool-mine',{mine:'false'});assert.match(tools.view(),/market-installed-section/);
 // Switching category from My must open that category's catalogue, not an empty My view.
 await click('tool-mine',{mine:'true'});await click('tool-kind',{type:kind});
 assert.equal(tools.getRoute().toolsMine,false);
}
state.settings.installedBots=[];
await click('tool-kind',{type:'bots'});assert.doesNotMatch(tools.view(),/market-installed-section/);
state.settings.installedBots=['botfather','bot-remind'];
assert.equal(JSON.stringify([state.settings.installedBots,state.settings.installedApps,state.settings.installedExternalAssistants]),before);
// Assets are a second entry to the same catalogue and installed state.
let giftOpened,assetInfo;
const assetsUI=createAssets({getState:()=>state,tools,gifts:{open:scope=>{giftOpened=scope;}},esc,icon:helpers.icon,ibtn:helpers.ibtn,showPopover:(name,body)=>{assetInfo={name,body};}});
const service=id=>assetsUI.view().match(new RegExp('<button[^>]*data-asset="'+id+'"[^>]*>'))?.[0]||'';
let assets=assetsUI.view();
assert.match(assets,/data-asset="wallet"/);assert.match(assets,/data-asset="cocoon"/);
assert.deepEqual([...assets.matchAll(/data-asset="([^"]+)"/g)].map(m=>m[1]),['premium','stars','gifts','wallet','fragment','cocoon']);
assert.doesNotMatch(assets,/assets-added-heading|assets-available-heading|<img[^>]*gifts|Подписки|каналы|мини-аппы|disabled|data-icon="plus"/);
assert.match(assets,/Возможности Telegram/);assert.match(assets,/Подписка Telegram/);assert.match(assets,/asset-grid/);assert.doesNotMatch(assets,/asset-row-action|glass-panel|asset-group/);
assert.doesNotMatch(assets,/прототип|Здесь будут|https?:|TON<\/strong>/);
assert.match(service('wallet'),/is-added/);
assert.match(service('cocoon'),/is-available/);
await click('tool-install',{id:'cocoon',type:'miniapps'});
assert.equal(tools.isInstalled('cocoon'),true);assert.match(service('cocoon'),/is-added/);
await click('tool-remove',{id:'cocoon',type:'miniapps'});
assert.equal(tools.isInstalled('cocoon'),false);assert.match(service('cocoon'),/is-available/);
assetsUI.open('wallet');assert.equal(route.toolId,'wallet');assert.equal(route.toolOrigin,'assets');
assert.match(tools.detailView(),/Назад на главную/);
const assetRoute=tools.getRoute();tools.restoreRoute({...assetRoute,section:'tool'});
await click('tools-back');assert.equal(route.homeTab,'overview');
assetsUI.open('gifts');assert.equal(giftOpened.type,'profile');assert.equal(giftOpened.id,'self');
const beforeInfo=JSON.stringify(state);
for(const [id,name]of [['stars','Telegram Stars'],['premium','Telegram Premium'],['fragment','Fragment']]){
 assetsUI.open(id);assert.equal(assetInfo.name,name);assert.match(assetInfo.body,/data-action="close-sheet"/);
 assert.doesNotMatch(assetInfo.body,/disabled|https?:|<form|прототип|концепт|каналы|мини-аппы/);
}
assert.equal(JSON.stringify(state),beforeInfo);
await click('tool-detail',{id:'wallet',type:'miniapps'});assert.equal(route.toolOrigin,'');
await click('tools-back');assert.equal(route.homeTab,'tools');
// Landing-page destinations reset unrelated saved filters and enter the existing catalogue.
tools.open({kind:'bots',mine:true,query:'other',tag:'Команды',official:true});
tools.open({kind:'bots',mine:false,query:'',tag:'Планирование',official:false});
assert.deepEqual(ids(tools.view()),['skeddy']);
assert.equal(state.settings.toolsCatalog.mine,false);
assert.equal(state.settings.toolsCatalog.official,false);
assert.equal(state.settings.toolsCatalog.query,'');
tools.open({kind:'miniapps',mine:false,query:'Wallet',tag:'',official:false});
assert.deepEqual(ids(tools.view()),['wallet']);
console.log('Extensions/assets: shared installed state, install/remove, six-icon launcher, Premium-only subscription, live informational entries, gift collection and context-aware return passed.');
