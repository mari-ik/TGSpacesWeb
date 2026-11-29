import {i18nText,i18nTemplate} from './i18n.js?v=233';
import {avatar,btn,esc} from './ui-kit.js?v=233';
import {identityDescription,receivedPresentation,presentedContact} from './profile-model.js?v=233';

export function demoShareActions() {
  return `<div class="profile-share-actions">${btn(i18nText('В Telegram'),'telegram-share','send','button-ghost')}${btn(i18nText('Ссылка'),'share-copy','link','button-ghost')}</div>`;
}

export function demoShareCard() {
  return i18nTemplate`<div class="stack profile-share"><img class="profile-share-qr" src="assets/profile-share-qr.svg" alt="Демонстрационный QR-код" width="248" height="248">${demoShareActions()}</div>`;
}

export function createProfileSharing(h) {
  const kindLabel=identity=>identity.kind==='subprofile'?i18nText('Субпрофиль'):i18nText('Основной профиль');
  function identityCard(identity,extra='') {
    const profile=identity.profile||{},name=profile.name||i18nText('Профиль'),description=identityDescription(profile);
    return `<div class="row ${extra}">${avatar({...profile,name})}<span class="grow"><h3>${esc(name)}</h3>${description?`<span class="profile-subtitle">${esc(description)}</span>`:''}<span class="profile-kind-chip">${kindLabel(identity)}</span></span></div>`;
  }
  function open() {
    const identity=h.getIdentity();
    if(!identity)return;
    h.showSheet(identity.kind==='subprofile'?i18nText('Поделиться субпрофилем'):i18nText('Поделиться основным профилем'),demoShareCard());
  }
  function addContact(contact,roleId) {
    const profiles=h.getProfiles(),selected=profiles.find(p=>p.roleId===roleId)||profiles.find(p=>p.roleId==='personal')||profiles[0];
    if(!contact||!selected)return;
    const received=receivedPresentation(contact),presentation=presentedContact(contact);
    const peer={kind:received.kind,profile:presentation};
    const choices=profiles.map(identity=>{
      const description=identityDescription(identity.profile),label=[identity.profile.name,description].filter(Boolean).join(' · ');
      return `<option value="${esc(identity.roleId)}"${identity.roleId===selected.roleId?' selected':''}>${esc(label)}</option>`;
    }).join('');
    h.showSheet(i18nText('Добавить в контакты'),i18nTemplate`<form id="profile-contact-form" class="stack profile-contact-confirm" data-id="${esc(contact.id)}" data-profile-ref="${esc(received.ref)}"><div class="stack"><p class="caption muted">Вы сохраняете</p>${identityCard(peer,'contact-peer-identity')}</div><label class="field" for="profile-contact-role">Вы будете видны как<select id="profile-contact-role" name="roleId" class="input">${choices}</select></label><div class="contact-own-identity">${identityCard(selected)}</div><p class="form-error" role="alert"></p><button class="button button-primary button-block" type="submit">Добавить</button></form>`);
  }
  function updateContactIdentity(form) {
    const roleId=form?.querySelector('[name="roleId"]')?.value,target=form?.querySelector('.contact-own-identity');
    const selected=h.getProfiles().find(p=>p.roleId===roleId);
    if(!target||!selected)return false;
    target.innerHTML=identityCard(selected);
    return true;
  }
  return {open,addContact,updateContactIdentity};
}
