import {i18nText} from './i18n.js?v=233';
export const TELEGRAM_UPDATES_CHAT = 'design-feedback';
export const TELEGRAM_UPDATES_TITLE = i18nText('Обновления Telegram');
const rooms = {
  personal: [['personal-notes',i18nText('Команда фотоателье'),'group'],['photo-delivery',i18nText('Готовые серии'),'channel']],
  'astra-team': [['astra-product',i18nText('Команда продукта'),'group'],['example-folder-astra-team-0-0',i18nText('Новости команды'),'channel']],
  'north-team': [['north-project',i18nText('Сайт · согласование'),'group']],
  travel: [['travel-planning',i18nText('Ближайшая поездка'),'group'],['travel-places',i18nText('Маршруты и выезды'),'channel']],
  design: [['design-general',i18nText('Обсуждение Telegram'),'group'],[TELEGRAM_UPDATES_CHAT,TELEGRAM_UPDATES_TITLE,'channel']],
  'creator-blog': [['creator-editorial',i18nText('Практика фотографии'),'group'],['creator-channel',i18nText('Объявления школы'),'channel']],
  'creator-studio': [['creator-sketches',i18nText('После работы'),'group']],
};
const topics = {
  'astra-product': [['general',i18nText('Общее')],['planning',i18nText('Задачи релиза')],['ideas',i18nText('Дизайн и обратная связь')]],
  'travel-planning': [['general',i18nText('Общее')],['planning',i18nText('Встреча и транспорт')],['ideas',i18nText('Маршрут')]],
  'design-general': [['general',i18nText('Общее')],['planning',i18nText('Вопросы по функциям')],['ideas',i18nText('Предложения')]],
};
const discussions = {
  'personal-notes': [['maria',i18nText('В субботу две портретные съёмки. Подготовила свет и фон.')],['anna',i18nText('Я встречу первую клиентку. Референсы уже в материалах?')],['self',i18nText('Да, добавила бриф и памятку по подготовке.')],['maria',i18nText('Спасибо! Для второй съёмки оставим мягкий свет у окна.')]],
  'astra-product': [['sofia',i18nText('Всем привет! Собрала вопросы к релизу в одну тему.')],['alisa',i18nText('После интервью осталось уточнить первый вход. Материалы приложила в пространстве.')],['self',i18nText('Посмотрела. Добавлю в макет пустое состояние и длинные названия.')],['pavel',i18nText('Я проверю на Android. Результаты оставлю в теме «Задачи релиза».')],['sofia',i18nText('Договорились. Финальное решение зафиксируем после проверки.')]],
  'astra-product:planning': [['pavel',i18nText('Сборка для проверки готова. Остались уведомления и переход по ссылке.')],['self',i18nText('Возьму переходы. По уведомлениям нужен ещё один пример.')],['sofia',i18nText('Добавила пример в бриф релиза. Проверяем до четверга.')],['alisa',i18nText('Я пройду сценарий нового участника и запишу замечания.')]],
  'astra-product:ideas': [['alisa',i18nText('В новом варианте важное действие заметнее. Но подпись на узком экране переносится.')],['self',i18nText('Поправлю отступы. Длинный текст оставим для проверки.')],['pavel',i18nText('На 320 px помогло бы сократить второстепенную подпись.')],['sofia',i18nText('Да, смысл важнее количества деталей. Сравним оба варианта.')]],
  'north-project': [['ivan',i18nText('Заказчик подтвердил структуру сайта. Остался блок с услугами.')],['daria',i18nText('Тексты готовы, добавила их в материалы проекта.')],['self',i18nText('Сегодня соберу мобильную версию и покажу вам.')],['roman',i18nText('Я проверю переходы и форму. Во сколько удобно посмотреть?')],['ivan',i18nText('После 16:00. Замечания соберём в одном обсуждении.')]],
  'travel-planning': [['anna',i18nText('Кто едет в ближайший выезд? Я с вами!')],['max',i18nText('Тоже еду. Могу взять термос и аптечку.')],['self',i18nText('Я присоединюсь. Памятку по вещам уже сохранила.')],['maria',i18nText('Встречу и транспорт обсуждаем в соседней теме, чтобы ничего не потерялось.')]],
  'travel-planning:planning': [['max',i18nText('Встречаемся у станции в 8:30. В машине ещё два места.')],['anna',i18nText('Займу одно. Успеем зайти за кофе?')],['self',i18nText('Давайте сразу у входа, кофе возьму с собой.')],['maria',i18nText('Хорошо. Точку встречи добавила в памятку поездки.')]],
  'travel-planning:ideas': [['maria',i18nText('Есть короткая тропа у озера и длинный маршрут через лес.')],['anna',i18nText('Мне подойдёт короткий — хочется спокойно пофотографировать.')],['max',i18nText('Поддерживаю. До заката успеем вернуться.')],['self',i18nText('Тогда возьму камеру. Маршрут сохранила в список поездки.')]],
  'design-general': [['artem',i18nText('Привет! Здесь обсуждаем возможности Telegram и делимся находками.')],['anna',i18nText('Уже попробовала списки сохранённого. Наконец разложила ссылки по темам.')],['self',i18nText('А где посмотреть последние изменения?')],['artem',i18nText('В канале «Telegram · Обновления» в этом же пространстве.')],['max',i18nText('Вопросы по функциям вынесли в отдельную тему — так проще найти ответ.')]],
  'design-general:planning': [['anna',i18nText('Можно вызвать бота в группе, не добавляя его участником?')],['artem',i18nText('Да, если он поддерживает гостевой режим. Нужно упомянуть его в сообщении.')],['self',i18nText('То есть всю историю он при этом не получает?')],['artem',i18nText('Верно. Только контекст обращения. Подробности есть в обновлении про ИИ-ботов.')]],
  'design-general:ideas': [['max',i18nText('Хочется быстрее находить полезные мини-аппы. Сейчас часто узнаю о них случайно.')],['self',i18nText('Мне помог бы понятный каталог по задачам.')],['anna',i18nText('И свои избранные инструменты рядом, без повторного поиска.')],['artem',i18nText('Собрали предложения. Обсуждаем конкретные сценарии и примеры.')]],
  'creator-editorial': [['eva',i18nText('Принесла кадры с прогулки. Вечером свет оказался гораздо мягче.')],['polina',i18nText('Красиво! Ты снимала у окна или уже на улице?')],['eva',i18nText('На улице, за час до заката.')],['self',i18nText('Попробую на следующей съёмке. Добавила памятку по свету в материалы.')],['kirill',i18nText('В воскресенье можем сравнить серии на разборе.')]],
  'creator-sketches': [['polina',i18nText('В пятницу собираемся после работы? Можно на небольшую фотопрогулку.')],['eva',i18nText('Я за! Возьму камеру, давно хотела пройтись по набережной.')],['self',i18nText('Присоединюсь после семи.')],['kirill',i18nText('Тогда встречаемся у моста. Если дождь — зайдём в кофейню.')]],
};
const broadcasts = {
  'photo-delivery': [
    [i18nText('Осенние портреты готовы'),i18nText('Закончили отбор ноябрьских портретов. Клиентам отправлены личные ссылки на галереи. Спасибо за доверие и тёплые встречи.')],
    [i18nText('Как выбрать фотографии'),i18nText('Сначала отметьте кадры, на которых нравитесь себе. Затем посмотрите серию целиком: эмоции и движение важнее одинаковых поз. Памятка есть в материалах фотоателье.')],
    [i18nText('Сроки печати к праздникам'),i18nText('Заказы на фотокниги принимаем до конца месяца. В личном сообщении поможем с форматом и количеством разворотов.')],
    [i18nText('Серия у окна'),i18nText('Передали новую серию с мягким дневным светом. Исходные пожелания и финальный отбор обсудили с клиенткой лично. Следующие свободные даты объявим здесь.')],
  ],
  'example-folder-astra-team-0-0': [
    [i18nText('Итоги исследования'),i18nText('В бриф добавили наблюдения из интервью с новыми пользователями. Команда продукта обсуждает решения в теме «Дизайн и обратная связь».')],
    [i18nText('Готовимся к демо'),i18nText('В четверг покажем обновлённый первый вход. Запись встречи и вопросы появятся в материалах команды.')],
    [i18nText('Договорённости после демо'),i18nText('Сохраняем короткое знакомство и отдельный шаг выбора уведомлений. Перед релизом проверяем длинные названия и пустые состояния.')],
    [i18nText('Проверка релиза'),i18nText('Новая сборка доступна команде. Замечания оставляем в теме «Задачи релиза», финальный список решений — в брифе.')],
  ],
  'travel-places': [
    [i18nText('Прогулка вдоль озера'),i18nText('Открыли запись на спокойный однодневный маршрут. Будут лесная тропа, остановка у воды и время для фотографий.')],
    [i18nText('Что взять с собой'),i18nText('Нужны удобная непромокаемая обувь, тёплый слой, вода и перекус. Полный список лежит в памятке поездки.')],
    [i18nText('Транспорт и встреча'),i18nText('Участники распределяют места в машинах в теме «Встреча и транспорт». Личные данные публиковать в общем канале не нужно.')],
    [i18nText('План ближайшего выезда'),i18nText('Из-за короткого светового дня выбрали маршрут у озера. В группе поездки можно задать вопрос организатору или найти попутчика.')],
  ],
  'creator-channel': [
    [i18nText('Практика естественного света'),i18nText('На этой неделе снимаем у окна без дополнительного оборудования. Задание: одна сцена, три положения относительно света.')],
    [i18nText('Разбор примера'),i18nText('Мягкий свет помогает сохранить объём лица. Попробуйте отвернуть человека от окна на небольшой угол и сравнить тени.')],
    [i18nText('Готовим серию к разбору'),i18nText('Выберите пять кадров, которые складываются в небольшую историю. В группе школы можно спросить мнение участников перед финальным отбором.')],
    [i18nText('Встреча в воскресенье'),i18nText('На разборе поговорим о свете и последовательности кадров. Информация о встрече и памятка по отбору находятся в материалах школы.')],
  ],
};
const directDialogs = {
 artem: [['self',i18nText('Посмотрела твои кадры из Карелии. Очень красиво ✨')],['artem',i18nText('Спасибо! Там невероятно спокойно. Думаю, тебе бы понравилось.')],['self',i18nText('Особенно понравилась серия у воды. Ты снимал утром?')],['artem',i18nText('Да, вышел к озеру до рассвета. Свет меняется буквально за несколько минут.')],['self',i18nText('Сохранила идею для следующей поездки. Потом спрошу про маршрут.')],['artem',i18nText('Конечно, пришлю точки и расскажу, куда лучше заехать.')]],
 anna: [['anna',i18nText('В субботу я смогу помочь в фотоателье. Во сколько приезжать?')],['self',i18nText('К десяти будет отлично. Сначала подготовим свет, потом встречаем клиентку.')],['anna',i18nText('Хорошо. Референсы посмотрю заранее, они в пространстве?')],['self',i18nText('Да, в материалах фотоателье. Там же есть короткий бриф.')],['anna',i18nText('Нашла, спасибо! Возьму ещё отражатель.')]],
 sofia: [['sofia',i18nText('Отправила два варианта первого экрана. Посмотришь сегодня?')],['self',i18nText('Да, вечером посмотрю. Какой вариант тебе самой кажется понятнее?')],['sofia',i18nText('Второй. В нём сразу видно главное действие. Но хочется проверить подпись.')],['self',i18nText('Согласна. Давай оставим второй и обсудим подпись в группе команды.')],['sofia',i18nText('Отлично. Добавлю оба варианта в материалы, чтобы было с чем сравнить.')]],
 ivan: [['ivan',i18nText('Заказчик подтвердил структуру сайта. Можем переходить к мобильной версии.')],['self',i18nText('Отлично. К вечеру подготовлю основные экраны.')],['ivan',i18nText('Нужны ещё тексты для блока услуг?')],['self',i18nText('Да, пришли, пожалуйста, финальные формулировки и контакты.')],['ivan',i18nText('Добавил в материалы North Studio. В группе проекта отмечу, что можно проверять.')]],
 max: [['max',i18nText('На выезд к озеру едешь? У меня в машине ещё два места.')],['self',i18nText('Да! Одно место можно за мной оставить?')],['max',i18nText('Конечно. Встречаемся у станции, точка есть в теме про транспорт.')],['self',i18nText('Нашла. Возьму термос с кофе и камеру.')],['max',i18nText('Тогда до встречи. Если прогноз изменится, напишем в группе поездки.')]],
 eva: [['eva',i18nText('Собрала пять кадров для воскресного разбора. Хочешь посмотреть?')],['self',i18nText('Да, присылай. Интересно, как сложилась серия.')],['eva',i18nText('Начала с общего плана, дальше детали и портрет. Не уверена только в последнем кадре.')],['self',i18nText('Попробуй закончить более спокойной фотографией. Тогда у истории будет пауза в конце.')],['eva',i18nText('Хорошая мысль, заменю. Финальный вариант выложу в группу школы.')]],
};
const officialUpdates = [
  {title:i18nText('ИИ-боты в любом чате'),text:i18nText('Ботов с гостевым режимом можно вызвать по @имени в личном или групповом чате. Они получают контекст обращения, а не всю историю переписки. Также появились новые возможности автоматизации и потоковые ответы.'),dateLabel:i18nText('7 мая 2026'),sourceUrl:'https://telegram.org/blog/ai-bot-revolution-11-new-features'},
  {title:i18nText('Сообщества и новый редактор'),text:i18nText('Сообщества объединяют группы, каналы и ботов вокруг одной темы. В редакторе появились заголовки, таблицы и медиа внутри длинного текста. Боты в группах могут отправлять ответы, видимые только конкретному участнику.'),dateLabel:i18nText('14 июля 2026'),sourceUrl:'https://telegram.org/blog/communities-editor-invisible-messages'},
  {title:i18nText('Приветствия, кнопки и подписанные подарки'),text:i18nText('В группах и каналах можно настраивать приветствия. К сообщениям добавляются кнопки, а к коллекционному подарку из маркета — подпись и комментарий отправителя.'),dateLabel:i18nText('25 августа 2026'),sourceUrl:'https://telegram.org/blog/welcome-messages-buttons-TG-13'},
];
const seededIds=new Set(['travel-plan-message','travel-plan-reply','travel-plan-kit','travel-general-hello','travel-logistics-hello','travel-altai-hello','sketch-1','sketch-2']);
const knownFixture = m => seededIds.has(m.id)||/^(m-|m\d|example-|scenario-|indicator-example-)/.test(m.id||'')||/^(olga|nikita|polina|alisa|pavel|daria|roman)-(in|out)$/.test(m.id||'');

