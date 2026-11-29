import {i18nLocale,i18nText} from './i18n.js?v=233';
export const INTERESTS = [
  {id:'art',label:i18nText('Искусство')}, {id:'music',label:i18nText('Музыка')},
  {id:'books',label:i18nText('Книги')}, {id:'cinema',label:i18nText('Кино')},
  {id:'design',label:i18nText('Дизайн')}, {id:'photography',label:i18nText('Фотография')},
  {id:'travel',label:i18nText('Путешествия')}, {id:'technology',label:i18nText('Технологии')},
  {id:'science',label:i18nText('Наука')}, {id:'sport',label:i18nText('Спорт')},
  {id:'running',label:i18nText('Бег')}, {id:'games',label:i18nText('Игры')},
  {id:'nature',label:i18nText('Природа')}, {id:'food',label:i18nText('Кулинария')},
  {id:'projects',label:i18nText('Проекты')},
  {id:'self-development',label:i18nText('Саморазвитие')}, {id:'psychology',label:i18nText('Психология')},
  {id:'entrepreneurship',label:i18nText('Предпринимательство')}, {id:'personal-brand',label:i18nText('Личный бренд')},
];
const key = value => value.trim().toLocaleLowerCase(i18nLocale);
const byId = new Map(INTERESTS.map(tag=>[tag.id,tag]));
const byLabel = new Map(INTERESTS.map(tag=>[key(tag.label),tag]));
function legacyTags(profile) {
  return (typeof profile?.interests==='string'?profile.interests.split(','):[])
    .map(label=>label.trim()).filter(Boolean)
    .map(label=>byLabel.get(key(label))||{id:'custom:'+key(label),label});
}
export function profileInterestTags(profile) {
  const legacy=legacyTags(profile),custom=new Map(legacy.map(tag=>[tag.id,tag]));
  const tags=Array.isArray(profile?.interestTags)?profile.interestTags.map(id=>byId.get(id)||custom.get(id)).filter(Boolean):legacy;
  return [...new Map(tags.map(tag=>[tag.id,tag])).values()];
}
export function interestOptions(profile) {
  return [...INTERESTS,...profileInterestTags(profile).filter(tag=>!byId.has(tag.id))];
}
export function interestSelection(profile,values) {
  const allowed=new Set(interestOptions(profile).map(tag=>tag.id));
  return [...new Set(values)].filter(id=>allowed.has(id));
}
