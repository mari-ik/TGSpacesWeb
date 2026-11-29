import {i18nLanguage,i18nLocale,i18nText,i18nTemplate} from './i18n.js?v=233';
const TYPES = [
  ['all',i18nText('Все материалы'),'layers'],['notes',i18nText('Заметки'),'note'],
  ['checklists',i18nText('Чек-листы'),'check'],['saved',i18nText('Записи'),'bookmark'],
  ['media',i18nText('Медиа'),'image'],['files',i18nText('Файлы'),'file'],['links',i18nText('Ссылки'),'link'],
  ['archive',i18nText('Архив ролей'),'box'],
];
const DEMO_FILES = [
  {id:'project-brief',title:i18nText('Концепция пространства'),fileUrl:i18nLanguage==='en'?'assets/project-brief.en.txt':'assets/project-brief.txt',detail:i18nText('Текстовый документ · пример')},
  {id:'travel-checklist',title:i18nText('Список перед поездкой'),fileUrl:i18nLanguage==='en'?'assets/travel-checklist.en.txt':'assets/travel-checklist.txt',detail:i18nText('Текстовый документ · пример')},
];
const LIST_COLORS = [
  ['#87c5e8',i18nText('Голубой')],['#a9a0ee',i18nText('Лавандовый')],['#e8a5bc',i18nText('Розовый')],
  ['#e9b482',i18nText('Персиковый')],['#d7c37e',i18nText('Песочный')],['#88c8ab',i18nText('Мятный')],
];
const LIST_ICONS = [['folder',i18nText('Папка')],['book',i18nText('Книга')],['compass',i18nText('Компас')],['bolt',i18nText('Идея')],['heart',i18nText('Сердце')],['briefcase',i18nText('Работа')]];
const LIST_DEFAULTS = {travel:{color:'#87c5e8',icon:'compass'},books:{color:'#a9a0ee',icon:'book'},ideas:{color:'#e9b482',icon:'bolt'}};

