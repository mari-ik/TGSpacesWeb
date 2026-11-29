export const i18nLanguage = typeof location !== 'undefined' && new URL(location.href).searchParams.get('lang') === 'en' ? 'en' : 'ru';
export const i18nLocale = i18nLanguage === 'en' ? 'en-US' : 'ru-RU';
if (typeof document !== 'undefined') {
  document.documentElement.lang = i18nLanguage;
  if (i18nLanguage === 'en') {
    const loading = document.querySelector('.loading-screen span:last-child');
    if (loading) loading.textContent = 'Your space';
    const description = document.querySelector('meta[name="description"]');
    if (description) description.content = 'Telegram Spaces: home, conversations, spaces and extensions.';
  }
}
let dictionary = {};
if (i18nLanguage === 'en') {
  const response = await fetch(new URL('./locales/en.json?v=233', import.meta.url));
  if (!response.ok) throw new Error('Could not load English translations');
  dictionary = await response.json();
}
const cyrillic = /[А-Яа-яЁё]/u;
const fragments = /[^<>"'\n]*[А-Яа-яЁё][^<>"'\n]*/gu;
const escapeMarkup = value => value.replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
function lookup(value) {
  const key = value.trim();
  if (!Object.hasOwn(dictionary, key)) return value;
  return value.slice(0, value.indexOf(key)) + dictionary[key] + value.slice(value.indexOf(key) + key.length);
}
function markup(value) {
  return value.replace(fragments, fragment => {
    const key = fragment.trim();
    if (!Object.hasOwn(dictionary, key)) return fragment;
    const offset = fragment.indexOf(key);
    return fragment.slice(0, offset) + escapeMarkup(dictionary[key]) + fragment.slice(offset + key.length);
  });
}
export function i18nText(value) {
  if (i18nLanguage !== 'en' || typeof value !== 'string' || !cyrillic.test(value)) return value;
  if (Object.hasOwn(dictionary, value.trim())) return lookup(value);
  if (/<\/?[a-z][^>]*>/i.test(value)) return markup(value);
  return value.split('\n').map(line => Object.hasOwn(dictionary, line.trim()) ? lookup(line) : markup(line)).join('\n');
}
export function i18nTemplate(strings, ...values) {
  return strings.reduce((result, part, index) => result + (i18nLanguage === 'en' ? markup(part) : part) + (index < values.length ? values[index] : ''), '');
}
export function localizeDemo(value) {
  if (i18nLanguage !== 'en') return value;
  if (typeof value === 'string') return i18nText(value).replace(/^(\d+),(\d+)(K|M)$/u, '$1.$2$3');
  if (Array.isArray(value)) return value.map(localizeDemo);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, localizeDemo(item)]));
  return value;
}
export function withLanguage(value) {
  const url = value instanceof URL ? value : new URL(value, typeof location !== 'undefined' ? location.href : undefined);
  if (i18nLanguage === 'en') url.searchParams.set('lang', 'en');
  else url.searchParams.delete('lang');
  return url;
}
export function changeLanguage(language) {
  if (!['ru', 'en'].includes(language) || language === i18nLanguage) return;
  const url = new URL(location.href);
  if (language === 'en') url.searchParams.set('lang', 'en');
  else url.searchParams.delete('lang');
  location.assign(url.href);
}
