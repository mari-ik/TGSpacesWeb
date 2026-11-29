import {i18nLocale} from './i18n.js?v=233';
export function spaceDirectoryPreferences(saved={}) {
 return {pinnedIds:Array.isArray(saved.pinnedIds)?[...new Set(saved.pinnedIds)].filter(id=>typeof id==='string'):[],filter:['all','owned','member'].includes(saved.filter)?saved.filter:'all',sort:['name','name-desc','activity'].includes(saved.sort)?saved.sort:'name'};
}
export function selectSpaceDirectory(spaces,preferences={},query='',activity={}) {
 const prefs=spaceDirectoryPreferences(preferences),text=query.trim().toLocaleLowerCase(i18nLocale);
 const visible=spaces.filter(s=>(prefs.filter==='all'||prefs.filter==='owned'&&s.membership==='owner'||prefs.filter==='member'&&['admin','member'].includes(s.membership))&&`${s.name} ${s.description||''}`.toLocaleLowerCase(i18nLocale).includes(text));
 const compare=(a,b)=>a.name.localeCompare(b.name,i18nLocale,{numeric:true,sensitivity:'base'});
 const sorted=visible.slice().sort(prefs.sort==='activity'?(a,b)=>(Number(activity[b.id])||0)-(Number(activity[a.id])||0)||compare(a,b):prefs.sort==='name-desc'?(a,b)=>compare(b,a):compare);
 const byId=new Map(visible.map(s=>[s.id,s])),pinned=prefs.pinnedIds.map(id=>byId.get(id)).filter(Boolean),pins=new Set(pinned.map(s=>s.id));
 const remaining=sorted.filter(s=>!pins.has(s.id));
 return {pinned,owned:remaining.filter(s=>s.membership==='owner'),member:remaining.filter(s=>['admin','member'].includes(s.membership)),all:sorted,visible};
}
