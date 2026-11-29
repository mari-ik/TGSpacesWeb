import {i18nText} from './i18n.js?v=233';
const compact = value => typeof value==='string'?value.trim().replace(/\s+/g,' '):'';

export function profileAccess(preferences={},validContextIds=['personal']) {
  const saved=preferences?.profileAccess||{},valid=new Set(validContextIds);
  const audience=['everyone','contacts','nobody'].includes(saved.audience)?saved.audience:preferences?.publicProfile===false?'nobody':'everyone';
  const contexts=Array.isArray(saved.contextIds)?saved.contextIds:['personal'];
  return {audience,contextIds:[...new Set(contexts.filter(id=>valid.has(id)))]};
}

export function canViewProfile(preferences,viewerContact,validContextIds=['personal']) {
  const access=profileAccess(preferences,validContextIds);
  if(access.audience==='everyone')return true;
  if(access.audience==='nobody'||!viewerContact||viewerContact.saved===false)return false;
  const contexts=Array.isArray(viewerContact.contextIds)?viewerContact.contextIds:[viewerContact.roleId||'personal'];
  return contexts.some(id=>access.contextIds.includes(id));
}

export function mainProfileLinkVisible(subPreferences,mainPreferences,viewerContact,validContextIds=['personal']) {
  return subPreferences?.showMainProfile===true&&canViewProfile(mainPreferences,viewerContact,validContextIds);
}

export function identityDescription(profile,fallback='') {
  return compact(profile?.occupation)||compact(typeof profile?.bio==='string'?profile.bio.trim().split(/\r?\n/)[0]:'')||compact(fallback);
}

export function receivedPresentation(contact={}) {
  const presentation=contact?.presentation&&typeof contact.presentation==='object'?contact.presentation:{};
  const ref=compact(presentation.ref)||compact(contact?.profileRef)||compact(contact?.id);
  const kind=ref.startsWith('sub:')||presentation.kind==='subprofile'||contact?.presentation==='subprofile'?'subprofile':'main';
  return {kind,name:compact(presentation.name)||compact(contact?.name),occupation:identityDescription(presentation,identityDescription(contact)),ref};
}

export function presentedContact(contact) {
  if(!contact||typeof contact!=='object')return contact;
  const presentation=contact.presentation&&typeof contact.presentation==='object'?contact.presentation:null;
  const received=receivedPresentation(contact);
  if(received.kind==='main'&&!presentation)return contact;
  const profile=received.kind==='subprofile'?{...presentation}:{...contact,...presentation};
  return {...profile,id:contact.id,name:compact(presentation?.name)|| (received.kind==='subprofile'?i18nText('Субпрофиль'):compact(contact.name)),occupation:identityDescription(presentation,received.kind==='subprofile'?'':identityDescription(contact)),avatar:compact(presentation?.avatar)||(received.kind==='subprofile'?'':compact(contact.avatar)),kind:received.kind,presentationRef:received.ref};
}
