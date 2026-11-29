import fs from 'node:fs';
import assert from 'node:assert/strict';
import {initializeDemoDiscussions} from '../web/publication-discussion.js';

const kits=JSON.parse(fs.readFileSync(new URL('../web/shorts.json',import.meta.url)));
const posts=kits.map(k=>({id:k.id,short:{},comments:[]}));
const custom=posts.find(p=>p.id==='read-books');
custom.comments.push({id:'authored',name:'Читатель',text:'Мой собственный комментарий'});
initializeDemoDiscussions(posts,kits);
assert.equal(custom.comments.length,1,'Authored discussion is never replaced or padded with demo comments');
assert.equal(posts.find(p=>p.id==='read-dragons').comments.length,3);
const once=JSON.stringify(posts);initializeDemoDiscussions(posts,kits);assert.equal(JSON.stringify(posts),once);
custom.comments.length=0;initializeDemoDiscussions(posts,kits);assert.equal(custom.comments.length,0,'Removed comments do not return');

const lake=kits.find(k=>k.id==='read-lake-weekend');
assert(lake.demoArchived,'The photo story stays stored but leaves the demo recommendation feed');
const books=kits.find(k=>k.id==='read-books');
assert.equal(new Set(books.slides[0].books.map(b=>b.image)).size,5);
for(const [i,book]of books.slides[0].books.entries()){
 assert(book.image.startsWith('assets/shorts/books/'));
 assert.equal(books.slides[i+1].cover,book.image,'Overview and detail use the same real edition');
}
for(const kit of kits){
 for(const src of [kit.cover,...kit.slides.flatMap(s=>[s.cover,...(s.books||[]).map(b=>b.image)])].filter(Boolean))assert(fs.existsSync(new URL('../web/'+src,import.meta.url)),src);
}
const perspectives=kits.find(k=>k.id==='read-dragons');
assert.equal(perspectives.slides.length,3);
assert(perspectives.slides.slice(1).every(s=>s.sections.length===3&&s.detail.length>300));
console.log('Live: relevant assets, book/detail consistency, photo story preserved outside recommendations, idempotent sample comments and authored comments preserved.');
