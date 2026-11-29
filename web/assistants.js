import {i18nText} from './i18n.js?v=233';
const ASSISTANTS = [
  {id:'reply',name:i18nText('Ответчик'),category:i18nText('Ответы'),icon:'chat',tint:'#93bded',tagline:i18nText('Помогает отвечать, когда вы заняты'),description:i18nText('Подготовит спокойный ответ на входящее сообщение. Для типовых вопросов можно настроить автоматический ответ в выбранных личных чатах.'),example:[i18nText('Можно узнать стоимость и записаться на завтра?'),i18nText('Здравствуйте! Вот информация об услугах. Подскажите удобное время — я передам ваш запрос.')],task:i18nText('Приветствуй собеседника и помогай с типовыми вопросами. Если ответа нет в материалах, предложи дождаться меня.'),contexts:['profile','space','chat','contact'],modes:['manual','draft','automatic'],automatic:'incoming'},
  {id:'writer',name:i18nText('Редактор'),category:i18nText('Тексты'),icon:'edit',tint:'#b2c79a',tagline:i18nText('Делает мысли яснее, сохраняя ваш голос'),description:i18nText('Сократит длинный текст, поможет с публикацией или деловым сообщением. Работает с текстом, который вы ему передадите.'),example:[i18nText('Нужно написать команде про перенос встречи без лишних формальностей.'),i18nText('Команда, перенесём встречу на завтра, 11:00. Сегодня пришлю вопросы, чтобы успели подготовиться.')],task:i18nText('Пиши понятно и по делу. Сохраняй смысл и тон автора, убирай лишнюю формальность.'),contexts:['profile','space','chat','contact'],modes:['manual','draft'],automatic:''},
  {id:'orbit',name:'Orbit',category:i18nText('Знания'),icon:'compass',tint:'#8ec9c4',tagline:i18nText('Находит ответы в материалах пространства'),description:i18nText('Поможет разобраться в правилах, инструкциях и документах, которые вы разрешили использовать. В ответе укажет, на какой материал опирается.'),example:[i18nText('Где посмотреть, как предложить идею?'),i18nText('Откройте материал «Как предложить идею»: опишите проблему, первый набросок и нужную помощь.')],task:i18nText('Отвечай по доступным материалам и указывай источник. Если информации нет, скажи об этом.'),contexts:['profile','space','chat','contact'],modes:['manual','draft'],automatic:'',materials:true},
];

export function createAssistants(h) {
  return {
    initialize(){
      const settings=h.getState().settings;
      settings.assistants||={installed:[],connections:[]};
      settings.assistants.installed||=[];
      settings.assistants.connections||=[];
    },
    catalog:()=>ASSISTANTS.map(a=>({...a,catalogHidden:a.id!=='writer',accountAutomation:a.id==='reply'})),
  };
}
