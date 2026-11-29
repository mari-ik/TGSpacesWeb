import {i18nText,i18nTemplate} from './i18n.js?v=233';
export function createPublicationEditor(h) {
 const {esc,icon}=h;
 const listStyles=[['checks',i18nText('Галочки'),'check'],['bullets',i18nText('Маркеры'),'list'],['numbers',i18nText('Цифры'),'list'],['letters',i18nText('Буквы'),'note']];
 const presentations=[['plain',i18nText('Обычная запись'),'note'],['quote',i18nText('Цитата'),'sparkle']];
 const audienceIcon=id=>id==='public'?'globe':id==='members'?'users':'lock';
 const audienceHint=id=>id==='public'?i18nText('Открытая публикация'):id==='members'?i18nText('Внутри пространства'):i18nText('Личная запись');
 const choice=(action,id,label,description,mark,selected)=>`<button type="button" class="pub-choice-option" data-action="${action}" data-id="${esc(id)}" aria-pressed="${selected}">${mark}<span><strong>${esc(label)}</strong>${description?`<small>${esc(description)}</small>`:''}</span>${selected?icon('check','pub-choice-check'):''}</button>`;
 function picker(kind,label,current,mark,options,extra='') {
  return `<details class="pub-picker pub-picker-${kind} ${extra}" name="publication-picker"><summary aria-label="${esc(label+': '+current)}">${mark}<span><small>${esc(label)}</small><strong>${esc(current)}</strong></span>${icon('arrow','pub-picker-chevron')}</summary><div class="pub-picker-menu" aria-label="${esc(label)}">${options}</div></details>`;
 }
 function saveForm(el) {
  const form=el?.closest?.('#publication-form');
  if(!form||!h.getDraft())return null;
  if(form.dataset.uploading){h.toast(i18nText('Дождитесь загрузки фотографий'));return null;}
  h.captureDraft(form);return form;
 }
 function show() {
  const draft=h.getDraft();if(!draft)return;
  const state=h.getState(),format=draft.format,fields=draft.fields||{},source=state.spaces.find(s=>s.id===draft.spaceId),spaces=state.spaces.filter(h.canPublishSpace),formats=h.formats(),audiences=h.audienceOptions(draft.spaceId),spec=formats.find(f=>f[0]===format)||formats[0];
  if(!audiences.some(([id])=>id===draft.audience))draft.audience=audiences[0][0];
  if(draft.audience!=='public')draft.allowRecommendations=false;
  const input=(name,label,required=false,type='text',placeholder='')=>`<label class="pub-field pub-field-${name}"><span>${esc(label)}</span><input class="input" type="${type}" name="${name}" value="${esc(fields[name]||'')}" placeholder="${esc(placeholder)}" ${required?'required':''} ${type==='text'?'maxlength="240"':''}></label>`;
  const area=(name,label,required=false,placeholder='')=>`<label class="pub-field pub-field-${name}"><span>${esc(label)}</span><textarea class="input" name="${name}" rows="${name==='body'?6:4}" maxlength="15000" placeholder="${esc(placeholder)}" ${required?'required':''}>${esc(fields[name]||'')}</textarea></label>`;
  const sourceChoices=choice('publication-pick-source','',state.profile.name,i18nText('Личная стена'),h.avatar(state.profile),!draft.spaceId)+spaces.map(sp=>choice('publication-pick-source',sp.id,sp.name,i18nText('Стена пространства'),h.spaceMark(sp),sp.id===draft.spaceId)).join('');
  const formatChoices=formats.map(([id,label,ic,description])=>choice('publication-pick-format',id,label,description,`<i class="pub-choice-icon">${icon(ic)}</i>`,id===format)).join('');
  const audienceChoices=audiences.map(([id,label])=>choice('publication-pick-audience',id,label,audienceHint(id),`<i class="pub-choice-icon">${icon(audienceIcon(id))}</i>`,id===draft.audience)).join('');
  let specific='';
  if(format==='checklist')specific=i18nTemplate`<div class="pub-field"><span>Вид списка</span><div class="pub-style-options" role="group" aria-label="Вид списка">${listStyles.map(([id,label,ic])=>`<button type="button" data-action="publication-pick-list-style" data-id="${id}" aria-pressed="${draft.listStyle===id}">${id==='numbers'?'<b>1.</b>':id==='letters'?i18nText('<b>А.</b>'):icon(ic)}${esc(label)}</button>`).join('')}</div></div>${area('items',i18nText('Пункты списка'),true,i18nText('Каждый пункт с новой строки'))}`;
  if(format==='poll')specific=area('items',i18nText('Варианты ответа'),true,i18nText('Не менее двух вариантов, каждый с новой строки'));
  if(format==='perspectives')specific=i18nTemplate`<div class="pub-perspectives"><fieldset class="comparison-fields"><legend>Первый взгляд</legend>${input('firstTitle',i18nText('Название'),true)}${area('firstArgument',i18nText('Аргумент'),true)}</fieldset><fieldset class="comparison-fields"><legend>Второй взгляд</legend>${input('secondTitle',i18nText('Название'),true)}${area('secondArgument',i18nText('Аргумент'),true)}</fieldset></div>`;
  if(format==='collection')specific=`<div class="collection-fields-list stack">${(draft.collection||[{},{}]).map(h.collectionItemFields).join('')}</div>${h.btn(i18nText('Добавить элемент'),'short-add-item','plus','pub-add-item')}`;
  if(format==='event')specific=i18nTemplate`<div class="event-compose-fields">${input('eventDate',i18nText('Дата'),true,'date')}${input('eventTime',i18nText('Время'),true,'time')}</div>${input('eventLocation',i18nText('Место или онлайн-ссылка'),true)}<small class="pub-helper">Часовой пояс: ${esc(Intl.DateTimeFormat().resolvedOptions().timeZone)}</small>`;
  const labels={event:i18nText('Описание мероприятия'),guide:i18nText('Шаги'),serial:i18nText('Эпизоды'),longread:i18nText('Страницы'),record:i18nText('Текст')},pages=['longread','serial','guide'].includes(format),bodyRequired=['longread','serial','guide','event'].includes(format),maxImages=['guide','serial'].includes(format)?20:3;
  const body=area('body',labels[format]||i18nText('Пояснение — необязательно'),bodyRequired,pages?i18nText('Начните с названия страницы и продолжите текстом. Между страницами поставьте --- на отдельной строке.'):i18nText('Что хотите рассказать?'));
  const presentation=fields.presentation==='quote'?'quote':'plain';
  const content=format==='record'?i18nTemplate`${input('title',i18nText('Заголовок — необязательно'),false,'text',i18nText('Дайте записи название'))}${body}<input type="hidden" name="presentation" value="${presentation}"><div class="pub-presentation" role="group" aria-label="Оформление записи">${presentations.map(([id,label,ic])=>`<button type="button" data-action="publication-pick-presentation" data-id="${id}" aria-pressed="${presentation===id}">${icon(ic)}${label}</button>`).join('')}</div>`:`<div class="pub-format-hint">${icon(spec[2])}<span>${esc(spec[3])}</span></div>${input('title',i18nText('Заголовок'),true)}${input('subtitle',i18nText('Короткое описание — необязательно'))}${specific}${body}`;
  h.showEditor(i18nText('Новая публикация'),i18nTemplate`<form id="publication-form" class="stack short-compose publication-compose" data-space="${esc(draft.spaceId)}" data-format="${esc(format)}" data-list-style="${esc(draft.listStyle)}"><div class="pub-topline">${picker('source',i18nText('От чьего лица'),source?.name||state.profile.name,source?h.spaceMark(source):h.avatar(state.profile),sourceChoices)}${picker('format',i18nText('Формат'),spec[1],icon(spec[2]),formatChoices)}</div><section class="pub-writing ${format==='record'?'pub-record':''}" aria-label="Содержание публикации">${content}</section><section class="pub-media" aria-label="Фотографии"><div class="publication-media-editor" id="publication-images-preview">${h.publicationImages(draft)}</div><label class="button publication-upload pub-upload">${icon('image')}Добавить фото<input id="publication-images" type="file" accept="image/jpeg,image/png,image/webp" multiple class="sr-only"></label><small class="pub-helper">${maxImages===20?i18nText('Фотографии идут по порядку шагов или эпизодов. До 20 фото.'):i18nText('До трёх фотографий.')} Каждая до 5 МБ.</small></section><section class="pub-publishing" aria-label="Параметры публикации"><input type="hidden" name="audience" value="${esc(draft.audience)}">${picker('audience',i18nText('Кому видно'),audiences.find(([id])=>id===draft.audience)?.[1]||'',icon(audienceIcon(draft.audience)),audienceChoices)}<label class="publication-recommendations pub-recommendations"><input type="checkbox" name="allowRecommendations" ${draft.audience==='public'&&draft.allowRecommendations?'checked':''} ${draft.audience!=='public'?'disabled':''}><span>Показывать в рекомендациях<small>${draft.audience==='public'?i18nText('Публикацию смогут найти в Live.'):i18nText('Доступно для публикаций, которые видны всем.')}</small></span></label></section><div class="pub-submit"><p class="form-error" role="alert"></p><button type="submit" class="button button-primary button-block pub-publish">${icon('send')}<span>Опубликовать</span></button></div></form>`);
 }
 const actions={
  'publication-pick-format':el=>{if(!saveForm(el))return;const draft=h.getDraft();if(!h.formats().some(f=>f[0]===el.dataset.id))return;draft.format=el.dataset.id;show();},
  'publication-pick-source':el=>{if(!saveForm(el))return;const id=el.dataset.id,state=h.getState();if(id&&!state.spaces.some(s=>s.id===id&&h.canPublishSpace(s))){h.toast(i18nText('Публиковать от лица пространства могут его администраторы'));return;}const draft=h.getDraft();draft.spaceId=id;draft.audience=h.audienceOptions(id)[0][0];draft.allowRecommendations=draft.audience==='public';show();},
  'publication-pick-audience':el=>{if(!saveForm(el))return;const draft=h.getDraft();if(!h.audienceOptions(draft.spaceId).some(([id])=>id===el.dataset.id))return;draft.audience=el.dataset.id;if(draft.audience!=='public')draft.allowRecommendations=false;show();},
  'publication-pick-presentation':el=>{if(!saveForm(el)||!presentations.some(([id])=>id===el.dataset.id))return;h.getDraft().fields.presentation=el.dataset.id;show();},
  'publication-pick-list-style':el=>{if(!saveForm(el)||!listStyles.some(([id])=>id===el.dataset.id))return;h.getDraft().listStyle=el.dataset.id;show();}
 };
 function captureEvent(event) {
  const target=event.target,form=target?.closest?.('#publication-form');
  if(!form||target.type==='file'||!h.getDraft())return false;
  h.captureDraft(form);return true;
 }
 return {show,actions,onInput:captureEvent,onChange:captureEvent};
}
