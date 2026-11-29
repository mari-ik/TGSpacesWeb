export const updateKey=post=>`${post.id}:${post.short?.contentRevision||0}`;
export function overviewPreferences(candidates,saved={}) {
  const personal=candidates.find(c=>c.kind==='chat'&&c.chatKind==='direct')||candidates.find(c=>c.kind==='chat');
  const previousDefaults=[personal?.key,'saved','updates'].filter(Boolean);
  const defaults=['spaces',personal?.key,'saved','assistant','updates'].filter(Boolean);
  const allowed=new Set(candidates.map(c=>c.key));
  const legacyDefaults=Array.isArray(saved.shortcuts)&&saved.shortcuts.length===previousDefaults.length&&saved.shortcuts.every((key,index)=>key===previousDefaults[index]);
  const keys=Array.isArray(saved.shortcuts)&&!legacyDefaults?saved.shortcuts:defaults;

  let migrated=saved.spacesShortcutRevision===1?keys:['spaces',...keys];

  if(saved.assistantShortcutRevision!==1&&keys.length&&!migrated.includes('assistant')){
    const index=migrated.indexOf('spaces')+1;
    migrated=[...migrated.slice(0,index),'assistant',...migrated.slice(index)];
  }
  return {shortcuts:[...new Set(migrated)].filter(key=>allowed.has(key)).sort((a,b)=>Number(b==='spaces')-Number(a==='spaces')),seenUpdates:Array.isArray(saved.seenUpdates)?saved.seenUpdates:[],spacesShortcutRevision:1,assistantShortcutRevision:1};
}
