import assert from 'node:assert/strict';
import {ASSISTANT_MODEL_PLAN,currentAssistantModel,connectTelegramModel,connectOwnModel,disconnectAssistantModel,useAssistantModel} from '../web/assistant-model-connection.js';

assert.deepEqual(ASSISTANT_MODEL_PLAN,{priceStars:300,periodDays:30,requests:500});
assert(Object.isFrozen(ASSISTANT_MODEL_PLAN));
const store={history:[{text:'Сохранённый разговор'}],connections:[{assistantId:'orbit',permissions:{readMessages:false}}],preferred:{'profile:lina':'writer'},rights:{readMessages:false,publishReplies:false}};
const fields=Object.keys(store),before=structuredClone(store),references=Object.fromEntries(fields.map(key=>[key,store[key]]));
const unchanged=()=>{
 for(const key of fields){assert.strictEqual(store[key],references[key]);assert.deepEqual(store[key],before[key]);}
};
assert.equal(currentAssistantModel(store),null);
assert.equal(useAssistantModel(store),false);
assert.deepEqual(connectTelegramModel(store),{mode:'telegram',model:'auto',remaining:500});
const copy=currentAssistantModel(store);copy.remaining=0;
assert.equal(currentAssistantModel(store).remaining,500);
for(let count=0;count<500;count++)assert.equal(useAssistantModel(store),true);
assert.deepEqual(currentAssistantModel(store),{mode:'telegram',model:'auto',remaining:0});
const exhausted=JSON.stringify(store);
assert.equal(useAssistantModel(store),false);assert.equal(JSON.stringify(store),exhausted);
unchanged();

assert.deepEqual(connectOwnModel(store),{mode:'own',provider:'Моё подключение',model:'Своя модель'});
const own=JSON.stringify(store);
for(let count=0;count<3;count++)assert.equal(useAssistantModel(store),true);
assert.equal(JSON.stringify(store),own);unchanged();
connectTelegramModel(store);assert.equal(currentAssistantModel(store).remaining,500);unchanged();
disconnectAssistantModel(store);assert.equal(currentAssistantModel(store),null);
assert.equal(useAssistantModel(store),false);assert.deepEqual(store,before);unchanged();

for(const modelConnection of [
 null,[],{},'telegram',
 {mode:'external',model:'auto',remaining:500},
 {mode:'telegram',model:'another',remaining:500},
 ...[-1,501,0.5,NaN,Infinity,'500',undefined].map(remaining=>({mode:'telegram',model:'auto',remaining})),
 {mode:'own',provider:'Реальный провайдер',model:'Своя модель'},
 {mode:'own',provider:'Моё подключение',model:'Другая модель'},
]) {
 const invalid={modelConnection};
 assert.equal(currentAssistantModel(invalid),null);
 assert.equal(useAssistantModel(invalid),false);
 assert.strictEqual(invalid.modelConnection,modelConnection);
}
assert.equal(currentAssistantModel(null),null);assert.equal(useAssistantModel(undefined),false);
const noisy={modelConnection:{mode:'own',provider:'Моё подключение',model:'Своя модель',extra:'Не часть подключения'}};
assert.deepEqual(currentAssistantModel(noisy),{mode:'own',provider:'Моё подключение',model:'Своя модель'});

console.log('Assistant model: explicit connection choices, finite Telegram allowance, inert own connection, invalid-state rejection and unchanged conversation/access settings passed.');
