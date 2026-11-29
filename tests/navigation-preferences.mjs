import {i18nText,i18nTemplate,i18nLocale,withLanguage} from '../web/i18n.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../web/app.js',import.meta.url),'utf8');
let writes=0,fail=false,menu='';
const state={settings:{notifications:true,theme:'dark'}};
const context={state,icon:name=>`<svg data-icon="${name}"></svg>`,
 row:(label,sub,action,icon,data={},right='')=>`<button data-action="${action}" data-icon="${icon}">${label}${right}</button>`,
 showPopover:(title,body)=>{menu=body;},render:()=>{},persist:async()=>{if(fail)throw Error('offline');writes++;}};
Object.assign(context,{i18nText,i18nTemplate,i18nLocale,withLanguage});
vm.createContext(context);
for(const name of ['appMenu','toggleDoNotDisturb']){
 const start=source.search(new RegExp('(?:async )?function '+name+'\\('));
 const rest=source.slice(start+1),next=/\n(?:async )?function /.exec(rest);
 vm.runInContext(source.slice(start,start+1+next.index),context);
}
context.appMenu();assert.match(menu,/aria-checked="false"/);assert.match(menu,/data-icon="bell"/);
await context.toggleDoNotDisturb();assert.equal(state.settings.notifications,false);assert.equal(writes,1);
context.appMenu();assert.match(menu,/aria-checked="true"/);assert.match(menu,/data-icon="bell-off"/);
assert.match(menu,/data-action="open-saved"/);assert.doesNotMatch(menu,/Светлая тема|chat-theme|data-action="theme"/);
await context.toggleDoNotDisturb();assert.equal(state.settings.notifications,true);
fail=true;await assert.rejects(()=>context.toggleDoNotDisturb(),/offline/);
assert.equal(state.settings.notifications,true);
state.settings.notifications=false;context.appMenu();assert.match(menu,/aria-checked="true"/);
console.log('Navigation preferences: shared Do Not Disturb state, toggle, saved menu entries and rollback passed.');

let own=true,selected='personal';
Object.assign(context,{ui:{section:'profile'},profileNotificationSaving:false,ownsViewedProfile:()=>own,profileRoleId:()=>selected,roles:()=>[{id:'personal'},{id:'astra'},{id:'creator'}]});
for(const name of ['profileNotificationsMuted','toggleProfileNotifications']){
 const start=source.search(new RegExp('(?:async )?function '+name+'\\('));
 const rest=source.slice(start+1),next=/\n(?:async )?function /.exec(rest);
 vm.runInContext(source.slice(start,start+1+next.index),context);
}
fail=false;state.settings.notifications=true;
await context.toggleProfileNotifications();assert.equal(context.profileNotificationsMuted(),true);
assert.equal(state.settings.notifications,true);
selected='astra';assert.equal(context.profileNotificationsMuted(),false);
await context.toggleProfileNotifications();assert.equal(context.profileNotificationsMuted(),true);
selected='personal';await context.toggleProfileNotifications();assert.equal(context.profileNotificationsMuted(),false);
assert.equal(state.settings.profileNotifications.astra,false);
fail=true;const before=JSON.stringify(state.settings);await assert.rejects(()=>context.toggleProfileNotifications(),/offline/);assert.equal(JSON.stringify(state.settings),before);
fail=false;own=false;await context.toggleProfileNotifications();assert.equal(JSON.stringify(state.settings),before);
own=true;selected='missing';await context.toggleProfileNotifications();assert.equal(JSON.stringify(state.settings),before);
selected='creator';context.profileNotificationSaving=true;await context.toggleProfileNotifications();assert.equal(JSON.stringify(state.settings),before);
context.profileNotificationSaving=false;delete state.settings.profileNotifications;fail=true;
await assert.rejects(()=>context.toggleProfileNotifications(),/offline/);assert.equal(state.settings.profileNotifications,undefined);
console.log('Profile notifications: independent identities, unchanged global DND, owner guards, pending-save guard and failed-save rollback passed.');
