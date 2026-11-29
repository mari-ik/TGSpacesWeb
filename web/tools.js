import {i18nLocale,i18nLanguage,i18nText,i18nTemplate} from './i18n.js?v=233';
import {REAL_EXTENSIONS} from './extensions-catalog.js?v=233';
import {currentAssistantModel} from './assistant-model-connection.js?v=233';

const KINDS={bots:{label:i18nText('Боты'),single:i18nText('Бот'),icon:'chat'},miniapps:{label:i18nText('Мини-аппы'),single:i18nText('Мини-апп'),icon:'grid'},assistants:{label:i18nText('Ассистенты'),single:i18nText('ИИ-ассистент'),icon:'sparkle'}};
const SORTS={downloads:i18nText('По установкам'),rating:i18nText('По рейтингу'),name:i18nText('По названию')};
const LEGACY_BOTS=[
 {id:'bot-remind',name:i18nText('Напомни'),icon:'bell',tint:'#c7a6e7',tagline:i18nText('Напоминания без лишних настроек'),tags:[i18nText('Планирование')]},
 {id:'bot-polls',name:i18nText('Опросник'),icon:'list',tint:'#95c4ce',tagline:i18nText('Помогает принять решение вместе'),tags:[i18nText('Опросы')]},
 {id:'bot-files',name:i18nText('Файлер'),icon:'folder',tint:'#e2bf80',tagline:i18nText('Файлы и ссылки по простым командам'),tags:[i18nText('Файлы')]},
 {id:'bot-schedule',name:i18nText('Пост по плану'),icon:'calendar',tint:'#9bbd9e',tagline:i18nText('Публикации выходят вовремя'),tags:[i18nText('Планирование')]}
];
const TASK_ICONS={'Планирование':'calendar','Напоминания':'bell','Тексты':'note','Творчество':'sparkle','Изображения':'image','Финансы':'briefcase','Разработка':'box','Для разработчиков':'box','ИИ-инфраструктура':'layers','Опросы':'list','Публикации':'send','Стикеры':'image','Перевод':'globe','Обучение':'compass','Команды':'users','Файлы':'folder','Покупки':'box'};

