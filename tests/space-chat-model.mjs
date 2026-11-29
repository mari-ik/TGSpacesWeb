import assert from 'node:assert/strict';
import {selectSpaceRooms,spaceRoomGroups,conversationLocation} from '../web/space-chat-model.js';

const folders=[
  {id:'general',name:'Общие',parentId:'',chatIds:['a','b']},
  {id:'trips',name:'Поездки',parentId:'',chatIds:['c']},
  {id:'summer',name:'Лето',parentId:'trips',chatIds:['d','c']},
];
const rooms=[
  {id:'a',name:'Общее обсуждение',order:10,last:{text:'Всем привет'}},
  {id:'b',name:'Идеи',order:300,last:{text:'Новый маршрут',sender:'Анна'}},
  {id:'c',name:'Алтай',order:90,last:{text:'Билеты куплены'}},
  {id:'d',name:'Летние планы',order:800,last:{text:'Забронировали дом'}},
  {id:'e',name:'Без папки',order:500,last:{text:'Напоминание'}},
];
const before=JSON.stringify({folders,rooms});
const ids=result=>result.items.map(room=>room.id);
assert.deepEqual(ids(selectSpaceRooms(rooms,folders)),['d','e','b','c','a']);
assert.deepEqual(ids(selectSpaceRooms(rooms,folders,{folderId:'trips'})),['d','c']);
assert.deepEqual(ids(selectSpaceRooms(rooms,folders,{folderId:'summer'})),['d','c']);
assert.deepEqual(ids(selectSpaceRooms(rooms,folders,{folderId:'general',query:'  АННА  '})),['b']);
assert.deepEqual(ids(selectSpaceRooms(rooms,folders,{folderId:'general',query:'Алтай'})),[]);
assert.deepEqual(ids(selectSpaceRooms(rooms,folders,{folderId:'__unfiled'})),['e']);
assert.equal(selectSpaceRooms(rooms,folders,{folderId:'deleted'}).folderId,'all');
assert.deepEqual(ids(selectSpaceRooms(rooms,[],{folderId:'__unfiled'})),['d','e','b','c','a']);
// Existing duplicate membership does not duplicate rows in the recent list.
assert.equal(selectSpaceRooms(rooms,folders,{folderId:'trips'}).items.length,2);
// Defensive traversal of legacy cycles terminates without altering state.
assert.deepEqual(ids(selectSpaceRooms(rooms,[{id:'x',parentId:'y',chatIds:['a']},{id:'y',parentId:'x',chatIds:['b']}],{folderId:'x'})),['b','a']);
assert.equal(JSON.stringify({folders,rooms}),before);
console.log('Space rooms: nested filters, search, recent order, unfiled rooms and unchanged source data passed.');

assert.equal(conversationLocation({id:'d',name:'Маршрут'},{name:'Поездки',hub:{folders}},true),'Поездки › Маршрут');
assert.equal(conversationLocation({id:'missing'},{name:'Клуб',hub:{folders}}),'Клуб');

const unreadRooms=[{id:"read",name:"Read",unread:0},{id:"new",name:"New",unread:2}];
assert.deepEqual(selectSpaceRooms(unreadRooms,[],{unread:true}).items.map(c=>c.id),["new"]);
assert.equal(selectSpaceRooms(unreadRooms,[{id:"read-only",chatIds:["read"]}],{unread:true,folderId:"read-only"}).items.length,0);

// Legacy nested chats are visible once in the root section; input stays intact.
const flat=spaceRoomGroups(rooms,folders);
assert.deepEqual(flat.map(g=>g.folder.name),['Общие','Поездки']);
assert.deepEqual(flat[1].items.map(c=>c.id),['d','c']);
assert.equal(JSON.stringify({folders,rooms}),before);
const cyclic=spaceRoomGroups(rooms,[{id:'x',name:'X',parentId:'y',chatIds:['a']},{id:'y',name:'Y',parentId:'x',chatIds:['b']}]);
assert.equal(cyclic.length,1);assert.equal(cyclic[0].items.length,2);
assert.equal(spaceRoomGroups(rooms,[{id:'orphan',parentId:'missing',chatIds:['a']}])[0].items[0].id,'a');
