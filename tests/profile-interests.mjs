import assert from 'node:assert/strict';
import {profileInterestTags,interestOptions,interestSelection} from '../web/profile-interests.js';

const profile={interests:'Книги, ДИЗАЙН, книги, Керамика'};
assert.deepEqual(profileInterestTags(profile),[
  {id:'books',label:'Книги'}, {id:'design',label:'Дизайн'},
  {id:'custom:керамика',label:'Керамика'},
]);
assert.deepEqual(profileInterestTags({}),[]);
assert.deepEqual(profileInterestTags({...profile,interestTags:[]}),[]);
assert.deepEqual(profileInterestTags({...profile,interestTags:['music','music','unknown','custom:керамика']}),[
  {id:'music',label:'Музыка'}, {id:'custom:керамика',label:'Керамика'},
]);
assert(interestOptions(profile).some(tag=>tag.id==='custom:керамика'));
assert.deepEqual(interestSelection(profile,['music','music','art','custom:керамика','unlisted']),['music','art','custom:керамика']);
assert.deepEqual(interestSelection(profile,[]),[]);
assert.equal(profile.interests,'Книги, ДИЗАЙН, книги, Керамика');
console.log('Profile interests: legacy labels preserved, stable IDs, deduplication, allowed choices and explicit empty selection passed.');
