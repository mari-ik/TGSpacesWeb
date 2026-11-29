import {i18nLocale} from './i18n.js?v=233';
export function conversationLocation(room,space,topic=false) {
  const group=spaceRoomGroups([room],space?.hub?.folders||[]).find(group=>group.items.length);
  return [space?.name,group?.folder.name,topic?room.name:''].filter(Boolean).filter((name,index,names)=>name!==names[index-1]).join(' › ');
}

export function spaceRoomGroups(rooms,folders) {
  const byId=new Map(folders.map(folder=>[folder.id,folder])),roots=new Map();
  for(const folder of folders) {
    let root=folder;
    const path=[];
    while(root.parentId&&byId.has(root.parentId)) {
      const cycleStart=path.indexOf(root);
      if(cycleStart>=0){root=path.slice(cycleStart).sort((a,b)=>folders.indexOf(a)-folders.indexOf(b))[0];break;}
      path.push(root);root=byId.get(root.parentId);
    }
    roots.set(root.id,root);
  }
  return [...roots.values()].map(folder=>({folder,items:selectSpaceRooms(rooms,folders,{folderId:folder.id}).items}));
}
export function selectSpaceRooms(rooms,folders,{folderId='all',query='',unread=false}={}) {
  const selected=folders.find(folder=>folder.id===folderId);
  const folderIds=new Set();
  if(selected) {
    const pending=[selected.id];
    while(pending.length) {
      const id=pending.pop();
      if(folderIds.has(id))continue;
      folderIds.add(id);
      for(const child of folders)if(child.parentId===id)pending.push(child.id);
    }
  } else for(const folder of folders)folderIds.add(folder.id);
  const assigned=new Set(folders.flatMap(folder=>folder.chatIds||[]));
  const allowed=selected?new Set(folders.filter(folder=>folderIds.has(folder.id)).flatMap(folder=>folder.chatIds||[])):null;
  const text=query.trim().toLocaleLowerCase(i18nLocale);
  const items=rooms.filter(room=>(!unread||Number(room.unread)>0)&&(!allowed||allowed.has(room.id))&&(folderId!=='__unfiled'||!assigned.has(room.id)))
    .filter(room=>(room.name+' '+(room.last?.sender||'')+' '+(room.last?.text||'')).toLocaleLowerCase(i18nLocale).includes(text))
    .sort((a,b)=>(Number(b.order)||0)-(Number(a.order)||0));
  return {items,folder:selected,folderId:selected?.id||(folderId==='__unfiled'?'__unfiled':'all'),folderIds,unfiled:items.filter(room=>!assigned.has(room.id))};
}
