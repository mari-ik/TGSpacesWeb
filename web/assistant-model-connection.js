import {i18nText} from './i18n.js?v=233';
export const ASSISTANT_MODEL_PLAN=Object.freeze({priceStars:300,periodDays:30,requests:500});

export function currentAssistantModel(store) {
 const connection=store?.modelConnection;
 if(!connection||typeof connection!=='object'||Array.isArray(connection))return null;
 if(connection.mode==='telegram'&&connection.model==='auto'&&Number.isInteger(connection.remaining)&&connection.remaining>=0&&connection.remaining<=ASSISTANT_MODEL_PLAN.requests) {
  return {mode:'telegram',model:'auto',remaining:connection.remaining};
 }
 if(connection.mode==='own'&&connection.provider===i18nText('Моё подключение')&&connection.model===i18nText('Своя модель')) {
  return {mode:'own',provider:i18nText('Моё подключение'),model:i18nText('Своя модель')};
 }
 return null;
}

export function connectTelegramModel(store) {
 store.modelConnection={mode:'telegram',model:'auto',remaining:ASSISTANT_MODEL_PLAN.requests};
 return currentAssistantModel(store);
}

export function connectOwnModel(store) {
 store.modelConnection={mode:'own',provider:i18nText('Моё подключение'),model:i18nText('Своя модель')};
 return currentAssistantModel(store);
}

export function disconnectAssistantModel(store) {
 delete store.modelConnection;
}

export function useAssistantModel(store) {
 const connection=currentAssistantModel(store);
 if(!connection)return false;
 if(connection.mode==='own')return true;
 if(connection.remaining===0)return false;
 store.modelConnection={...connection,remaining:connection.remaining-1};
 return true;
}
