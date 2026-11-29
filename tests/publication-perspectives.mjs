import assert from 'node:assert/strict';
import {initializePerspectives, perspectiveResults, choosePerspective} from '../web/publication-perspectives.js';

const original={title:'Может ли ИИ понимать?',body:'Один вопрос, две позиции.',sources:[{title:'Исследование',url:'https://example.com/paper'}],views:[
 {title:'Может',summary:'Первая позиция',argument:'Авторский аргумент\nсо второй строкой',example:'Возражение первой стороны'},
 {title:'Не может',summary:'Вторая позиция',argument:'Другой полный аргумент',example:'Ответ второй стороны'},
]};
const short={format:'perspectives',slides:[structuredClone(original)]};
initializePerspectives(short);
assert.equal(short.slides.length,3);
assert.deepEqual(short.previousPerspectiveSlide,original);
assert.equal(short.slides[0].body,original.body);
assert.equal(short.slides[0].views,undefined);
for(const [i,view]of original.views.entries()){
 const slide=short.slides[i+1];
 assert.equal(slide.title,view.title);
 assert.equal(slide.argument,view.argument);
 assert.equal(slide.quote,view.example);
 assert(slide.detail.includes(view.argument),'The full reader retains the complete authored text');
 assert.deepEqual(slide.sources,original.sources);
}
const once=JSON.stringify(short);initializePerspectives(short);assert.equal(JSON.stringify(short),once);
assert.deepEqual(perspectiveResults(short),{counts:[0,0],total:0,choice:null,percentages:[0,0]});
assert.equal(choosePerspective(short,0),true);
assert.deepEqual(perspectiveResults(short),{counts:[1,0],total:1,choice:0,percentages:[100,0]});
assert.equal(choosePerspective(short,0),false,'Repeated choice never creates another vote');
assert.equal(choosePerspective(short,1),true);
assert.deepEqual(perspectiveResults(short),{counts:[0,1],total:1,choice:1,percentages:[0,100]});
assert.equal(choosePerspective(short,2),false);assert.equal(choosePerspective(short,'0'),false);
const voted=JSON.stringify(short);initializePerspectives(short);assert.equal(JSON.stringify(short),voted);

short.perspectiveVotes=[1264,876];short.perspectiveVote=undefined;
choosePerspective(short,0);assert.equal(perspectiveResults(short).total,2141);
choosePerspective(short,1);assert.equal(perspectiveResults(short).total,2141);
assert.deepEqual(perspectiveResults(short).counts,[1264,877]);
assert.equal(perspectiveResults(short).percentages.reduce((n,x)=>n+x),100);

const legacy={format:'perspectives',slides:[{title:'Вопрос',choices:[{text:'Да',detail:'Первый текст'},{text:'Нет',detail:'Второй текст'}]}]};
initializePerspectives(legacy);assert.equal(legacy.slides[1].argument,'Первый текст');assert.equal(legacy.slides[2].title,'Нет');
const other={format:'poll',slides:[original]};initializePerspectives(other);assert.equal(other.slides.length,1);assert.equal(choosePerspective(other,0),false);
console.log('Perspectives: three-slide migration preserves authored content; one changeable vote, valid counts, rounding, idempotence and other formats preserved.');