export function initializeConversations(state,kit) {
  const community=state.spaces.find(s=>s.id==='design'),channel=community?.chats.find(c=>c.id===TELEGRAM_UPDATES_CHAT);
  if(community?.name===kit.spaces.find(s=>s.id==='design')?.target.meta.name&&[i18nText('Telegram · Обновления'),i18nText('Обновления')].includes(channel?.name))channel.name=TELEGRAM_UPDATES_TITLE;

  if(state.settings.conversationDemoRevision===2)return;
  const previousRevision=state.settings.conversationDemoRevision;
  for(const [spaceId,selection] of Object.entries(rooms)) {
    const s=state.spaces.find(x=>x.id===spaceId),recipe=kit.spaces.find(x=>x.id===spaceId);
    if(!s?.hub||s.name!==recipe?.target.meta.name)continue;
    const selected=new Set(selection.map(([id])=>id));
    for(const room of s.chats) {
      const original=recipe.target.chats.find(x=>x.id===room.id);
      if(!original||room.name!==original.name)continue;
      const hasCustomHistory=Object.entries(state.messages).some(([key,history])=>(key===room.id||key.startsWith(room.id+':'))&&history.some(m=>!knownFixture(m)));
      room.demoHidden=!selected.has(room.id)&&!hasCustomHistory&&!room.topics?.length;
      const item=state.chats.find(x=>x.id===room.id);if(item)item.demoHidden=room.demoHidden;
    }
    for(const [id,name,kind] of selection) {
      const room=s.chats.find(x=>x.id===id),original=recipe.target.chats.find(x=>x.id===id);
      if(!room||room.name!==original?.name&&room.name!==name)continue;
      if(!topics[id]&&room.topics?.length)continue;
      Object.assign(room,{name,kind,demoHidden:false});
      const item=state.chats.find(x=>x.id===id);
      if(item)Object.assign(item,{kind,demoHidden:false,...(id===TELEGRAM_UPDATES_CHAT&&!previousRevision?{unread:3}:{})});
      if(topics[id]) {
        const previous=room.topics||[],selectedIds=new Set(topics[id].map(([id])=>id));
        const oldNames={general:i18nText('Общее'),planning:i18nText('Планы'),ideas:i18nText('Идеи'),design:i18nText('Дизайн'),files:i18nText('Материалы'),questions:i18nText('Вопросы'),archive:i18nText('Архив')};
        room.topics=[...topics[id].map(([topicId,topicName])=>{const old=previous.find(t=>t.id===topicId);return old&&old.name!==oldNames[topicId]&&old.name!==topicName?old:{id:topicId,name:topicName};}),...previous.filter(t=>!selectedIds.has(t.id)).map(t=>({...t,demoHidden:t.name===oldNames[t.id]&&(state.messages[id+':'+t.id]||[]).every(knownFixture)}))];
      }
      const keys=topics[id]?.map(([topicId])=>topicId==='general'?id:id+':'+topicId)||[id];
      for(const key of keys) {
        const previous=state.messages[key]||[],custom=previous.filter(m=>!knownFixture(m));
        if(custom.length)continue;
        let messages;
        if(id===TELEGRAM_UPDATES_CHAT)messages=officialUpdates.map((p,i)=>({id:`scenario-updates-${i}`,sender:'Telegram',own:false,time:'12:00',...p,order:20+i}));
        else if(kind==='channel') {
          messages=(broadcasts[id]||[]).map(([title,text],i)=>({id:`scenario-broadcast-${id}${i?'-'+i:''}`,title,text,sender:s.name,own:false,time:'10:00',dateLabel:[10,14,18,21][i]+i18nText(' ноября'),views:['1,2K','980','764','412'][i],order:Date.UTC(2026,10,[10,14,18,21][i],10)}));
        } else messages=(discussions[key]||discussions[id]||[]).map(([person,text],i)=>({id:`scenario-conversation-${key}-${i}`,text,own:person==='self',contactId:person==='self'?state.profile.id:person,sender:person==='self'?state.profile.name:state.contacts.find(p=>p.id===person)?.name||i18nText('Участник'),time:`10:${String(12+i*3).padStart(2,'0')}`,order:Date.UTC(2026,10,22,10,12+i*3)}));

        const ids=new Set(messages.map(m=>m.id));
        state.messages[key]=[...previous.filter(m=>!ids.has(m.id)).map(m=>({...m,demoHidden:true})),...messages];
        for(const message of messages) {
          const person=state.contacts.find(p=>p.id===message.contactId);if(!person)continue;
          person.spaceIds||=[];if(!person.spaceIds.includes(s.id))person.spaceIds.push(s.id);
          person.memberships||=[];if(!person.memberships.some(m=>m.spaceId===s.id))person.memberships.push({spaceId:s.id,role:i18nText('Участник')});
        }
      }
    }
  }
  for(const [id,dialog]of Object.entries(directDialogs)) {
    const previous=state.messages[id]||[];if(previous.some(m=>!knownFixture(m)))continue;
    const messages=dialog.map(([person,text],i)=>({id:`scenario-direct-${id}-${i}`,text,own:person==='self',sender:person==='self'?state.profile.name:state.contacts.find(p=>p.id===person)?.name||i18nText('Собеседник'),time:`09:${String(10+i*4).padStart(2,'0')}`,order:Date.UTC(2026,10,22,9,10+i*4)}));
    const ids=new Set(messages.map(m=>m.id));state.messages[id]=[...previous.filter(m=>!ids.has(m.id)).map(m=>({...m,demoHidden:true})),...messages];
  }
  const keep=new Set(['artem','anna','sofia','ivan','max','eva']);
  for(const c of state.chats)if(c.kind==='direct'&&!keep.has(c.id)&&(state.messages[c.id]||[]).every(knownFixture))c.demoHidden=true;
  state.settings.conversationDemoRevision=2;
  state.settings.roomLayout='top';
}

export const visibleMessages = (history,sourceId='') => (history||[]).filter(m=>!m.demoHidden||m.id===sourceId);