export function createTools(h){
 const {esc,icon,btn,ibtn}=h;
 const ui={tab:'miniapps',mine:false,query:'',tag:'',official:false,sort:'downloads',detailId:'',detailType:'miniapps',detailOrigin:''};
 const state=()=>h.getState();
 const settings=()=>state().settings;
 const keyFor=a=>`${a.type}:${a.id}`;
 const dataFor=a=>({id:a.id,type:a.type});
 let inputTimer;

 function initialize(){
  settings().installedApps||=[];
  settings().installedBots||=[];
  settings().installedExternalAssistants||=[];
  settings().extensionFavorites||=[];
  settings().extensionReviews||={};
  if(!settings().extensionShowcaseSeed){settings().installedApps=[...new Set([...settings().installedApps,'wallet'])];settings().installedExternalAssistants=[...new Set([...settings().installedExternalAssistants,'mira'])];settings().extensionShowcaseSeed=1;}
  const saved=settings().toolsCatalog||{};
  for(const key of ['tab','mine','query','tag','official','sort'])if(saved[key]!==undefined)ui[key]=saved[key];
  if(!KINDS[ui.tab])ui.tab='miniapps';
  if(!SORTS[ui.sort])ui.sort='downloads';
  ui.mine=!!ui.mine;ui.official=!!ui.official;ui.query=String(ui.query||'');
  ui.tag=ui.tag===i18nText('Все задачи')?'':String(ui.tag||'');
 }
 function savePreferences(){settings().toolsCatalog={tab:ui.tab,mine:ui.mine,query:ui.query,tag:ui.tag,official:ui.official,sort:ui.sort};}
 function legacyEntry(a,type){
  return {...a,type,legacy:true,demo:true,developer:i18nText('Команда прототипа'),tint:a.tint||a.color||'#a6c8d3',tagline:a.tagline||a.text||'',description:a.description||a.tagline||a.text||'',tags:a.tags||[a.category||i18nText('Планирование')],price:i18nText('Пример в прототипе'),features:a.features||[a.tagline||a.text||i18nText('Сохранённое расширение')],permissions:a.permissions||[],contexts:type==='assistants'?[i18nText('Профиль'),i18nText('Чаты'),i18nText('Пространства')]:['Telegram']};
 }
 function catalog(){
  const legacy=[...h.getAppCatalog().map(a=>legacyEntry(a,'miniapps')),...LEGACY_BOTS.map(a=>legacyEntry(a,'bots')),...h.getAssistants().map(a=>legacyEntry(a,'assistants'))];
  const real=REAL_EXTENSIONS.map(a=>({...a,tint:a.tint||'#a6c8d3',tags:a.tags||[],features:a.features||[],permissions:a.permissions||[],contexts:a.contexts||[]}));
  return [...real,...legacy.filter(a=>!real.some(b=>b.id===a.id&&b.type===a.type))];
 }
 const find=(id,type)=>catalog().find(a=>a.id===id&&a.type===type&&!a.catalogHidden);
 function installKey(a){return a.type==='bots'?'installedBots':a.type==='miniapps'?'installedApps':'installedExternalAssistants';}
 const isMine=a=>a.type==='assistants'&&a.legacy?(settings().assistants?.installed||[]).includes(a.id):(settings()[installKey(a)]||[]).includes(a.id);
 const isFavorite=a=>(settings().extensionFavorites||[]).includes(keyFor(a));
 const connections=a=>(settings().assistants?.connections||[]).filter(c=>c.assistantId===a.id);
 const compact=n=>i18nLanguage==='en'?new Intl.NumberFormat(i18nLocale,{notation:'compact',maximumFractionDigits:1}).format(Number(n||0)):Number(n||0)>=1000000?(Number(n)/1000000).toLocaleString(i18nLocale,{maximumFractionDigits:1})+i18nText(' млн'):Number(n||0)>=1000?(Number(n)/1000).toLocaleString(i18nLocale,{maximumFractionDigits:0})+i18nText(' тыс.'):String(n||0);
 const rating=a=>Number(a.rating||4.7).toLocaleString(i18nLocale,{minimumFractionDigits:1,maximumFractionDigits:1});
 const mark=(a,extra='')=>`<span class="market-icon ${extra} ${a.logo?'has-logo':''}" style="--market-tint:${esc(a.tint)}" aria-hidden="true">${a.logo?`<img src="${esc(a.logo)}" alt="" loading="lazy">`:a.letter?`<b>${esc(a.letter)}</b>`:icon(a.icon||'box')}</span>`;
 const detailAttrs=a=>`data-action="tool-detail" data-id="${esc(a.id)}" data-type="${a.type}"`;
 function toolCard(a){
  return i18nTemplate`<button type="button" class="market-product" ${detailAttrs(a)} aria-label="Подробнее: ${esc(a.name)}">${mark(a)}<span class="market-product-copy"><strong>${esc(a.name)}${a.officialTelegram?i18nTemplate`<span class="market-telegram-mark" aria-label="От Telegram">${icon('check')}</span>`:''}</strong><span class="market-product-tagline">${esc(a.tagline)}</span><span class="market-product-meta"><small class="market-product-source">${esc(a.developer)}</small><span class="market-product-metrics"><span>${icon('star')}${rating(a)}</span><span>${icon('download')}${compact(a.downloads||98000)}</span></span></span></span>${isMine(a)?i18nTemplate`<span class="market-installed" aria-label="Мои">${icon('check')}</span>`:icon('arrow','market-card-chevron')}</button>`;
 }
 function available(){return catalog().filter(a=>!a.catalogHidden&&a.type===ui.tab&&(a.type==='assistants'||!a.legacy||ui.mine&&isMine(a))&&(!ui.mine||isMine(a))&&(!ui.official||a.officialTelegram));}
 function tags(){return [...new Set(available().flatMap(a=>a.tags))];}
 function filtered(){
  const q=ui.query.trim().replace(/^@/,'').toLocaleLowerCase(i18nLocale);
  return available().filter(a=>(!ui.tag||a.tags.includes(ui.tag))&&(!q||[a.name,a.username||'',...(a.searchNames||[])].some(name=>String(name).toLocaleLowerCase(i18nLocale).includes(q))))
   .sort((a,b)=>ui.sort==='name'?a.name.localeCompare(b.name,i18nLocale):ui.sort==='rating'?(b.rating||0)-(a.rating||0)||(b.downloads||0)-(a.downloads||0):(b.downloads||0)-(a.downloads||0));
 }
 function installedStrip(){
  const installed=catalog().filter(a=>!a.catalogHidden&&a.type===ui.tab&&isMine(a)&&(!ui.official||a.officialTelegram));
  if(!installed.length||ui.mine||ui.query.trim()||ui.tag)return '';
  return i18nTemplate`<section class="market-installed-section"><div class="market-result-heading"><h3>Мои расширения</h3><button type="button" class="market-text-action" data-action="tool-mine" data-mine="true">Все${icon('arrow')}</button></div><div class="market-installed-strip">${installed.map(a=>`<button type="button" ${detailAttrs(a)}>${mark(a)}<span>${esc(a.name)}</span></button>`).join('')}</div></section>`;
 }
 function cocoonBanner(){
  const a=find('cocoon','miniapps');
  if(!a||ui.tab!=='miniapps'||ui.mine||ui.query.trim()||ui.tag||ui.official&&!a.officialTelegram)return '';
  return i18nTemplate`<section class="market-cocoon-feature"><button type="button" ${detailAttrs(a)}><span class="market-feature-kicker">Cocoon</span><strong>Вычисления для ИИ</strong><span class="market-feature-description">Зарабатывайте на своих<br>GPU-мощностях</span><span class="market-feature-caption">Подробнее${icon('arrow')}</span></button><div class="market-server-art" aria-hidden="true"><i></i><i></i><i></i><span>${icon('sparkle')}</span></div></section>`;
 }
 function results(){
  const items=filtered();
  return i18nTemplate`${installedStrip()}${cocoonBanner()}<div class="market-result-heading"><h3>${ui.mine?i18nTemplate`${ibtn('back',i18nText('Вернуться в каталог'),'tool-mine',{mine:false},'glass market-catalog-back')}Мои расширения`:ui.query.trim()?i18nText('Результаты поиска'):i18nText('Каталог')}</h3><div class="market-heading-controls"><button class="market-sort" type="button" data-action="tool-sort-menu" aria-label="Сортировка: ${SORTS[ui.sort]}">${icon('sliders')}<span>${SORTS[ui.sort]}</span>${icon('down')}</button></div></div>${items.length?`<div class="market-product-grid">${items.map(toolCard).join('')}</div>`:`<div class="market-empty">${icon(ui.mine?'box':'search')}<h3>${ui.mine?i18nText('Пока пусто'):i18nText('Ничего не нашлось')}</h3><p>${ui.mine?i18nText('Здесь появятся ваши расширения.'):i18nText('Попробуйте другое название или снимите фильтр.')}</p>${btn(i18nText('Показать все'),'tool-reset','','button-soft')}</div>`}`;
 }
 function view(options){
  if(options)open(options);
  if(ui.tag&&!tags().includes(ui.tag))ui.tag='';
  return i18nTemplate`<section class="market"><div class="market-kind-tabs" role="tablist" aria-label="Виды расширений">${Object.entries(KINDS).map(([id,k])=>`<button type="button" role="tab" data-action="tool-kind" data-type="${id}" aria-selected="${ui.tab===id}">${icon(k.icon)}<span>${k.label}</span></button>`).join('')}</div><label class="search-field market-search">${icon('search')}<input type="search" id="market-search" value="${esc(ui.query)}" placeholder="Поиск расширений" aria-label="Поиск расширений" autocomplete="off"><button type="button" class="icon-button market-clear-search" data-action="tool-clear-search" aria-label="Очистить поиск" ${ui.query?'':'hidden'}>${icon('close')}</button></label><div class="market-task-tags" role="group" aria-label="Фильтры каталога"><button type="button" class="market-official-filter" data-action="tool-official" aria-pressed="${ui.official}">${icon('send')}<span>От Telegram</span></button>${tags().map(tag=>`<button type="button" data-action="tool-tag" data-tag="${esc(tag)}" aria-pressed="${ui.tag===tag}">${icon(TASK_ICONS[tag]||'grid')}<span>${esc(tag)}</span></button>`).join('')}</div><div id="market-results">${results()}</div></section>`;
 }
 function installButton(a){
  if(a.type==='assistants'){
   const installed=isMine(a),needsModel=installed&&a.legacy&&!currentAssistantModel(settings().assistants);
   return btn(!installed?i18nText('Добавить'):needsModel?i18nText('Настроить'):i18nText('Открыть'),!installed?'assistant-install':needsModel?'assistant-setup':'assistant-person-write',!installed?'plus':needsModel?'sliders':'chat','button-primary market-open',{id:a.id,context:'profile',target:state().profile.id});
  }
  return a.id==='cocoon'?btn(i18nText('Открыть'),'tool-open-cocoon','','button-primary market-open'): i18nText('<button type="button" class="button button-primary market-open" disabled>Открыть</button>');
 }
 function connectionName(c){
  if(c.contextType==='profile')return i18nText('Мой профиль');
  if(c.contextType==='space')return state().spaces.find(s=>s.id===c.contextId)?.name||i18nText('Пространство');
  if(c.contextType==='folder')return state().spaces.find(s=>s.id===c.spaceId)?.hub?.folders?.find(f=>f.id===c.contextId)?.name||i18nText('Папка пространства');
  return state().contacts.find(p=>p.id===c.contextId)?.name||h.getChats?.().find(chat=>chat.id===c.contextId)?.name||i18nText('Выбранный чат');
 }
 function detailsConnections(a){
  const items=connections(a);
  if(a.type!=='assistants'||!a.legacy||!isMine(a))return '';
  return i18nTemplate`<section class="market-detail-section"><h2>Подключения</h2>${items.length?`<div class="market-connections">${items.map(c=>`<button type="button" data-action="assistant-manage" data-id="${esc(c.id)}">${icon(c.contextType==='profile'?'user':c.contextType==='space'?'layers':'chat')}<span><strong>${esc(connectionName(c))}</strong><small>${esc({manual:i18nText('По запросу'),draft:i18nText('Сначала черновик'),automatic:i18nText('Автоматически')}[c.mode]||i18nText('По запросу'))}</small></span><i class="market-connection-status ${c.enabled?'':'is-paused'}">${c.enabled?i18nText('Включён'):i18nText('Пауза')}</i>${icon('arrow')}</button>`).join('')}</div>`:i18nTemplate`<p class="market-body-copy">${currentAssistantModel(settings().assistants)?i18nText('Откройте личный разговор по кнопке «Открыть».'):i18nText('Подключите модель по кнопке «Настроить». Затем можно открыть личный разговор.')} Помощника пространства выбирает его администратор.</p>`}</section>`;
 }
 function reviews(a){
  const entries=[...(Array.isArray(settings().extensionReviews?.[keyFor(a)])?settings().extensionReviews[keyFor(a)]:[]),...(a.reviews||[])];
  return i18nTemplate`<section class="market-detail-section market-reviews"><div class="market-section-title"><h2>Оценки и отзывы</h2>${btn(i18nText('Написать отзыв'),'tool-review','edit','button-soft',dataFor(a))}</div><div class="market-review-summary"><strong>${rating(a)}</strong><span><span class="market-review-stars" aria-hidden="true">★★★★★</span><small>${compact(a.ratingCount||1400)} оценок</small></span><div class="market-rating-bars">${[90,32,15,5,2].map(n=>`<i style="--rating-width:${n}%"></i>`).join('')}</div></div><div class="market-reviews-list">${entries.map(item=>i18nTemplate`<article class="market-review"><div><strong>${esc(item.author||item.title||i18nText('Ваш отзыв'))}</strong><small>${esc(item.date||item.createdAt?new Date(item.date||item.createdAt).toLocaleDateString(i18nLocale,{day:'numeric',month:'short'}):i18nText('Сегодня'))}</small></div><span class="market-review-stars" aria-label="${Number(item.rating)} из 5">${'★'.repeat(Number(item.rating))}${'☆'.repeat(5-Number(item.rating))}</span><p>${esc(item.text)}</p></article>`).join('')}</div></section>`;
 }
 function preview(a){
  if(a.id==='cocoon')return i18nTemplate`<section class="market-screen-gallery" aria-label="Скриншоты Cocoon"><div class="market-screen-shot co-shot"><div class="store-preview-top"><strong>Cocoon</strong>${icon('more')}</div><div class="store-preview-income"><small>Ваш доход</small><strong>38,70 TON</strong><span>↗ +12% за 30 дней</span><div class="store-preview-bars">${[16,23,31,46,58,73].map(n=>`<i style="height:${n}px"></i>`).join('')}</div></div><div class="store-preview-metrics"><span><b>2</b>узла</span><span><b>18 420</b>запросов</span><span><b>99,8%</b>аптайм</span></div><div class="store-preview-connect"><strong>Подключить сервер</strong><small>Установите Worker и начните зарабатывать</small><span>Подключить</span></div><div class="store-preview-row">${icon('briefcase')}Кошелёк ${icon('check')}</div></div><div class="market-screen-shot co-shot"><div class="store-preview-top"><strong>Мои узлы</strong>${icon('plus')}</div><h3>Всё под контролем</h3><p>Состояние серверов<br>и результаты работы</p>${[i18nText('GPU-сервер 1'),i18nText('GPU-сервер 2')].map(n=>i18nTemplate`<div class="store-node-preview">${icon('layers')}<span><b>${n}</b><small>● Работает · NVIDIA H100</small></span></div>`).join('')}<div class="store-preview-income"><small>Начислено за месяц</small><strong>38,70 TON</strong></div></div></section>`;
  const tasks=a.previewTasks||[a.tagline];
  return i18nTemplate`<section class="market-screen-gallery" aria-label="Скриншоты ${esc(a.name)}">${tasks.slice(0,2).map((task,i)=>`<div class="market-screen-shot" style="--market-tint:${esc(a.tint)}"><h3>${esc(task.title||task)}</h3><div class="store-chat-preview"><div class="store-preview-top">${mark(a)}<strong>${esc(a.name)}</strong></div><div class="store-chat-user">${esc(task.title||task)}</div><div class="store-chat-answer">${icon('check')}<span>${esc(a.features?.[i]||a.tagline)}</span></div><div class="store-chat-option">${esc(a.features?.[(i+1)%(a.features?.length||1)]||i18nText('Продолжить'))}</div></div></div>`).join('')}</section>`;
 }
 function detailView(){
  const a=find(ui.detailId,ui.detailType);
  if(!a)return i18nTemplate`<main class="page market-detail-page"><header class="appbar">${ibtn('back',i18nText('Назад'),'tools-back')}<span class="appbar-title">Расширение</span></header><div class="content market-empty"><h2>Расширение не найдено</h2>${btn(i18nText('В каталог'),'tools-back','','button-primary')}</div></main>`;
  return i18nTemplate`<main class="page market-detail-page"><header class="appbar market-detail-appbar">${ibtn('back',ui.detailOrigin==='assets'?i18nText('Назад на главную'):i18nText('Назад в расширения'),'tools-back')}<span class="appbar-title">${ui.detailOrigin==='assets'?i18nText('Возможности Telegram'):i18nText('Расширения')}</span>${ibtn('share',i18nText('Поделиться расширением'),'tool-share',dataFor(a))}</header><div class="content market-detail-content"><div class="market-store-identity">${mark(a,'market-icon-large')}<div class="grow"><h1>${esc(a.name)}</h1><p>${esc(a.tagline)}</p><small>${esc(a.developer)}</small></div>${installButton(a)}</div><div class="market-store-facts"><div><strong>${icon('star')}${rating(a)}</strong><small>${compact(a.ratingCount||1400)} оценок</small></div><div><strong>${icon('download')}${compact(a.downloads||98000)}</strong><small>установок</small></div><div><strong>${esc(KINDS[a.type].single)}</strong><small>${esc(a.developer)}</small></div></div>${preview(a)}<section class="market-detail-section market-description"><h2>Описание</h2><p class="market-body-copy">${esc(a.description||a.tagline)}</p><div class="market-capabilities">${(a.features||[]).map((text,i)=>`<div><span class="market-capability-icon">${icon(['sparkle','lock','layers','check'][i%4])}</span><span>${esc(text)}</span></div>`).join('')}</div></section>${a.legacy?detailsConnections(a):''}${reviews(a)}</div></main>`;
 }
 async function changePreferences(change){
  Object.assign(ui,change);
  if(ui.tag&&!tags().includes(ui.tag))ui.tag='';
  savePreferences();await h.persist();
  if(Object.hasOwn(change,'tab')||Object.hasOwn(change,'mine'))h.go('home',{homeTab:'tools',toolKind:ui.tab,toolsMine:ui.mine});else h.render();
 }
 function updateResults(){const target=document.getElementById('market-results');if(target)target.innerHTML=results();}
 async function persistAddition(a,remove=false){
  const key=installKey(a),before=[...(settings()[key]||[])];
  settings()[key]=remove?before.filter(id=>id!==a.id):[...new Set([...before,a.id])];
  try{await h.persist();h.closeSheet();h.render();h.toast(remove?i18nText('Расширение убрано из моих'):i18nText('Добавлено в мои расширения'));}catch(error){settings()[key]=before;throw error;}
 }
 const actions={
  'tool-kind':el=>changePreferences({tab:KINDS[el.dataset.type]?el.dataset.type:'miniapps',mine:false,tag:''}),
  'tool-mine':el=>changePreferences({mine:el.dataset.mine==='true',tag:''}),
  'tool-official':()=>changePreferences({official:!ui.official,tag:''}),
  'tool-tag':async el=>{ui.tag=ui.tag===el.dataset.tag?'':el.dataset.tag;savePreferences();for(const tag of document.querySelectorAll('[data-action="tool-tag"]'))tag.setAttribute('aria-pressed',String(tag.dataset.tag===ui.tag));updateResults();await h.persist();},
  'tool-sort-menu':()=>h.showSheet(i18nText('Сортировка'),`<div class="market-sort-options">${Object.entries(SORTS).map(([id,label])=>`<button type="button" data-action="tool-sort" data-sort="${id}"><span>${label}</span>${ui.sort===id?icon('check'):''}</button>`).join('')}</div>`),
  'tool-sort':async el=>{h.closeSheet();await changePreferences({sort:SORTS[el.dataset.sort]?el.dataset.sort:'downloads'});},
  'tool-clear-search':async()=>{ui.query='';savePreferences();h.render();await h.persist();},
  'tool-reset':()=>changePreferences({mine:false,tag:'',official:false,query:''}),
  'tool-detail':el=>{const a=find(el.dataset.id,el.dataset.type);if(!a)return;ui.detailId=a.id;ui.detailType=a.type;ui.detailOrigin=el.dataset.origin==='assets'?'assets':'';h.go('tool',{toolId:a.id,toolKind:a.type,toolOrigin:ui.detailOrigin});},
  'tools-back':()=>h.go('home',ui.detailOrigin==='assets'?{homeTab:'overview'}:{homeTab:'tools',toolKind:ui.tab,toolsMine:ui.mine}),
  'tool-open-cocoon':async()=>{if(!settings().installedApps.includes('cocoon')){settings().installedApps.push('cocoon');await h.persist();}h.go('cocoon');},
  'tool-install':async el=>{const a=find(el.dataset.id,el.dataset.type);if(!a||isMine(a))return;if(a.type==='assistants'){await h.assistantAction('assistant-install',{id:a.id});return;}await persistAddition(a);},
  'tool-installed-menu':el=>{const a=find(el.dataset.id,el.dataset.type);if(!a)return;h.showSheet(a.name,`<div class="stack">${btn(i18nText('Убрать из моих'),'tool-remove','trash','button-block',dataFor(a))}</div>`);},
  'tool-remove':async el=>{const a=find(el.dataset.id,el.dataset.type);if(!a||a.type==='assistants'&&a.legacy)return;await persistAddition(a,true);},
  'tool-assistant-setup':el=>h.assistantAction('assistant-setup',{id:el.dataset.id,context:'profile',target:state().profile.id}),
  'tool-favorite':async el=>{const a=find(el.dataset.id,el.dataset.type);if(!a)return;const before=[...(settings().extensionFavorites||[])],key=keyFor(a);settings().extensionFavorites=isFavorite(a)?before.filter(item=>item!==key):[...before,key];try{await h.persist();h.render();h.toast(isFavorite(a)?i18nText('Сохранено в избранное'):i18nText('Убрано из избранного'));}catch(error){settings().extensionFavorites=before;throw error;}},
  'tool-share':async el=>{const a=find(el.dataset.id,el.dataset.type);if(!a)return;const url=new URL(location.href);url.search='?view=tool&id='+encodeURIComponent(a.id)+'&kind='+a.type;try{await navigator.clipboard.writeText(url.href);h.toast(i18nText('Ссылка скопирована'));}catch{h.toast(i18nText('Ссылка на расширение: ')+url.href);}},
  'tool-review':el=>{const a=find(el.dataset.id,el.dataset.type);if(!a)return;h.showSheet(i18nTemplate`Отзыв о ${a.name}`,i18nTemplate`<div class="stack market-review-form"><fieldset><legend>Ваша оценка</legend><div class="market-review-rating">${[1,2,3,4,5].map(n=>`<label><input type="radio" name="extension-rating" value="${n}" ${n===5?'checked':''}><span>${n}${icon('star')}</span></label>`).join('')}</div></fieldset><label class="field">Заголовок<input class="input" id="extension-review-title" maxlength="80" placeholder="Самое главное"></label><label class="field">Отзыв<textarea class="input" id="extension-review-text" rows="4" maxlength="1500" placeholder="Что понравилось и что можно улучшить?"></textarea></label>${btn(i18nText('Сохранить отзыв'),'tool-review-save','check','button-primary button-block',dataFor(a))}</div>`);},
  'tool-review-save':async el=>{const a=find(el.dataset.id,el.dataset.type);if(!a)return;const text=document.getElementById('extension-review-text')?.value.trim(),title=document.getElementById('extension-review-title')?.value.trim(),rating=Number(document.querySelector('input[name="extension-rating"]:checked')?.value||5);if(!text){h.toast(i18nText('Напишите несколько слов об расширении'));document.getElementById('extension-review-text')?.focus();return;}if(!Number.isInteger(rating)||rating<1||rating>5)return;const key=keyFor(a),before=settings().extensionReviews?.[key];settings().extensionReviews||={};settings().extensionReviews[key]=[{title:(title||i18nText('Ваш отзыв')).slice(0,80),text:text.slice(0,1500),rating,createdAt:new Date().toISOString()},...(Array.isArray(before)?before:[])].slice(0,20);try{await h.persist();h.closeSheet();h.render();h.toast(i18nText('Отзыв сохранён'));}catch(error){if(before===undefined)delete settings().extensionReviews[key];else settings().extensionReviews[key]=before;throw error;}}
 };
 function onInput(event){if(event.target.id!=='market-search')return false;ui.query=event.target.value;document.querySelector('.market-clear-search')?.toggleAttribute('hidden',!ui.query);savePreferences();updateResults();clearTimeout(inputTimer);inputTimer=setTimeout(()=>h.persist().catch(error=>h.toast(error.message||i18nText('Не удалось сохранить поиск'))),450);return true;}
 function onChange(){return false;}
 function open({kind,mine,query,tag,official}={}){if(KINDS[kind]){if(ui.tab!==kind)ui.tag='';ui.tab=kind;}if(mine!==undefined)ui.mine=!!mine;if(query!==undefined)ui.query=String(query);if(tag!==undefined)ui.tag=String(tag);if(official!==undefined)ui.official=!!official;if(ui.tag&&!tags().includes(ui.tag))ui.tag='';savePreferences();}
 function getRoute(){return {toolId:ui.detailId,toolKind:ui.detailType,toolsKind:ui.tab,toolsMine:ui.mine,toolOrigin:ui.detailOrigin};}
 function restoreRoute(route){if(route.section==='home'&&route.homeTab==='tools'){open({kind:route.toolKind||route.toolsKind,mine:route.toolsMine});return;}ui.detailOrigin=route.toolOrigin==='assets'?'assets':'';if(route.toolId!==undefined)ui.detailId=String(route.toolId||'');if(KINDS[route.toolKind])ui.detailType=route.toolKind;}
 return {initialize,view,detailView,actions,onInput,onChange,catalog,getRoute,restoreRoute,open,mark,isInstalled:(id,type='miniapps')=>{const a=find(id,type);return !!a&&isMine(a);}};
}
