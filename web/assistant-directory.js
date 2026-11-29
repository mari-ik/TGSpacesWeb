import {i18nLocale,i18nText,i18nTemplate} from './i18n.js?v=233';
import {ASSISTANT_MODEL_PLAN,currentAssistantModel,connectTelegramModel,connectOwnModel,disconnectAssistantModel,useAssistantModel} from './assistant-model-connection.js?v=233';

const DEMO_SPACES={personal:['Lina Studio',i18nText('На миллион')],'astra-team':['Astra',i18nText('Сбер'),i18nText('Кольца власти'),i18nText('Кольца власти · рабочий чат')],'north-team':['North Studio'],travel:[i18nText('Горизонт')],design:['Telegram'],'creator-blog':[i18nText('Кадр')],'creator-studio':[i18nText('После работы'),i18nText('Ещё главу')]};
export function createAssistantDirectory(h) {
 const {esc,icon,btn,ibtn}=h,history=new Map();
 let modelMode='';
 const state=()=>h.getState(),store=()=>state().settings.assistants;
 const space=id=>state().spaces.find(s=>s.id===id);
 const catalog=()=>h.getCatalog().filter(a=>a.type==='assistants');
 const assistant=id=>catalog().find(a=>a.id===id);
 const key=s=>s.type+':'+s.id,attrs=s=>({context:s.type,target:s.id});
 const valid=s=>s?.type==='space'?!!space(s.id)&&['owner','admin','member'].includes(space(s.id).membership):s?.type==='profile'&&s.id===state().profile.id&&!s.readOnly;
 const manages=s=>valid(s)&&(s.type==='profile'||['owner','admin'].includes(space(s.id).membership));
 const routeScope=()=>({type:h.getRoute().assistantContext||'profile',id:h.getRoute().assistantTarget||state().profile.id});
 const from=el=>({type:el.dataset.context||'profile',id:el.dataset.target||state().profile.id});
 const scopeName=s=>s.type==='space'?space(s.id)?.name||i18nText('Пространство'):i18nText('Личный помощник');
 const connections=s=>store().connections.filter(c=>c.contextType==='space'&&c.contextId===s.id&&assistant(c.assistantId));
 const installed=a=>!!a&&(a.legacy?store().installed:state().settings.installedExternalAssistants||[]).includes(a.id);
 const available=s=>s.type==='space'?connections(s).map(c=>assistant(c.assistantId)):catalog().filter(a=>!a.catalogHidden&&installed(a));
 function selected(s,id='') {
  if(!valid(s))return null;
  if(s.type==='space'&&Object.hasOwn(store().helpDefaults||{},s.id)&&store().helpDefaults[s.id]===null)return null;
  const items=available(s);
  if(id&&!items.some(a=>a.id===id))return null;
  const preferred=id||store().preferred?.[key(s)];
  const c=s.type==='space'?connections(s).find(c=>c.assistantId===preferred)||connections(s).find(c=>c.id===store().helpDefaults?.[s.id])||connections(s)[0]:null;
  const a=s.type==='space'?assistant(c?.assistantId):items.find(a=>a.id===preferred)||items.find(a=>a.id==='mira')||items[0];
  return a?{...a,connection:c,enabled:c?c.enabled!==false:true}:null;
 }
 function initialize() {
  const v=store();v.preferred||={};v.helpDefaults||={};if(v.experienceRevision===2)return;
  for(const [id,label]of Object.entries(DEMO_SPACES)) {
   const s=space(id);if(!label.includes(s?.name)||s.demoHidden||s.headerActions?.assistant===false||s.hub?.demoScenarioRevision!==2)continue;
   let c=v.connections.find(c=>c.contextType==='space'&&c.contextId===id&&c.directory);
   if(!c&&(v.directoryExamples?.includes(id)||v.connections.some(c=>c.contextId===id)))continue;
   if(!c){c={id:'directory-'+id+'-orbit',assistantId:'orbit',contextType:'space',contextId:id,spaceId:id,mode:'manual',enabled:true,permissions:{readMessages:false,readMaterials:true,publishReplies:false},directory:{name:i18nText('Помощник пространства')}};v.connections.push(c);}
   c.materialIds=(s.hub.materials||[]).filter(m=>m.pinned&&!m.private&&m.visibility!=='private').map(m=>m.id);v.helpDefaults[id]=c.id;
  }
  const legacy=v.connections.filter(c=>c.mode==='automatic'&&(c.contextType==='profile'||c.contextType==='contact'||c.contextType==='chat'&&h.getChats().some(chat=>chat.id===c.contextId&&chat.kind==='direct')));
  const old=legacy.find(c=>c.enabled!==false)||legacy[0];if(old)v.accountConnectionId=old.id;
  for(const c of legacy)if(c!==old){c.enabled=false;c.mode='manual';}
  v.experienceRevision=2;
 }
 function materials(a,s) {
  const c=a?.connection;if(!valid(s)||s.type!=='space'||!a?.enabled||!c?.permissions?.readMaterials)return [];
  return (space(s.id).hub?.materials||[]).filter(m=>!m.demoHidden&&c.materialIds?.includes(m.id)&&!m.private&&m.visibility!=='private'&&m.audience!=='private');
 }
 function open(s,page='chat',id='') {
  if(!valid(s))return;
  const a=selected(s,id),needsModel=s.type==='profile'&&a?.legacy&&!currentAssistantModel(store());
  h.closeSheet?.();h.go('assistant',{assistantContext:s.type,assistantTarget:s.id,assistantPage:page==='chat'&&needsModel?'model':page,assistantId:id||a?.id||''});
 }
 const mark=(a,large=false)=>`<span class="asst-mark helper-avatar ${large?'helper-avatar-large':''}" aria-hidden="true" style="--asst-tint:${esc(a.tint||'#a9bed7')}">${a.logo?`<img src="${esc(a.logo)}" alt="">`:icon(a.icon||'sparkle')}</span>`;
 const modelCaption=()=>{const c=currentAssistantModel(store());return !c?i18nText('Модель не подключена'):c.mode==='telegram'?i18nText('Через Telegram · Автовыбор'):i18nText('Своя модель · Моё подключение');};
 const profileControls=(s,a)=>a?.legacy?`<div class="helper-profile-controls">${btn(i18nText('Модель и оплата'),'helper-model','sliders','button-soft',{...attrs(s),id:a.id})}${btn(i18nText('Другой ассистент'),'helper-choose','sparkle','button-soft',attrs(s))}</div>`:'';
 const header=(title,extra='',a=null,subtitle=i18nText('Ассистент'))=>a?`<header class="conversation-header">${ibtn('back',i18nText('Назад'),'assistant-person-back',{},'glass')}<div class="conversation-person glass">${mark(a)}<span class="grow"><strong>${esc(title)}</strong><small>${esc(subtitle)}</small></span></div>${extra?`<div class="conversation-actions glass">${extra}</div>`:''}</header>`:`<header class="helper-page-header">${ibtn('back',i18nText('Назад'),'assistant-person-back',{},'glass')}<strong>${esc(title)}</strong>${extra}</header>`;
 function entry(s) {
  if(!valid(s))return '';const a=selected(s);if(!a&&!manages(s))return '';
  const personal=s.type==='profile',action=personal&&!a?'helper-market':'helper-open',label=personal?a?.name||i18nText('Добавить ассистента'):i18nText('Задать вопрос');
  const caption=a?a.enabled?(personal?a.legacy?modelCaption():a.tagline||i18nText('Личный ассистент'):i18nText('Помощь по пространству · ответ только вам')):i18nText('Помощник на паузе'):personal?i18nText('Выберите в маркете'):i18nText('Выберите помощника для пространства');
  return `<button type="button" class="helper-entry card-link" data-action="${action}" data-context="${esc(s.type)}" data-target="${esc(s.id)}">${a?mark(a):icon('sparkle')}<span class="grow"><strong>${esc(label)}</strong><small>${esc(caption)}</small></span>${icon('arrow','chevron')}</button>`;
 }

 function modelPage(s) {
  const a=selected(s,h.getRoute().assistantId);if(s.type!=='profile'||!valid(s)||!a?.legacy)return unavailable(s);
  const current=currentAssistantModel(store()),mode=modelMode||current?.mode||'telegram',active=current?.mode===mode,plan=ASSISTANT_MODEL_PLAN,ready=active&&(mode!=='telegram'||current.remaining>0);
  const options=[['telegram',i18nText('Через Telegram'),i18nText('Без API-ключа'),'send'],['own',i18nText('Своё подключение'),i18nText('Ваш сервис и модель'),'sliders']];
  const action=btn(ready?i18nText('Открыть диалог'):mode==='telegram'?i18nTemplate`Подключить за ${plan.priceStars} Stars`:i18nText('Использовать своё подключение'),'helper-model-connect',ready?'chat':'','button-primary button-block',{mode});
  const telegram=i18nTemplate`<div class="helper-model-plan-heading"><span><strong>Личный</strong><small>Доступ через Telegram</small></span><span class="helper-model-price">${plan.priceStars} ${icon('star')}<small>за ${plan.periodDays} дней</small></span></div><div class="helper-model-features"><p>${icon('chat')}<span>${plan.requests} запросов на ${plan.periodDays} дней</span></p><p>${icon('sparkle')}<span>Модель подбирается под задачу</span></p><p>${icon('lock')}<span>Без кабинета и ключа поставщика</span></p></div>${active?i18nTemplate`<div class="helper-model-active">${icon('check')}Подключено · Осталось ${current.remaining} из ${plan.requests} запросов</div>`:i18nText('<p class="helper-model-terms">Оплата в Stars. Без автопродления и дополнительных списаний после исчерпания лимита.</p>')}${action}`;
  const own=i18nTemplate`<h2>Ваш сервис и модель</h2><p class="helper-model-description">Используйте своё подключение. Условия и оплату вы выбираете у поставщика.</p><dl class="helper-model-own-fields"><div><dt>Подключение</dt><dd>Моё подключение</dd></div><div><dt>Модель</dt><dd>Своя модель</dd></div><div><dt>API-ключ</dt><dd aria-label="Ключ скрыт">•••• •••• •••• ${icon('lock')}</dd></div></dl>${active?i18nTemplate`<div class="helper-model-active">${icon('check')}Используется своё подключение</div>`:''}${action}`;
  return i18nTemplate`<main class="page helper-model-page">${header(a.name,'',a,i18nText('Модель и оплата'))}<section class="content helper-model-content"><div class="helper-model-intro"><h1>${current?i18nText('Настройки модели'):i18nText('Подключить модель')}</h1><p>Выберите, как будет работать ${esc(a.name)}: через Telegram или с вашим подключением.</p></div><div class="helper-model-options" role="tablist" aria-label="Способ подключения">${options.map(([id,title,subtitle,image])=>`<button type="button" role="tab" data-action="helper-model-mode" data-mode="${id}" aria-selected="${mode===id}"><span class="helper-model-option-icon">${icon(image)}</span><strong>${title}</strong><small>${subtitle}</small></button>`).join('')}</div><section class="helper-model-plan glass-panel" role="tabpanel" aria-label="${mode==='telegram'?i18nText('Через Telegram'):i18nText('Своё подключение')}">${mode==='telegram'?telegram:own}</section>${current?btn(i18nText('Отключить модель'),'helper-model-disconnect','','button-ghost button-block'):''}</section></main>`;
 }
 const prompts=(s,a)=>s.type==='space'?[i18nText('Как здесь всё устроено?'),i18nText('Где найти материалы?'),i18nText('К кому обратиться?')]:a.id==='writer'?[i18nText('Сократи сообщение'),i18nText('Помоги с публикацией'),i18nText('Убери канцелярит')]:[i18nText('Собери решения встречи'),i18nText('Напомни о встрече'),i18nText('Составь план дня')];
 function conversation(a,s) {
  const messages=history.get(key(s)+':'+a.id)||[],permitted=materials(a,s),native=s.type==='profile'&&a.legacy;
  return i18nTemplate`<main class="chat-screen helper-conversation">${header(a.name,s.type==='profile'||manages(s)||available(s).length>1?ibtn('more',i18nText('Меню помощника'),'helper-menu',attrs(s)):'',a,native?modelCaption():i18nText('Ассистент'))}${native?`<div class="helper-conversation-controls">${profileControls(s,a)}</div>`:''}<div class="chat-messages helper-messages" id="helper-messages"><span class="helper-dialog-note">${native||s.type==='space'?esc(scopeName(s))+i18nText(' · Ответ виден только вам'):esc(a.name)+i18nText(' · Подключение и оплата у сервиса')}</span><div class="helper-welcome">${mark(a,true)}<h1>${s.type==='space'?i18nText('Чем помочь?'):i18nText('Что хотите сделать?')}</h1><p>${a.enabled?(s.type==='space'?i18nText('Помогу найти нужное в пространстве. Выберите вопрос.'):esc(a.tagline||a.summary||a.name)):i18nText('Работа помощника приостановлена администратором.')}</p>${a.enabled?`<div class="helper-questions helper-starters">${prompts(s,a).map((q,i)=>btn(q,'helper-example','chat','helper-question',{...attrs(s),id:a.id,index:i})).join('')}</div>`:''}${a.enabled&&s.type==='space'?i18nText('<small>Использует выбранные материалы. Переписку автоматически не читает.</small>'):''}</div>${messages.map(m=>`<div class="bubble ${m.own?'own':''}"><p>${esc(m.text)}</p>${!m.own&&m.materialIds?`<div class="helper-answer-links">${m.materialIds.map(id=>permitted.find(x=>x.id===id)).filter(Boolean).map(m=>btn(m.title,'assistant-person-material','note','',{...attrs(s),id:a.id,material:m.id})).join('')}</div>`:''}${m.destination?btn(m.destination==='members'?i18nText('Участники'):i18nText('Чаты пространства'),'helper-destination','arrow','button-ghost',{...attrs(s),destination:m.destination}):''}<small>${esc(m.time)}</small></div>`).join('')}</div><div class="message-input glass helper-composer"><input aria-label="Сообщение ассистенту" placeholder="${a.enabled?i18nText('Сообщение…'):i18nText('Помощник на паузе')}" readonly aria-readonly="true">${ibtn('send',i18nText('Отправить сообщение'),'helper-inactive',{},'message-send')}</div></main>`;
 }
 function chooser(s) {
  const current=selected(s),items=available(s);
  const choices=list=>`<div class="helper-choice-list">${list.map(a=>`<button type="button" class="list-row" data-action="helper-select" data-id="${esc(a.id)}" data-context="${esc(s.type)}" data-target="${esc(s.id)}">${mark(a)}<span class="grow"><h3>${esc(a.name)}</h3><small>${esc(a.tagline||a.summary||a.category||i18nText('Помощник'))}</small></span>${current?.id===a.id?icon('check','accent'):icon('arrow','chevron')}</button>`).join('')}</div>`;
  const groups=choices(items);
  return `<main class="page">${header(i18nText('Выбрать помощника'))}<section class="content stack-lg"><p class="muted">${s.type==='space'?i18nText('Ваш выбор для личного обращения. Помощника всего пространства назначает администратор.'):i18nText('Личный разговор не даёт помощнику доступ к другим чатам и не включает автоответы.')}</p>${groups}${s.type==='profile'?btn(i18nText('Добавить ассистента'),'helper-market','plus','button-block'):''}</section></main>`;
 }
 const permitted=m=>!m.private&&m.visibility!=='private'&&m.audience!=='private';
 function setup(s) {
  if(!manages(s)||s.type!=='space')return unavailable(s);
  const a=selected(s),c=a?.connection,items=(space(s.id).hub?.materials||[]).filter(permitted);
  return i18nTemplate`<main class="page">${header(i18nText('Помощь в пространстве'))}<section class="content stack-lg"><p class="muted">Выберите помощника для входа «Задать вопрос» и материалы, по которым он сможет отвечать.</p><form id="assistant-help-setup" class="stack" data-context="space" data-target="${esc(s.id)}"><label class="field">Помощник<select class="input" name="assistantId">${catalog().filter(a=>a.legacy).map(item=>`<option value="${esc(item.id)}" ${a?.id===item.id?'selected':''}>${esc(item.name)}</option>`).join('')}</select></label><fieldset class="helper-material-options"><legend>Разрешённые материалы</legend>${items.map(m=>`<label class="helper-check-row"><input type="checkbox" name="materialId" value="${esc(m.id)}" ${c?.materialIds?.includes(m.id)?'checked':''}><span>${esc(m.title)}</span></label>`).join('')||i18nText('<p class="muted">В пространстве пока нет материалов.</p>')}</fieldset><p class="caption muted">Помощник не получает историю всех чатов пространства. Ответы по этим материалам видит только обратившийся участник.</p><p class="form-error" role="alert"></p><button type="submit" class="button button-primary button-block">Сохранить</button></form>${c?`<div class="helper-settings-actions">${btn(a.enabled?i18nText('Приостановить помощь'):i18nText('Возобновить помощь'),'helper-pause',a.enabled?'clock':'check','button-block',attrs(s))}${btn(i18nText('Отключить помощника'),'helper-disconnect','close','button-ghost button-block',attrs(s))}</div>`:''}</section></main>`;
 }
 const account=()=>store().connections.find(c=>c.id===store().accountConnectionId);
 function accountPage(s) {
  if(!manages(s)||s.type!=='profile')return unavailable(s);
  const c=account(),bot=assistant(c?.assistantId),chats=h.getChats().filter(c=>!c.demoHidden&&c.kind==='direct');
  return i18nTemplate`<main class="page">${header(i18nText('Автоответы'))}<section class="content stack-lg"><div><h1>Когда вы заняты</h1><p class="muted">Один подключённый бот сможет отвечать от вашего имени в выбранных личных чатах. ${c?i18nText('Сейчас: ')+esc(bot?.name||i18nText('Подключённый бот'))+(c.enabled===false?i18nText(' · на паузе.'):'.'):''}</p></div><form id="assistant-account-setup" class="stack"><label class="field">Бот для автоответов<select class="input" name="assistantId"><option value="reply">Ответчик</option></select></label><fieldset class="helper-material-options"><legend>Разрешённые чаты</legend>${chats.map(chat=>`<label class="helper-check-row"><input type="checkbox" name="chatId" value="${esc(chat.id)}" ${c?.privateChatIds?.includes(chat.id)?'checked':''}><span>${esc(chat.name)}</span></label>`).join('')}</fieldset>${c&&c.assistantId!=='reply'?i18nText('<label class="helper-check-row"><input type="checkbox" name="replace"><span>Заменить текущего бота. Его автоответы будут отключены.</span></label>'):''}<p class="caption muted">Личный разговор с ИИ не включает автоответы. Выбор субпрофиля не создаёт дополнительного подключения.</p><p class="form-error" role="alert"></p><button type="submit" class="button button-primary button-block">${c?i18nText('Сохранить подключение'):i18nText('Подключить автоответы')}</button></form>${c?`${btn(c.enabled===false?i18nText('Возобновить'):i18nText('Поставить на паузу'),'helper-account-pause','clock','button-block',attrs(s))}${btn(i18nText('Отключить автоответы'),'helper-account-disconnect','close','button-ghost button-block',attrs(s))}`:''}</section></main>`;
 }
 function unavailable(s) {
  return i18nTemplate`<main class="page">${header(i18nText('Помощник'))}<section class="content"><h1>Помощник недоступен</h1><p class="muted">${valid(s)?i18nText('Подключение больше не действует.'):i18nText('Этот раздел доступен участникам пространства или владельцу профиля.')}</p>${manages(s)&&s.type==='space'?btn(i18nText('Настроить помощь'),'helper-settings','sliders','button-primary',attrs(s)):''}</section></main>`;
 }
 function page() {
  const s=routeScope(),r=h.getRoute();if(!valid(s))return unavailable(s);
  if(r.assistantPage==='model')return modelPage(s);
  if(r.assistantPage==='choose')return chooser(s);if(r.assistantPage==='setup')return setup(s);if(r.assistantPage==='account')return accountPage(s);
  const a=selected(s,r.assistantId);if(a?.legacy&&s.type==='profile'&&!currentAssistantModel(store())){r.assistantPage='model';return modelPage(s);}return a?conversation(a,s):s.type==='profile'?chooser(s):unavailable(s);
 }
 async function change(mutator,after) {
  const backup=structuredClone(store()),external=structuredClone(state().settings.installedExternalAssistants);
  try{mutator();await h.persist();h.closeSheet?.();after?.();h.render();return true;}
  catch(error){state().settings.assistants=backup;if(external===undefined)delete state().settings.installedExternalAssistants;else state().settings.installedExternalAssistants=external;h.toast(error.message||i18nText('Не удалось сохранить настройки'));return false;}
 }
 function start(s,id,page='chat') {
  if(!id)return;const a=selected(s,id);if(!a)return;
  if(s.type!=='profile')return open(s,'chat',id);
  return change(()=>{store().preferred[key(s)]=id;},()=>open(s,page,id));
 }
 function menu(s) {
  if(!valid(s))return;const items=[];if(s.type==='profile'||available(s).length>1)items.push(btn(i18nText('Выбрать помощника'),'helper-choose','sparkle','list-row',attrs(s)));
  if(s.type==='profile'&&selected(s,h.getRoute().assistantId)?.legacy)items.push(btn(i18nText('Модель и оплата'),'helper-model','sparkle','list-row',attrs(s)));
  if(s.type==='profile')items.push(btn(i18nText('Автоответы от моего имени'),'helper-account','sliders','list-row',attrs(s)));
  else if(manages(s))items.push(btn(i18nText('Настроить помощь'),'helper-settings','sliders','list-row',attrs(s)));
  if(items.length)h.showPopover(i18nText('Помощник'),items.join(''));
 }
 function example(el) {
  const s=from(el),a=selected(s,el.dataset.id),index=Number(el.dataset.index);if(!a?.enabled||!Number.isInteger(index)||!prompts(s,a)[index])return;
  if(s.type==='profile'&&a.legacy&&!useAssistantModel(store())){modelMode='telegram';open(s,'model',a.id);h.toast(i18nText('Подключите модель или выберите своё подключение'));return;}
  let answer,extra={};
  if(s.type==='space') {
   if(index===0){answer=space(s.id).hub.about||space(s.id).description;extra.destination='chats';}
   if(index===1){const items=materials(a,s);answer=items.length?i18nText('Вот материалы, с которых удобно начать. Откройте нужный документ.'):i18nText('Материалы пока не подключены к помощнику. Их можно посмотреть в разделе «Материалы» пространства.');extra.materialIds=items.map(m=>m.id);}
   if(index===2){answer=i18nText('В разделе участников можно найти людей команды и их роли. По организационным вопросам обращайтесь к администратору.');extra.destination='members';}
  }else answer=(a.id==='writer'?[i18nText('Пришлите сообщение и укажите, для кого оно. Сокращу, сохранив смысл и ваш тон.'),i18nText('Пришлите черновик или основную мысль. Подготовлю текст публикации, а спорные формулировки отмечу отдельно.'),i18nText('Например, вместо «В связи с возникшими обстоятельствами предлагаю перенести нашу встречу» можно написать: «Давайте перенесём встречу. Когда вам удобно?»')]:[i18nText('Передайте сообщения со встречи. Выделю решения, сроки и вопросы, которые остались открытыми.'),i18nText('О какой встрече напомнить и за сколько времени?'),i18nText('Напишите задачи и встречи на сегодня. Помогу распределить время и оставить место для важных дел.')])[index];
  const k=key(s)+':'+a.id,time=new Date().toLocaleTimeString(i18nLocale,{hour:'2-digit',minute:'2-digit'});
  history.set(k,[...(history.get(k)||[]),{own:true,text:prompts(s,a)[index],time},{own:false,text:answer,time,...extra}].slice(-12));
  if(h.getRoute().section==='assistant'&&h.getRoute().assistantId===a.id)h.render();else open(s,'chat',a.id);
 }
 async function onSubmit(event) {
  const form=event.target;if(!['assistant-help-setup','assistant-account-setup'].includes(form.id))return false;
  event.preventDefault();const s=routeScope(),data=new FormData(form),submit=form.querySelector('[type="submit"]'),error=form.querySelector('.form-error');if(!manages(s))return true;
  submit.disabled=true;
  try {
   if(form.id==='assistant-help-setup') {
    if(s.type!=='space')return true;const id=data.get('assistantId'),a=assistant(id);if(!a?.legacy)throw Error(i18nText('Выберите помощника'));
    const ids=data.getAll('materialId').filter(id=>(space(s.id).hub.materials||[]).some(m=>m.id===id&&permitted(m)));
    await change(()=>{let c=connections(s).find(c=>c.assistantId===id);if(!c){c={id:crypto.randomUUID(),assistantId:id,contextType:'space',contextId:s.id,spaceId:s.id};store().connections.push(c);}Object.assign(c,{mode:'manual',enabled:c.enabled!==false,materialIds:ids,permissions:{readMessages:false,readMaterials:ids.length>0,publishReplies:false}});store().helpDefaults[s.id]=c.id;delete store().preferred[key(s)];},()=>open(s,'chat',id));
   }else {
    if(s.type!=='profile')return true;const id=data.get('assistantId');if(id!=='reply')throw Error(i18nText('Этот бот не поддерживает автоответы'));
    const ids=data.getAll('chatId').filter(id=>h.getChats().some(c=>c.id===id&&c.kind==='direct'&&!c.demoHidden));if(!ids.length)throw Error(i18nText('Выберите хотя бы один личный чат'));
    const existing=account();if(existing&&existing.assistantId!==id&&!data.has('replace'))throw Error(i18nText('Подтвердите замену подключённого бота'));
    await change(()=>{let c=account();if(c&&c.assistantId!==id){store().connections=store().connections.filter(x=>x.id!==c.id);c=null;}if(!c){c={id:crypto.randomUUID(),contextType:'profile',contextId:state().profile.id};store().connections.push(c);}Object.assign(c,{assistantId:id,mode:'automatic',enabled:c.enabled!==false,privateChatIds:ids,permissions:{readMessages:true,readMaterials:false,publishReplies:true}});store().accountConnectionId=c.id;});
   }
  }catch(e){if(error)error.textContent=e.message;}finally{if(form.isConnected)submit.disabled=false;}return true;
 }
 const actions={
  'helper-model':el=>{const s=from(el),a=selected(s,el.dataset.id||h.getRoute().assistantId);if(s.type!=='profile'||!valid(s)||!a?.legacy)return;modelMode='';open(s,'model',a.id);},
  'helper-model-mode':el=>{const s=routeScope();if(s.type==='profile'&&valid(s)&&['telegram','own'].includes(el.dataset.mode)){modelMode=el.dataset.mode;h.render();}},
  'helper-model-connect':async el=>{const s=routeScope(),a=selected(s,h.getRoute().assistantId),mode=el.dataset.mode;if(s.type!=='profile'||!valid(s)||!a?.legacy||!['telegram','own'].includes(mode))return;await change(()=>{store().preferred[key(s)]=a.id;store().installed=[...new Set([...store().installed,a.id])];const current=currentAssistantModel(store());if(current?.mode!==mode||mode==='telegram'&&current.remaining===0){if(mode==='telegram')connectTelegramModel(store());else connectOwnModel(store());}},()=>open(s,'chat',a.id));},
  'helper-model-disconnect':async()=>{const s=routeScope();if(s.type==='profile'&&valid(s)&&selected(s,h.getRoute().assistantId)?.legacy)await change(()=>{disconnectAssistantModel(store());});},
  'helper-open':el=>open(from(el),'chat',el.dataset.id||''),
  'helper-market':()=>h.openCatalog?h.openCatalog():h.go('home',{homeTab:'tools',toolKind:'assistants',toolsMine:false}),
  'helper-choose':el=>open(from(el),'choose'),
  'helper-settings':el=>{const s=from(el);if(manages(s))open(s,'setup');},
  'helper-account':()=>open({type:'profile',id:state().profile.id},'account'),
  'helper-menu':el=>menu(from(el)),
  'helper-select':async el=>{const s=from(el);if(!valid(s)||!available(s).some(a=>a.id===el.dataset.id))return;if(s.type==='profile')return start(s,el.dataset.id);await change(()=>{store().preferred[key(s)]=el.dataset.id;},()=>open(s,'chat',el.dataset.id));},
  'helper-example':example,'helper-inactive':()=>{},'assistant-person-back':()=>h.back(),
  'assistant-person-profile':el=>open(from(el),'chat',el.dataset.id),
  'assistant-person-write':el=>start(from(el),el.dataset.id),'assistant-person-example':example,
  'assistant-person-material':el=>{const s=from(el),a=selected(s,el.dataset.id);if(materials(a,s).some(m=>m.id===el.dataset.material))h.openMaterial(s.id,el.dataset.material);},
  'helper-destination':el=>{const s=from(el);if(valid(s)&&s.type==='space'&&['members','chats'].includes(el.dataset.destination))h.go('space',{space:s.id,spaceTab:el.dataset.destination});},
  'helper-pause':async el=>{const s=from(el),a=selected(s);if(manages(s)&&a?.connection)await change(()=>{a.connection.enabled=!a.enabled;});},
  'helper-disconnect':async el=>{const s=from(el),a=selected(s);if(manages(s)&&a?.connection)await change(()=>{store().connections=store().connections.filter(c=>c.id!==a.connection.id);store().helpDefaults[s.id]=null;delete store().preferred[key(s)];});},
  'helper-account-pause':async()=>{const c=account(),s=routeScope();if(c&&s.type==='profile'&&valid(s))await change(()=>{c.enabled=c.enabled===false;});},
  'helper-account-disconnect':async()=>{const c=account(),s=routeScope();if(c&&s.type==='profile'&&valid(s))await change(()=>{store().connections=store().connections.filter(x=>x.id!==c.id);delete store().accountConnectionId;});},
  'assistant-open-picker':el=>{const s=from(el);if(['chat','contact'].includes(s.type)){const c=h.getChats().find(c=>c.id===s.id);open(c?.spaceId&&c.kind!=='direct'?{type:'space',id:c.spaceId}:{type:'profile',id:state().profile.id});}else open(s);},
  'assistant-setup':el=>{const s={type:'profile',id:state().profile.id},a=selected(s,el.dataset.id);if(a)open(s,a.legacy?'model':'chat',a.id);},
  'assistant-install':async el=>{const a=assistant(el.dataset.id),s={type:'profile',id:state().profile.id};if(!a||a.catalogHidden)return;await change(()=>{if(a.legacy)store().installed=[...new Set([...store().installed,a.id])];else state().settings.installedExternalAssistants=[...new Set([...(state().settings.installedExternalAssistants||[]),a.id])];store().preferred[key(s)]=a.id;},()=>open(s,'chat',a.id));},
  'assistant-manage':el=>{const c=store().connections.find(c=>c.id===el.dataset.id);if(c?.contextType==='space'){const s={type:'space',id:c.contextId};if(manages(s))open(s,'setup');}else open({type:'profile',id:state().profile.id},'account');},
 };
 return {initialize,page,entry,view:s=>valid(s)?`<div class="stack-lg">${entry(s)}${s.type==='profile'&&selected(s)?btn(i18nText('Выбрать ассистента'),'helper-choose','sparkle','button-block',attrs(s)):''}${s.type==='profile'?btn(i18nText('Автоответы от моего имени'),'helper-account','sliders','button-block',attrs(s)):''}</div>`:'',actions,onSubmit,onInput:()=>false};
}