export function createSaved(h) {
  const {esc,icon,btn,ibtn,card,row}=h;
  let query='';
  const state=()=>h.getState();
  const ui=()=>h.getUi();
  const collections=()=>state().collections||[];
  const ownAuthor=id=>id===state().profile.id||id?.startsWith('sub:')&&(state().roles||[]).some(r=>r.id===id.slice(4));
  const safeHttp=value=>{try{const u=new URL(String(value||''));return ['https:','http:'].includes(u.protocol)?u.href:'';}catch{return '';}};
  const images=item=>[...new Set((Array.isArray(item.images)?item.images:[]).filter(src=>typeof src==='string'&&src))];
  const plural=(n,one,few,many)=>i18nLanguage==='en'?(n===1?(one==='photos'?'photo':one):many):n%10===1&&n%100!==11?one:n%10>=2&&n%10<=4&&(n%100<12||n%100>14)?few:many;
  const materialCount=n=>`${n} ${plural(n,i18nText('материал'),i18nText('материала'),i18nText('материалов'))}`;
  function appearance(c={}){
    const fallback=LIST_DEFAULTS[c.id]||{color:LIST_COLORS[0][0],icon:'folder'};
    const emoji=typeof c.emoji==='string'?c.emoji.trim():'';
    return {
      color:/^#[0-9a-f]{6}$/iu.test(c.color||'')?c.color:fallback.color,
      icon:LIST_ICONS.some(([id])=>id===(c.listIcon||c.icon))?(c.listIcon||c.icon):fallback.icon,
      emoji:emoji?[...new Intl.Segmenter('ru',{granularity:'grapheme'}).segment(emoji)][0].segment:'',
    };
  }
  function listMark(c,extra=''){
    const look=appearance(c);
    return `<span class="library-list-mark ${extra}" style="--list-color:${look.color}" aria-hidden="true">${look.emoji?esc(look.emoji):icon(look.icon)}</span>`;
  }
  const textOf=item=>[item.title,item.text,item.short?.title,...(item.items||[]).map(i=>i.text),item.sourceLabel,item.sourceUrl,item.fileName,item.fileUrl].filter(Boolean).join(' ');
  function memberships(entry){
    const item=entry.item,key=entry.membershipKind+':'+item.id,links=state().settings.savedLists||{};
    return collections().filter(c=>item.collectionId===c.id||(links[c.id]||[]).includes(key));
  }
  function source(entry){
    const n=entry.item;
    if(!n.sourceLabel&&!n.sourceUrl&&!n.sourceMessageId)return '';
    const label=n.sourceLabel||i18nText('Сохранено из сообщения'),url=safeHttp(n.sourceUrl);
    return `<div class="library-source">${icon('forward')}${url?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}${icon('external')}</a>`:`<span>${esc(label)}</span>`}</div>`;
  }
  function tags(entry){
    const lists=memberships(entry);
    return lists.length?`<div class="library-memberships">${lists.map(c=>`<button type="button" data-action="saved-list" data-id="${esc(c.id)}">${esc(c.name)}</button>`).join('')}</div>`:'';
  }
  function entries(){
    const found=[],bookmarked=new Set(state().bookmarks||[]),seen=new Set();
    const add=(kind,item,membershipKind=kind,extra={})=>{
      const key=kind+':'+item.id;if(seen.has(key))return;seen.add(key);
      found.push({key,kind,membershipKind,item,search:textOf(item),...extra});
    };
    for(const n of state().notes||[])add('note',n);
    for(const c of state().settings.organizer?.checklists||[])add('checklist',c);
    for(const p of h.allPosts()){
      if(bookmarked.has(p.id))add('post',p);
      else if(p.author===state().profile.id&&(p.roleId||'personal')==='personal'&&!p.spaceId&&images(p).length)add('media',p,'post');
    }
    for(const f of DEMO_FILES)add('file',f);
    for(const p of state().posts||[])if(ownAuthor(p.author)&&(p.roleId||'personal')!=='personal'&&!p.spaceId&&!bookmarked.has(p.id))add('archive',p,'post');
    return found;
  }
  function urls(entry){
    const text=[entry.item.text,entry.item.sourceUrl].filter(Boolean).join(' '),urls=[];
    for(const match of text.matchAll(/https?:\/\/[^\s<>"']+/giu)){
      const url=safeHttp(match[0].replace(/[.,!?;:»\])}]+$/gu,''));
      if(url&&!urls.includes(url))urls.push(url);
    }
    return urls;
  }
  function hasFile(entry){return entry.kind==='file'||!!safeHttp(entry.item.fileUrl)||/^\/?(?:uploads|assets)\/[\w./%-]+$/u.test(entry.item.fileUrl||'');}
  function matchesType(entry,type){
    if(type==='archive')return entry.kind==='archive';
    if(entry.kind==='archive')return false;
    if(type==='all')return true;
    if(type==='notes')return entry.kind==='note';
    if(type==='checklists')return entry.kind==='checklist';
    if(type==='saved')return entry.kind==='post';
    if(type==='media')return images(entry.item).length>0;
    if(type==='files')return hasFile(entry);
    if(type==='links')return ['note','post'].includes(entry.kind)&&urls(entry).length>0;
    return true;
  }
  function selectedType(){return TYPES.some(t=>t[0]===ui().organizerTab)?ui().organizerTab:'all';}
  function filtered(all=entries(),list=ui().savedList||'all'){
    const type=selectedType(),q=query.trim().toLocaleLowerCase(i18nLocale);
    return all.filter(e=>matchesType(e,type)&&(list==='all'||memberships(e).some(c=>c.id===list))&&(!q||e.search.toLocaleLowerCase(i18nLocale).includes(q)));
  }
  function noteCard(entry){
    const n=entry.item,photos=images(n),text=n.text||'';
    return i18nTemplate`<article class="card library-note">${photos.length?i18nTemplate`<button type="button" class="library-note-cover" data-action="note" data-id="${esc(n.id)}" aria-label="Открыть заметку: ${esc(n.title)}"><img src="${esc(photos[0])}" alt="Из сохранённого сообщения" loading="lazy">${photos.length>1?`<span>${icon('image')}${photos.length}</span>`:''}</button>`:''}<button type="button" class="library-note-open" data-action="note" data-id="${esc(n.id)}"><span class="library-entry-kicker">${icon('note')}Заметка</span><h3>${esc(n.title||i18nText('Без названия'))}</h3>${text?`<p>${esc(text)}</p>`:''}</button>${source(entry)}${tags(entry)}${n.updated?`<small class="library-date">${esc(n.updated)}</small>`:''}</article>`;
  }
  function checklistCard(entry){
    const c=entry.item,items=c.items||[],done=items.filter(i=>i.done).length;
    return card(i18nTemplate`<div class="library-checklist-head"><div><span class="library-entry-kicker">${icon('check')}Чек-лист</span><h3>${esc(c.title)}</h3></div>${ibtn('more',i18nText('Действия с чек-листом ')+c.title,'saved-checklist-menu',{id:c.id})}</div><div class="library-progress" aria-label="Выполнено ${done} из ${items.length}"><span style="width:${items.length?Math.round(done/items.length*100):0}%"></span></div><small class="library-checklist-count">${done} из ${items.length} выполнено</small>${items.map((i,index)=>`<button type="button" class="library-checklist-item" data-action="checklist-item" data-id="${esc(c.id)}" data-index="${index}" role="checkbox" aria-checked="${!!i.done}"><span class="library-checkbox">${i.done?icon('check'):''}</span><span>${esc(i.text)}</span></button>`).join('')}${tags(entry)}`,'library-checklist');
  }
  function mediaCard(entry){
    const photos=images(entry.item),own=entry.kind==='media',name=entry.item.title||entry.item.short?.title||(own?i18nText('Медиа профиля'):i18nText('Сохранённая запись'));
    return card(`<div class="library-entry-label"><span>${icon('image')}${esc(name)}</span><small>${photos.length} ${plural(photos.length,i18nText('фото'),i18nText('фото'),i18nText('фото'))}</small></div><div class="library-media-grid">${photos.map(src=>i18nTemplate`<button type="button" data-action="photo" data-src="${esc(src)}" aria-label="Открыть фотографию"><img src="${esc(src)}" alt="${esc(name)}" loading="lazy"></button>`).join('')}</div>${source(entry)}${tags(entry)}<small class="library-date">${own?i18nText('Из ваших записей'):i18nText('Из сохранённого материала')}</small>`,'library-media-card');
  }
  function fileCard(entry){
    const n=entry.item,url=safeHttp(n.fileUrl)||(/^\/?(?:uploads|assets)\/[\w./%-]+$/u.test(n.fileUrl||'')?n.fileUrl:''),name=n.fileName||n.title||i18nText('Файл');
    return card(`<a class="library-file" href="${esc(url)}" target="_blank" rel="noopener noreferrer"><span class="library-file-icon">${icon('file')}</span><span class="grow"><strong>${esc(name)}</strong><small>${esc(n.detail||i18nText('Сохранённый файл'))}</small></span>${icon('external')}</a>${source(entry)}${tags(entry)}`,'library-file-card');
  }
  function linkCard(entry){
    const title=entry.item.title||entry.item.short?.title||i18nText('Сохранённая запись');
    return card(i18nTemplate`<span class="library-entry-kicker">${icon('link')}Ссылки из ${entry.kind==='note'?i18nText('заметки'):i18nText('записи')}</span><h3>${esc(title)}</h3><div class="library-links">${urls(entry).map(url=>{const u=new URL(url);return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer"><span class="library-link-mark">${icon('globe')}</span><span class="grow"><strong>${esc(u.hostname.replace(/^www\./u,''))}</strong><small>${esc(url)}</small></span>${icon('external')}</a>`;}).join('')}</div>${tags(entry)}`,'library-link-card');
  }
  function entryHtml(entry){
    const type=selectedType();
    if(type==='media'||entry.kind==='media')return mediaCard(entry);
    if(type==='links')return linkCard(entry);
    if(type==='files'||entry.kind==='file')return fileCard(entry);
    if(entry.kind==='note')return noteCard(entry);
    if(entry.kind==='checklist')return checklistCard(entry);
    return `<div class="library-post">${tags(entry)}${h.postCard(entry.item)}</div>`;
  }
  function resultHeading(items){
    const list=collections().find(c=>c.id===ui().savedList),type=TYPES.find(t=>t[0]===selectedType());
    return `<div class="library-result-heading">${list&&ui().savedGrouped?listMark(list,'library-list-mark-small'):''}<h2>${esc(list?.name||(selectedType()==='all'?i18nText('Все материалы'):type[1]))}</h2><span>${materialCount(items.length)}</span></div>`;
  }
  function listTiles(all){
    const selected=ui().savedList||'all',counts=new Map();
    for(const entry of filtered(all,'all'))for(const list of memberships(entry))counts.set(list.id,(counts.get(list.id)||0)+1);
    return i18nTemplate`<section class="library-lists" aria-label="Мои списки"><div class="library-lists-heading"><h2>Мои списки</h2>${selected!=='all'?i18nTemplate`<button type="button" data-action="saved-list" data-id="all">${icon('back')}Все материалы</button>`:''}</div><div class="library-list-grid">${collections().map(c=>{
      const count=counts.get(c.id)||0,look=appearance(c);
      return `<article class="library-list-tile" style="--list-color:${look.color}"><button type="button" class="library-list-open" data-action="saved-list" data-id="${esc(c.id)}" aria-pressed="${selected===c.id}">${listMark(c)}<strong>${esc(c.name)}</strong><small>${materialCount(count)}</small>${selected===c.id?`<span class="library-list-selected" aria-hidden="true">${icon('check')}</span>`:''}</button>${ibtn('more',i18nText('Оформление списка «')+c.name+'»','saved-list-edit',{id:c.id},'library-list-menu')}</article>`;
    }).join('')}<button type="button" class="library-list-tile library-list-new" data-action="new-collection"><span class="library-list-mark" aria-hidden="true">${icon('plus')}</span><strong>Новый список</strong></button></div></section>`;
  }
  function resultBody(){
    const all=entries(),items=filtered(all);
    let body=`<div class="library-entries">${items.map(entryHtml).join('')}</div>`;
    if(!items.length)body=`<div class="library-empty">${icon(query?'search':'bookmark')}<h3>${query?i18nText('Ничего не найдено'):i18nText('Здесь пока пусто')}</h3><p>${query?i18nText('Попробуйте другой запрос или снимите фильтры.'):i18nText('Сохраняйте сообщения и записи или добавьте свою заметку.')}</p>${selectedType()!=='all'||ui().savedList!=='all'?btn(i18nText('Сбросить фильтры'),'library-reset','','button-ghost'):''}${query?btn(i18nText('Очистить поиск'),'library-clear-search','','button-ghost'):selectedType()==='all'&&ui().savedList==='all'?btn(i18nText('Добавить материал'),'saved-create','plus','button-soft'):''}</div>`;
    return `${ui().savedGrouped?listTiles(all):''}${resultHeading(items)}${selectedType()==='media'?i18nText('<p class="library-view-help">Фотографии из ваших записей и сохранённых материалов.</p>'):selectedType()==='archive'?i18nText('<p class="library-view-help">Прежние записи рабочих ролей. Они сохранены здесь и не публикуются на личной стене.</p>'):''}${body}`;
  }
  function listChip(c){
    const id=c?.id||'all',active=(ui().savedList||'all')===id;
    return `<button type="button" class="library-list-chip" data-action="saved-list" data-id="${esc(id)}" aria-pressed="${active}">${esc(c?.name||i18nText('Все'))}</button>`;
  }
  function view(){
    const type=TYPES.find(t=>t[0]===selectedType()),mode=ui().savedGrouped?i18nText('По спискам'):i18nText('Сплошной список');
    return i18nTemplate`<div class="saved-library stack-lg"><div class="library-navigation"><div class="library-toolbar"><label class="search-field library-search">${icon('search')}<input type="search" id="saved-search" value="${esc(query)}" placeholder="Поиск в сохранённом" aria-label="Поиск в сохранённом" autocomplete="off"></label><button type="button" class="icon-button" data-action="library-type-menu" aria-label="Тип материала: ${esc(type[1])}" title="${esc(type[1])}" aria-haspopup="menu" aria-pressed="${selectedType()!=='all'}">${icon('sliders')}</button><button type="button" class="icon-button" data-action="library-view-menu" aria-label="Вид: ${mode}" title="${mode}" aria-haspopup="menu">${icon(ui().savedGrouped?'grid':'list')}</button></div>${ui().savedGrouped?'':i18nTemplate`<nav class="library-list-chips" aria-label="Списки сохранённого">${listChip(null)}${collections().map(listChip).join('')}</nav>`}</div><div class="library-results" id="saved-library-results">${resultBody()}</div>${ibtn('plus',i18nText('Добавить заметку, чек-лист или список'),'saved-create',{},'floating-action saved-library-fab')}</div>`;
  }
  function editList(id='',item=''){
    const list=collections().find(c=>c.id===id),look=appearance(list),colors=LIST_COLORS.some(([color])=>color===look.color)?LIST_COLORS:[...LIST_COLORS,[look.color,i18nText('Текущий цвет')]];
    h.showSheet(list?i18nText('Оформление списка'):i18nText('Новый список'),i18nTemplate`<form class="stack library-list-editor" id="collection-form" data-id="${esc(list?.id||'')}" data-item="${esc(item)}"><div class="library-list-editor-heading"><div id="library-list-preview">${listMark(look)}</div>${h.field(i18nText('Название'),'name',list?.name||'')}</div><fieldset><legend>Цвет списка</legend><div class="library-color-options">${colors.map(([color,label])=>`<label title="${label}"><input class="sr-only" type="radio" name="color" value="${color}" aria-label="${label}" ${look.color===color?'checked':''}><span style="--list-color:${color}">${icon('check')}</span></label>`).join('')}</div></fieldset><fieldset><legend>Иконка</legend><div class="library-icon-options">${LIST_ICONS.map(([name,label])=>`<label title="${label}"><input class="sr-only" type="radio" name="listIcon" value="${name}" aria-label="${label}" ${!look.emoji&&look.icon===name?'checked':''}><span>${icon(name)}</span></label>`).join('')}</div></fieldset><label class="field library-emoji-field">Или свой эмодзи<input class="input" name="emoji" value="${esc(look.emoji)}" maxlength="16" placeholder="Например, ✨" autocomplete="off" aria-label="Эмодзи списка"></label><p class="form-error" role="alert"></p><button class="button button-primary button-block" type="submit">${list?i18nText('Сохранить'):item?i18nText('Создать и сохранить'):i18nText('Создать список')}</button></form>`);
  }
  function updateListPreview(form){
    const values=Object.fromEntries(new FormData(form));
    form.querySelector('#library-list-preview').innerHTML=listMark(values);
  }
  function updateResults(){
    const target=document.getElementById('saved-library-results');
    if(target)target.innerHTML=resultBody();
  }
  const actions={
    'saved-list':el=>{h.closeSheet();h.go('saved',{savedList:el.dataset.id||'all'});},
    'saved-group':async()=>{ui().savedGrouped=!ui().savedGrouped;state().settings.savedView=ui().savedGrouped?'grouped':'list';await h.persist();h.render(false);},
    'library-view-menu':()=>h.showPopover(i18nText('Вид сохранённого'),[['list',i18nText('Сплошной список'),'list'],['grouped',i18nText('По спискам'),'grid']].map(([mode,label,name])=>row(label,'','library-view',name,{mode},(!!ui().savedGrouped===(mode==='grouped'))?icon('check','accent'):'')).join('')),
    'library-view':async el=>{h.closeSheet();ui().savedGrouped=el.dataset.mode==='grouped';state().settings.savedView=ui().savedGrouped?'grouped':'list';await h.persist();h.render(false);},
    'dashboard-organizer':el=>{h.closeSheet();h.go('saved',{organizerTab:el.dataset.tab||'all'});},
    'library-type-menu':()=>{
      const all=entries();
      h.showPopover(i18nText('Тип материала'),TYPES.map(([id,label,name])=>row(label,materialCount(all.filter(e=>matchesType(e,id)).length),'library-type',name,{id},selectedType()===id?icon('check','accent'):'')).join(''));
    },
    'library-type':el=>{h.closeSheet();h.go('saved',{organizerTab:el.dataset.id});},
    'library-reset':()=>h.go('saved',{organizerTab:'all',savedList:'all'}),
    'library-clear-search':()=>{query='';h.render(false);},
    'new-collection':()=>editList(),
    'saved-new-list':el=>editList('',el.dataset.item||''),
    'saved-list-edit':el=>editList(el.dataset.id),
  };
  function onInput(event){
    const input=event.target,form=input.form;
    if(form?.id==='collection-form'){
      if(input.name==='emoji'&&input.value.trim())for(const radio of form.querySelectorAll('[name="listIcon"]'))radio.checked=false;
      if(input.name==='listIcon')form.elements.emoji.value='';
      updateListPreview(form);return true;
    }
    if(input.id!=='saved-search')return false;query=input.value;updateResults();return true;
  }
  const summary=()=>({materials:entries().filter(e=>matchesType(e,'all')).length});
  return {view,actions,onInput,summary,appearance};
}
