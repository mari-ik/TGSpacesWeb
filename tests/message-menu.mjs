import {i18nText,i18nTemplate,i18nLocale,withLanguage} from '../web/i18n.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createMessageTools} from '../web/message-tools.js';

const message={id:'m1',text:'План съёмки',image:'/uploads/photo.webp'};
const chat={id:'room',name:'Подготовка',spaceId:'studio'};
const state={messages:{'room:lighting':[message]},notes:[],collections:[{id:'shoot',name:'Съёмка'}],settings:{}};
const esc=x=>String(x??'').replace(/"/g,'&quot;');
let menu='',writes=0,fail=false,closed=0,sequence=0;
globalThis.location={origin:'https://example.test'};
const tools=createMessageTools({getState:()=>state,getChats:()=>[chat],esc,
 card:()=>{throw Error('Nested card in a menu');},row:(label,sub,action,icon,attrs={})=>`<button data-action="${action}" data-icon="${icon}" data-list="${attrs.list||''}">${label}</button>`,
 showPopover:(heading,body)=>{menu=body;},persist:async()=>{if(fail)throw Error('offline');writes++;},
 closeSheet:()=>closed++,toast:()=>{},uid:()=>`id-${++sequence}`,
});
const trigger={dataset:{id:'m1',key:'room:lighting',chat:'room'}};
tools.actions['message-actions-menu'](trigger);
const entries=[...menu.matchAll(/<button ([^>]+)>([^<]+)<\/button>/g)];
assert.equal(entries.length,6);
assert.equal(entries.filter(e=>e[1].includes('disabled')).length,5);
assert.ok(entries.some(e=>e[2]==='В заметки'&&e[1].includes('data-icon="bookmark"')&&!e[1].includes('disabled')));
assert.ok(entries.some(e=>e[2]==='Закрепить'&&e[1].includes('disabled')));
const beforeMessages=JSON.stringify(state.messages);
await tools.actions['message-forward'](trigger);
await tools.actions['message-forward-to'](trigger);
await tools.actions['message-reply'](trigger);
assert.equal(writes,0);assert.equal(JSON.stringify(state.messages),beforeMessages);
tools.actions['message-save-note'](trigger);
assert.match(menu,/Съёмка/);
await tools.actions['note-save-source']({dataset:{list:'shoot'}});
assert.equal(writes,1);assert.equal(closed,1);
assert.equal(state.notes[0].collectionId,'shoot');
assert.equal(state.notes[0].sourceMessageKey,'room:lighting');
assert.deepEqual(state.notes[0].images,['/uploads/photo.webp']);
const url=new URL(state.notes[0].sourceUrl);
assert.equal(url.searchParams.get('space'),'studio');
assert.equal(url.searchParams.get('topic'),'lighting');
assert.equal(url.searchParams.get('message'),'m1');
tools.actions['message-save-note'](trigger);
await tools.actions['note-save-source']({dataset:{list:'shoot'}});
assert.equal(state.notes.length,1);
state.messages['room:lighting'].push({id:'m2',text:'Не потерять'});
tools.actions['message-save-note']({dataset:{...trigger.dataset,id:'m2'}});
fail=true;
await tools.actions['note-save-source']({dataset:{list:''}});
assert.equal(state.notes.length,1);
// A new list is created in the same picker and saved atomically with the note.
tools.actions['note-new-source-list']();
assert.match(menu,/note-source-list-form/);
const button={disabled:false},error={textContent:''};
const form={id:'note-source-list-form',elements:{name:{value:'Свет'}},querySelector:selector=>selector==='.form-error'?error:button};
const submit={target:form,preventDefault:()=>{}};
await tools.onSubmit(submit);
assert.equal(state.collections.length,1);assert.equal(state.notes.length,1);
assert.match(error.textContent,/Не удалось/);assert.equal(button.disabled,false);
fail=false;await tools.onSubmit(submit);
assert.equal(state.collections.length,2);assert.equal(state.notes.length,2);
assert.equal(state.notes[0].collectionId,state.collections[1].id);
assert.equal(state.collections[1].name,'Свет');
tools.actions['message-save-note'](trigger);
form.elements.name.value='Съёмка';await tools.onSubmit(submit);
assert.equal(state.collections.length,2);
const lists=state.collections;state.collections=[];
const beforeWrites=writes;tools.actions['message-save-note'](trigger);
assert.match(menu,/Без списка/);assert.match(menu,/Новый список/);assert.equal(writes,beforeWrites);
state.collections=lists;

// Exercise tap/keyboard/context-menu routing without launching a browser.
const source=fs.readFileSync(new URL('../web/app.js',import.meta.url),'utf8');
const listeners={};let called=0,selection='',anchor;
const bubble={dataset:{action:'message-actions-menu'},getAttribute:()=>null,
 getBoundingClientRect:()=>({left:20,right:300,top:40,bottom:200}),
 closest:selector=>['[data-action]','.bubble[data-action="message-actions-menu"]'].includes(selector)?bubble:null,
 matches:()=>true,click:()=>called++,dispatchEvent:e=>listeners.click(e)};
const context={document:{addEventListener:(name,fn)=>{listeners[name]=fn;}},window:{getSelection:()=>({toString:()=>selection,removeAllRanges:()=>{selection='';}})},
 actions:{'message-actions-menu':()=>{called++;anchor=context.actionAnchor;}},ui:{},overlays:{contains:()=>false},closeSheet:()=>{},toast:()=>{},
 MouseEvent:class{constructor(type,options){Object.assign(this,options);this.target=bubble;}}};
Object.assign(context,{i18nText,i18nTemplate,i18nLocale,withLanguage});
vm.createContext(context);
const start=source.indexOf('let eventTarget;'),end=source.indexOf("document.addEventListener('input',event=>{",start);
vm.runInContext(source.slice(start,end),context);
await listeners.click({target:bubble,clientX:120,clientY:140,detail:1});
assert.equal(called,1);assert.equal(anchor.rect.top,140);assert.equal(anchor.rect.right,120);
selection='Выделенный текст';await listeners.click({target:bubble,detail:1});assert.equal(called,1);
let prevented=false;
await listeners.contextmenu({target:bubble,clientX:150,clientY:160,preventDefault:()=>{prevented=true;}});
assert.equal(prevented,true);assert.equal(called,2);
const keys=source.indexOf("document.addEventListener('keydown',event=>{\n"),keysEnd=source.indexOf("document.addEventListener(",keys+1);
vm.runInContext(source.slice(keys,keysEnd),context);
listeners.keydown({target:bubble,key:'Enter',preventDefault:()=>{}});assert.equal(called,3);
// Ordinary send forms return before persistence or the rest of the application.
const submitStart=source.indexOf("document.addEventListener('submit',async event=>{"),submitEnd=source.indexOf('  if(giftsUI.onSubmit(event))return;',submitStart);
let blocked=0,listSubmits=0;
context.messageTools={onSubmit:async()=>{listSubmits++;}};
vm.runInContext(source.slice(submitStart,submitEnd)+'});',context);
for(const id of ['message-form','collaborate-form'])await listeners.submit({target:{id},preventDefault:()=>blocked++});
assert.equal(blocked,2);assert.equal(listSubmits,0);
await listeners.submit({target:{id:'note-source-list-form'}});assert.equal(listSubmits,1);
console.log('Message menu: inactive standard actions and send forms; bookmark menu, gestures, note/list/source preservation, inline list creation, deduplication and rollback passed.');
