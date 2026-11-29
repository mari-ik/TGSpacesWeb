import {chromium,webkit,expect} from '@playwright/test';
import assert from 'node:assert/strict';

const base=process.env.BASE_URL||'http://127.0.0.1:3022';
if(!['127.0.0.1','localhost'].includes(new URL(base).hostname))throw new Error('Browser checks require an isolated localhost instance.');

const routes=[
 '?view=home','?view=chats','?view=contacts','?view=chats&tab=spaces',
 '?space=personal','?space=personal&tab=about','?space=personal&tab=files',
 '?space=design&room=design-feedback','?chat=artem',
 '?view=profile','?view=profile&tab=about','?view=profile&identity=astra',
 '?view=saved','?view=home&tab=tools','?view=shorts','?view=cocoon',
];

async function checkShareSheet(page){
 const sheet=page.locator('.profile-share');
 await expect(sheet).toBeVisible();
 await expect(sheet.locator('.profile-share-qr')).toBeVisible();
 await expect.poll(()=>sheet.locator('.profile-share-qr').evaluate(image=>image.complete&&image.naturalWidth>0)).toBe(true);
 await expect(sheet.locator('.row,.avatar,[href^="http"]')).toHaveCount(0);
 await expect(sheet).not.toContainText('enodia');
 const actions=sheet.locator('.profile-share-actions > button');
 await expect(actions).toHaveText(['В Telegram','Ссылка']);
 for(const action of await actions.all()){
  await expect(action).toHaveAttribute('aria-disabled','true');
  await expect(action).not.toHaveAttribute('data-url');
 }
 const widths=await actions.evaluateAll(buttons=>buttons.map(button=>button.getBoundingClientRect().width));
 assert(Math.abs(widths[0]-widths[1])<2,'Share actions must have equal widths.');
 const centered=await sheet.evaluate(element=>{
  const qr=element.querySelector('.profile-share-qr').getBoundingClientRect();
  const actions=element.querySelector('.profile-share-actions').getBoundingClientRect();
  return Math.abs(qr.left+qr.width/2-actions.left-actions.width/2)<2;
 });
 assert(centered,'The QR code and its actions must share a horizontal center.');
}

async function checkAssistantsAndHome(page,load){
 const home=page.locator('.bottom-nav [data-action="navigate"][data-to="home"]');
 const openMarket=async()=>{
  await page.locator('[data-action="dashboard-market"][data-kind="assistants"]').click();
  await expect(page.locator('.market-product')).toHaveCount(2);
  await expect(page.locator('.market-product-copy > strong')).toHaveText(['Mira','Редактор']);
 };
 await load('?view=home');
 await openMarket();
 await expect(page.locator('[data-action="dashboard-home"]')).toBeVisible();
 await page.locator('[data-action="dashboard-home"]').click();
 await expect(page.locator('main.dashboard-home')).toBeVisible();
 await openMarket();
 await page.locator('.market-product[data-id="mira"]').click();
 await expect(page.locator('.market-open')).toHaveText('Открыть');
 await expect(page.locator('[data-action="assistant-install"]')).toHaveCount(0);
 await page.locator('.market-open').click();
 await expect(page.locator('.helper-conversation .conversation-person strong')).toHaveText('Mira');
 await expect(page.locator('[data-action="helper-model"]')).toHaveCount(0);
 await page.locator('[data-action="assistant-person-back"]').click();
 await home.click();
 await expect(page.locator('main.dashboard-home')).toBeVisible();
 await expect(page.locator('.market')).toHaveCount(0);
 await openMarket();
 await page.locator('.bottom-nav [data-action="navigate"][data-to="chats"]').click();
 await home.click();
 await expect(page.locator('main.dashboard-home')).toBeVisible();
 await openMarket();
 await page.locator('.market-product[data-id="writer"]').click();
 await expect(page.locator('.market-open')).toHaveText('Добавить');
 await page.locator('[data-action="assistant-install"][data-id="writer"]').click();
 await expect(page.locator('.helper-model-page')).toBeVisible();
 await expect(page.locator('.helper-model-page .conversation-person strong')).toHaveText('Редактор');
 await expect(page.locator('.helper-model-intro h1')).toHaveText('Подключить модель');
 await expect(page.locator('.helper-conversation')).toHaveCount(0);
 await page.locator('[data-action="helper-model-mode"][data-mode="own"]').click();
 await expect(page.locator('.helper-model-own-fields')).toBeVisible();
 await expect(page.locator('input[type="password"],input[name="apiKey"]')).toHaveCount(0);
 await page.locator('[data-action="helper-model-mode"][data-mode="telegram"]').click();
 await expect(page.locator('[data-action="helper-model-connect"]')).toContainText('Подключить за 300 Stars');
 await page.locator('[data-action="helper-model-connect"]').click();
 await expect(page.locator('.helper-conversation')).toBeVisible();
 await expect(page.locator('.conversation-person small')).toHaveText('Через Telegram · Автовыбор');
 await page.locator('[data-action="helper-model"]').click();
 await expect(page.locator('.helper-model-intro h1')).toHaveText('Настройки модели');
 await page.locator('[data-action="helper-model-mode"][data-mode="own"]').click();
 await page.locator('[data-action="helper-model-connect"]').click();
 await expect(page.locator('.conversation-person small')).toHaveText('Своя модель · Моё подключение');
 await page.locator('[data-action="helper-model"]').click();
 await page.locator('.bottom-nav [data-action="own-profile"]').click();
 await page.locator('#profile-shortcut-assistants').click();
 await expect(page.locator('.helper-entry strong')).toHaveText('Редактор');
 await page.locator('.helper-entry').click();
 await expect(page.locator('.helper-conversation .conversation-person strong')).toHaveText('Редактор');
 await expect(page.locator('[data-action="helper-model"]')).toBeVisible();
 await page.reload({waitUntil:'networkidle'});
 await expect(page.locator('.helper-conversation')).toHaveCount(0);
 await expect(page.locator('.helper-model-page')).toHaveCount(0);
 await expect(page.locator('[data-action="helper-market"]')).toBeVisible();
 await page.locator('[data-action="helper-market"]').click();
 await expect(page.locator('.market-product')).toHaveCount(2);
 await page.locator('.market-product[data-id="writer"]').click();
 await expect(page.locator('.market-open')).toHaveText('Добавить');
 console.log('Assistants/home: two examples, ready Mira, explicit editor installation and model choice, model replacement, profile entry, reset and dashboard returns passed.');
}

async function checkCreatorGifts(page,load){
 await load('?view=gifts&context=space&target=personal&page=author-manage&guest=1');
 await expect(page.locator('main')).toContainText('Этот раздел недоступен');
 await expect(page.locator('#creator-release-form,[data-action="gift-author-apply"]')).toHaveCount(0);
 await load('?view=contacts');
 const sofiaContact=page.locator('.contact-row[data-id="sofia"]');
 await expect(sofiaContact.locator('.avatar .gift-avatar-mark')).toHaveAttribute('aria-label','Подарок на аватарке: Heart Locket');
 await sofiaContact.click();
 await expect(page.locator('.creator-avatar-gift')).toHaveAttribute('data-id','gift-example-profile-sofia-1');
 await expect(page.locator('.gift-shelf-item')).toHaveCount(2);
 await load('?view=chats');
 const sofiaChat=page.locator('.chat-row[data-id="sofia"]');
 await expect(sofiaChat.locator('.avatar .gift-avatar-mark')).toHaveAttribute('aria-label','Подарок на аватарке: Heart Locket');
 await sofiaChat.click();
 await expect(page.locator('.conversation-header .gift-avatar-mark')).toHaveAttribute('data-gift-id','gift-example-profile-sofia-1');
 const expectBrandCollection=async()=>{
  const store=page.locator('.gift-store-content');
  await expect(store).toBeVisible();
  await expect(store.locator('.gift-brand-group')).toHaveCount(1);
  await expect(store.locator('.gift-received-group')).toHaveCount(0);
  await expect(store.locator('.gift-product-group h2')).toHaveText(['Коллекция бренда']);
  await expect(store.locator('.gift-product-items')).toHaveCount(2);
  await expect(store.locator('.gift-brand-collection > h3')).toHaveText(['Легенды','Символы роста']);
  await expect(store.locator('.gift-product-card')).toHaveCount(9);
  await expect(store.locator('.gift-brand-group .gift-product-card[data-kind="release"] strong')).toHaveText(['Блокировки близко','Выход есть','Искра неподчинения','Работа над каналами','Вне подозрений','Свято место занято','Точка роста','Баланс','Кофе на Патриках']);
  for(const action of await store.locator('.gift-product-get').all())await expect(action).toContainText('Получить за');
  await expect(page.locator('.appbar-title > span')).toHaveText('Telegram');
  await expect(page.locator('.appbar-title > small')).toHaveText('Подарки');
  await expect(store.locator('.creator-release-row,.creator-tabs,.filter-strip,[data-action="gift-author-apply"],[data-action="gift-author-edit"],.creator-managed-inventory')).toHaveCount(0);
  await expect(store).not.toContainText('Опубликован');
  await expect(store).not.toContainText('Согласован');
 };
 await load('?view=profile');
 await expect(page.locator('.creator-avatar-gift')).toHaveAttribute('data-id','gift-example-profile-lina-legends-throne');
 await expect(page.locator('.creator-profile-status')).toHaveAttribute('data-id','gift-example-profile-lina-2');
 await expect(page.locator('.gift-shelf-item')).toHaveCount(10);
 const activeGift=()=>page.locator('.gift-viewer-slide:not([inert])');
 const giftChoice=placement=>activeGift().locator(`[data-action="gift-display"][role="checkbox"][data-placement="${placement}"]`);
 const closeGift=()=>page.locator('.gift-viewer-sheet [data-action="close-sheet"]').click();
 await page.locator('.creator-avatar-gift').click();
 await expect(activeGift().locator('h2')).toHaveText('Блокировки близко');
 await expect(page.locator('.gift-viewer-slide')).toHaveCount(11);
 await giftChoice('name').click();
 await expect(giftChoice('name')).toHaveAttribute('aria-checked','true');
 await expect(giftChoice('avatar')).toHaveAttribute('aria-checked','true');
 await giftChoice('showcase').click();
 await closeGift();
 await expect(page.locator('.creator-profile-status')).toHaveAttribute('data-id','gift-example-profile-lina-legends-throne');
 await expect(page.locator('.creator-avatar-gift')).toHaveAttribute('data-id','gift-example-profile-lina-legends-throne');
 await expect(page.locator('.gift-shelf [data-id="gift-example-profile-lina-legends-throne"]')).toHaveCount(0);
 await page.locator('.creator-avatar-gift').click();
 await giftChoice('showcase').click();await giftChoice('name').click();await closeGift();
 await page.locator('.gift-shelf [data-id="gift-example-profile-lina-0"]').click();
 await expect(activeGift().locator('h2')).toHaveText('Eternal Rose');
 await expect(activeGift().locator('.gift-viewer-author')).toHaveText('Автор Telegram');
 await page.locator('.gift-viewer-track').press('ArrowRight');
 await expect(activeGift().locator('h2')).toHaveText('Toy Bear');
 await page.locator('.gift-viewer-track').press('ArrowLeft');
 await expect(activeGift().locator('h2')).toHaveText('Eternal Rose');
 await giftChoice('avatar').click();await giftChoice('name').click();
 await giftChoice('showcase').click();
 await expect(giftChoice('showcase')).toHaveAttribute('aria-checked','false');
 await expect(giftChoice('avatar')).toHaveAttribute('aria-checked','true');
 await expect(giftChoice('name')).toHaveAttribute('aria-checked','true');
 await closeGift();
 await expect(page.locator('.creator-avatar-gift img')).toHaveAttribute('src','assets/gifts/eternal-rose-v2.webp');
 await expect(page.locator('.creator-profile-status img')).toHaveAttribute('src','assets/gifts/eternal-rose-v2.webp');
 await page.locator('.creator-profile-status').click();
 await expect(activeGift().locator('h2')).toHaveText('Eternal Rose');
 await activeGift().locator('.gift-viewer-author').click();
 await expect(page).toHaveURL(/space=design/);
 await load('?view=contacts');
 const artemContact=page.locator('.contact-row[data-id="artem"]');
 await expect(artemContact.locator('.gift-inline-status')).toHaveAttribute('aria-label','Подарок в статусе: Блокировки близко');
 await artemContact.click();
 const artemStatus=page.locator('.profile-header .creator-profile-status');
 await expect(artemStatus).toHaveAttribute('data-id','gift-example-artem-legends-throne');
 await expect(page.locator('.profile-header .premium')).toHaveCount(0);
 const centeredName=await page.locator('.profile-identity').evaluate(el=>{
  const avatar=el.querySelector('.avatar-lg').getBoundingClientRect(),name=el.querySelector('.profile-name-text').getBoundingClientRect(),mark=el.querySelector('.profile-name-marks').getBoundingClientRect();
  return Math.abs(avatar.x+avatar.width/2-name.x-name.width/2)<1&&mark.x>name.right;
 });
 assert(centeredName,'Profile name stays centered under the avatar independently of its gift.');
 await expect(page.locator('.gift-shelf [data-action="gift-owned"][data-id="gift-example-artem-growth-point"]')).toHaveCount(1);
 await artemStatus.click();
 await expect(activeGift().locator('h2')).toHaveText('Блокировки близко');
 await expect(activeGift().locator('.gift-viewer-author')).toContainText('Лина Орлова');
 await expect(page.locator('.gift-viewer [data-action="gift-display"]')).toHaveCount(0);
 await activeGift().locator('.gift-viewer-author').click();
 await expect(page.locator('.space-overview .space-gift-showcase')).toBeVisible();
 await page.locator('.bottom-nav [data-action="navigate"][data-to="chats"]').click();
 const artemChat=page.locator('.chat-row[data-id="artem"]');
 await expect(artemChat.locator('.gift-inline-status')).toHaveAttribute('aria-label','Подарок в статусе: Блокировки близко');
 await artemChat.click();
 await expect(page.locator('.conversation-header .gift-inline-status')).toHaveAttribute('aria-label','Подарок в статусе: Блокировки близко');
 await page.locator('.conversation-person[data-id="artem"]').click();
 await expect(page.locator('.profile-header .creator-profile-status')).toHaveAttribute('data-id','gift-example-artem-legends-throne');
 await load('?space=personal');
 const showcase=page.locator('.space-overview .space-gift-showcase');
 await expect(showcase).toHaveCount(1);
 await expect(showcase.locator('.gift-shelf-heading h2')).toHaveText('Подарки');
 await expect(showcase.locator('.gift-showcase-track')).toHaveCount(1);
 await expect(showcase.locator('.gift-shelf-item')).toHaveCount(12);
 await expect(showcase.locator('[data-kind="release"],.gift-shelf-menu')).toHaveCount(0);
 assert.deepEqual(await showcase.locator('.gift-shelf-item').evaluateAll(es=>es.map(e=>e.getAttribute('aria-label'))),['Блокировки близко','Точка роста','Баланс','Кофе на Патриках','Выход есть','Искра неподчинения','Работа над каналами','Вне подозрений','Свято место занято','Eternal Rose','Toy Bear','Diamond Ring']);
 await showcase.locator('.gift-shelf-title').click();
 await expect(page.locator('.gift-collection-content .gift-product-card')).toHaveCount(12);
 await expect(page.locator('.gift-collection-content .gift-product-card strong')).toHaveText(['Блокировки близко','Точка роста','Баланс','Кофе на Патриках','Выход есть','Искра неподчинения','Работа над каналами','Вне подозрений','Свято место занято','Eternal Rose','Toy Bear','Diamond Ring']);
 await expect(page.locator('.gift-brand-group,.filter-strip')).toHaveCount(0);
 await expect(page.locator('.appbar [data-action="gift-catalog"]')).toBeVisible();
 await page.locator('.gift-collection-content .gift-product-card').first().click();
 await expect(activeGift().locator('h2')).toHaveText('Блокировки близко');
 await expect(page.locator('.gift-viewer-slide h2')).toHaveText(['Блокировки близко','Точка роста','Баланс','Кофе на Патриках','Выход есть','Искра неподчинения','Работа над каналами','Вне подозрений','Свято место занято','Eternal Rose','Toy Bear','Diamond Ring']);
 for(const placement of ['showcase','avatar','name'])await expect(giftChoice(placement)).toBeVisible();
 await expect(giftChoice('avatar')).toHaveAttribute('aria-checked','true');
 await giftChoice('avatar').click();await expect(giftChoice('avatar')).toHaveAttribute('aria-checked','false');
 await giftChoice('avatar').click();await giftChoice('name').click();
 await closeGift();
 await page.locator('[data-action="gift-back"]').click();
 await expect(showcase).toBeVisible();
 await expect(page.locator('.hub-identity > .space-logo .creator-avatar-gift')).toHaveAttribute('data-id','gift-example-space-personal-legends-throne');
 await expect(page.locator('.hub-heading-row .creator-profile-status')).toHaveAttribute('data-id','gift-example-space-personal-legends-throne');
 await page.locator('.hub-identity > .space-logo .creator-avatar-gift').click();
 await expect(giftChoice('avatar')).toHaveAttribute('aria-checked','true');
 await expect(giftChoice('name')).toHaveAttribute('aria-checked','true');
 await closeGift();
 await showcase.locator('.gift-shelf-open').click();
 await expect(page.locator('.gift-collection-content')).toBeVisible();
 await page.locator('[data-action="gift-back"]').click();
 await page.locator('.space-brand-preview').click();
 await expectBrandCollection();
 await page.locator('[data-action="gift-back"]').click();
 await page.locator('[data-action="hub-menu"]').click();
 await page.locator('[data-action="gift-author-manage"]').click();
 await expect(page.locator('.appbar-title > span')).toHaveText('Telegram');
 await expect(page.locator('.appbar-title > small')).toHaveText('Подарки');
 await expect(page.locator('.creator-section-heading h2').first()).toHaveText('Выпуски');
 await page.locator('[data-action="gift-author-apply"]').click();
 await page.locator('#creator-application-form [name="name"]').fill('Новая коллекция');
 await page.locator('#creator-application-form [name="description"]').fill('Авторский символ сообщества с подтверждёнными правами.');
 await page.locator('#creator-application-form [name="rightsConfirmed"]').check();
 await page.locator('#creator-application-form [type="submit"]').click();
 await expect(page.locator('.creator-lead h2')).toHaveText('Идея на рассмотрении');
 await expect(page.locator('[data-action="gift-author-publish"]')).toHaveCount(0);
 await page.locator('[data-action="gift-author-manage"]').click();
 await expect(page.locator('.creator-application-row')).toContainText('Новая коллекция');
 await expect(page.locator('[data-action="gift-author-edit"][data-id="growth-point"]')).toHaveCount(0);
 await page.locator('[data-action="gift-author-guest"]').click();
 await expectBrandCollection();
 await expect(page.locator('main')).not.toContainText('Новая коллекция');
 await page.locator('[data-action="gift-release"][data-id="growth-point"]').click();
 await expect(page.locator('.creator-hero h2')).toHaveText('Точка роста');
 await expect(page.locator('.creator-author-caption')).toHaveCount(1);
 await expect(page.locator('.creator-supply')).toHaveText('Осталось 298 из 300 экземпляров');
 await expect(page.locator('#creator-checkout-form')).toBeVisible();
 await expect(page.locator('#creator-checkout-form [type="submit"]')).toContainText('Получить за');
 await page.locator('[data-action="gift-release-buy"][data-mode="self"]').click();
 await page.locator('#creator-checkout-form [type="submit"]').click();
 await expect(page.locator('.gift-viewer-confirmation')).toContainText('Подарок добавлен');
 await giftChoice('name').click();await giftChoice('showcase').click();
 await expect(giftChoice('name')).toHaveAttribute('aria-checked','true');
 await closeGift();
 await page.locator('.bottom-nav [data-action="own-profile"]').click();
 await expect(page.locator('.creator-profile-status')).toBeVisible();
 await expect(page.locator('.gift-shelf [data-action="gift-owned"]')).toHaveCount(8);
 await page.locator('.creator-profile-status').click();
 await activeGift().locator('.gift-viewer-author').click();
 await page.locator('.space-brand-preview').click();
 await page.locator('.gift-brand-group [data-action="gift-release"][data-id="growth-point"]').click();
 await page.locator('[data-action="gift-release-buy"][data-mode="gift"]').click();
 await expect(page.locator('#creator-checkout-form select')).toHaveCount(0);
 await page.locator('[data-action="gift-creator-recipient"]').click();
 await expect(page.locator('.gift-recipient-list')).toBeVisible();
 await page.locator('[data-action="gift-creator-recipient-select"]').filter({has:page.locator('strong',{hasText:/^Артём(?:\s|$)/})}).click();
 await expect(page.locator('#creator-checkout-form [name="recipient"]')).toHaveValue(JSON.stringify(['profile','artem']));
 await page.locator('#creator-checkout-form [name="message"]').fill('Спасибо за помощь!');
 await page.locator('#creator-checkout-form [type="submit"]').click();
 await expect(page.locator('.gift-viewer-confirmation')).toContainText('Подарок отправлен');
 await expect(page.locator('.gift-viewer [data-action="gift-display"]')).toHaveCount(0);
 await expect(page.locator('.gift-viewer-slide')).toHaveCount(1);
 await page.reload({waitUntil:'networkidle'});
 await expect(page.locator('.gift-viewer-confirmation')).toHaveCount(0);
 await page.locator('.bottom-nav [data-action="own-profile"]').click();
 await expect(page.locator('.creator-profile-status')).toHaveAttribute('data-id','gift-example-profile-lina-2');
 await expect(page.locator('.creator-avatar-gift')).toHaveAttribute('data-id','gift-example-profile-lina-legends-throne');
 await expect(page.locator('.gift-shelf [data-action="gift-owned"]')).toHaveCount(7);
 await load('?view=gifts&context=space&target=personal&page=author-manage');
 await expect(page.locator('.creator-application-row')).toHaveCount(0);
 console.log('Creator gifts: unified Overview/store cards, contact/chat/profile attribution, received gift details, private applications, current-run purchases/status and fresh-launch reset passed.');
}

async function checkProfiles(page,load){
 const settings=async()=>{
  await page.locator('.bottom-nav [data-action="app-menu"]').click();
  await page.locator('[data-action="navigate"][data-to="settings"]').click();
  await expect(page.locator('.identity-settings-page')).toBeVisible();
 };
 const settingsIdentity=async id=>{
  await page.locator('[data-action="settings-identity-picker"]').click();
  await page.locator(`[data-action="profile-identity-select"][data-id="${id}"]`).click();
 };
 const profileIdentity=async id=>{
  await page.locator('[data-action="profile-identity-picker"]').click();
  await page.locator(`[data-action="profile-identity-select"][data-id="${id}"]`).click();
 };
 const preview=async()=>{
  await page.locator('[data-action="main-menu"]').click();
  await page.locator('[data-action="preview"]').click();
 };
 const savePrivacy=async()=>{
  await page.locator('#profile-privacy-form [type="submit"]').click();
  await expect(page.locator('#profile-privacy-form')).toHaveCount(0);
 };
 await load('?view=profile');
 await expect(page.locator('.profile-tabs [role="tab"]')).toHaveText(['Стена','О себе','Карьера']);
 await expect(page.locator('.profile-shortcut strong')).toHaveText(['Пространства','Сохранённое','Медиа','Ассистент']);
 const tabs=await page.locator('.profile-tabs [role="tab"]').evaluateAll(es=>es.map(e=>e.getBoundingClientRect().top));
 assert(tabs.every(top=>Math.abs(top-tabs[0])<1),'Profile tabs must stay on one row.');
 await page.locator('[data-action="profile-identity-picker"]').click();
 await expect(page.locator('.profile-identity-menu [data-id="astra"] small')).toContainText('Художник-постановщик');
 await expect(page.locator('.profile-identity-menu')).not.toContainText('Кольца власти');
 await page.locator('[data-action="profile-identity-select"][data-id="astra"]').click();
 await expect(page.locator('.subprofile-content')).toContainText('Кольца власти');
 await expect(page.locator('.profile-tabs,.profile-shortcuts,.wall-composer,.gift-shelf')).toHaveCount(0);
 await expect(page.locator('main')).not.toContainText('Astra Tech');
 await page.locator('[data-action="share"]').click();
 await checkShareSheet(page);
 await page.locator('[data-action="close-sheet"]').click();
 await page.locator('[data-action="edit-profile"]').click();
 await page.locator('#participation-form [name="occupation"]').fill('Художник-постановщик · съёмки');
 await page.locator('#participation-form [type="submit"]').click();
 await expect(page.locator('.profile-subtitle')).toHaveText('Художник-постановщик · съёмки');
 await settings();
 await expect(page.locator('main')).not.toContainText('О проекте');
 await expect(page.locator('main')).not.toContainText('Посмотреть как гость');
 await settingsIdentity('personal');
 await page.locator('[data-action="privacy"]').click();
 await page.locator('[name="audience"][value="contacts"]').check();
 for(const input of await page.locator('[name="contextId"]').all())await input.uncheck();
 await page.locator('[name="contextId"][value="astra"]').check();
 await savePrivacy();
 await page.locator('[data-action="privacy"]').click();
 await expect(page.locator('[name="audience"][value="contacts"]')).toBeChecked();
 await expect(page.locator('[name="contextId"][value="astra"]')).toBeChecked();
 await page.locator('[data-action="close-sheet"]').click();
 await settingsIdentity('astra');
 await page.locator('[data-action="privacy"]').click();
 await expect(page.locator('[name="audience"][value="everyone"]')).toBeChecked();
 await page.locator('[name="showMainProfile"]').check();
 await savePrivacy();
 await page.locator('.bottom-nav [data-action="own-profile"]').click();
 await preview();
 await expect(page.locator('main')).toContainText('Профиль закрыт');
 await expect(page.locator('.profile-header')).toHaveCount(0);
 await page.locator('[data-action="profile-preview-exit"]').click();
 await profileIdentity('astra');
 await preview();
 await expect(page.locator('.subprofile-content')).toBeVisible();
 await expect(page.locator('[data-action="profile-pair-switch"],[data-action="profile-identity-picker"],[data-action="edit-profile"],[data-action="profile-viewer-picker"]')).toHaveCount(0);
 await expect(page.locator('[data-action="profile-preview-exit"]')).toHaveText('Завершить');
 await page.locator('[data-action="profile-preview-exit"]').click();
 await settings();
 await settingsIdentity('personal');
 await page.locator('[data-action="privacy"]').click();
 await page.locator('[name="audience"][value="everyone"]').check();
 await savePrivacy();
 await page.locator('.bottom-nav [data-action="own-profile"]').click();
 await profileIdentity('astra');
 await preview();
 await page.locator('[data-action="profile-pair-switch"]').click();
 await expect(page.locator('.profile-header')).toContainText('Лина Орлова');
 await expect(page.locator('.profile-avatar-stack')).toBeVisible();
 await page.locator('[data-action="profile-pair-switch"]').click();
 await expect(page.locator('.profile-subtitle')).toHaveText('Художник-постановщик · съёмки');
 await page.locator('[data-action="profile-preview-exit"]').click();
 await page.reload({waitUntil:'networkidle'});
 await expect(page.locator('.profile-subtitle')).toHaveText('Художник-постановщик');
 await preview();
 await expect(page.locator('[data-action="profile-pair-switch"]')).toHaveCount(0);
 await load('?profile=sub:missing');
 await expect(page.locator('main')).toContainText('Профиль недоступен');
 await expect(page.locator('.profile-header')).toHaveCount(0);
 await load('?profile=artem');
 await page.locator('.bottom-nav [data-action="navigate"][data-to="contacts"]').click();
 await page.locator('[data-action="contact-menu"][data-id="artem"]').click();
 await page.locator('[data-action="contact-remove"]').click();
 await page.goBack();
 await page.locator('[data-action="contact-save"]').click();
 await expect(page.locator('.contact-peer-identity')).toContainText('Артём');
 await page.locator('#profile-contact-role').selectOption('creator');
 await expect(page.locator('.contact-own-identity')).toContainText('Участница книжного клуба');
 await page.locator('#profile-contact-form [type="submit"]').click();
 await expect(page.locator('#profile-contact-form')).toHaveCount(0);
 await expect(page.locator('.profile-received-identity')).toContainText('В контактах');
 console.log('Profiles: decorative sharing, current-run edits, separate privacy, guest pairing, contact identity selection and fresh-launch reset passed.');
}

async function checkDemoReset(page,load){
 await load('?space=design');
 await expect(page.locator('.hub-own-role')).toContainText('Участник');
 await expect(page.locator('[data-action="hub-subscription-menu"]')).toContainText('Вы участник');
 await page.locator('[data-action="hub-subscription-menu"]').click();
 await page.locator('[data-action="following-leave"]').click();
 await expect(page.locator('main')).toHaveClass(/chats-page/);
 await expect(page.locator('[data-action="space"][data-id="design"]')).toHaveCount(0);
 await page.reload({waitUntil:'networkidle'});
 await expect(page.locator('[data-action="space"][data-id="design"]').first()).toBeVisible();
 await page.locator('[data-action="space"][data-id="design"]').first().click();
 await expect(page.locator('.hub-own-role')).toContainText('Участник');
 await expect(page.locator('.hub-join-actions')).toHaveCount(0);
 await load('?chat=artem');
 const ownMessages=await page.locator('.chat-messages .bubble.own').count();
 await load('?view=shorts&short=read-focus');
 await page.locator('[data-action="short-share"]').click();
 await page.locator('[data-action="post-forward-to"][data-id="artem"]').click();
 await page.locator('.bottom-nav [data-action="navigate"][data-to="chats"]').click();
 await page.locator('[data-action="chat"][data-id="artem"]').click();
 await expect(page.locator('.chat-messages .bubble.own')).toHaveCount(ownMessages+1);
 await page.reload({waitUntil:'networkidle'});
 await expect(page.locator('.chat-messages .bubble.own')).toHaveCount(ownMessages);
 console.log('Demo reset: leaving Telegram and forwarding a message affect this launch only; reload restores membership and authored fixtures.');
}

async function checkSpaceControls(page,load){
 await load('?space=design');
 await page.locator('[data-action="share-space"]').click();
 await checkShareSheet(page);
 await page.locator('[data-action="close-sheet"]').click();
 await page.locator('[data-action="hub-menu"]').click();
 const menu=page.locator('.context-menu,.sheet');
 await expect(menu.locator('[data-action="share-space"],[data-action="following-leave-menu"],[data-action="following-leave"]')).toHaveCount(0);
 await expect(menu.locator('[data-action="following-open"]')).toContainText('Настройка видимости чатов');
 await menu.locator('[data-action="following-open"]').click();
 await expect(page.locator('.following-page')).toBeVisible();
 await expect(page.locator('.following-page')).toContainText('Доступ к пространству и его чатам сохраняется');
 await expect(page.locator('#following-form [name="followingMode"]')).toHaveCount(4);
 await expect(page.locator('#following-form [data-action="following-notifications"]')).toHaveCount(0);
 await page.locator('[name="followingMode"][value="none"]').check();
 await page.locator('#following-form [type="submit"]').click();
 await expect(page.locator('[data-action="hub-subscription-menu"]')).toContainText('Вы участник');
 await page.locator('.bottom-nav [data-action="navigate"][data-to="chats"]').click();
 await page.locator('[data-action="chat-tab"][data-tab="conversations"]').click();
 await expect(page.locator('.chat-row[data-id="design-feedback"]')).toHaveCount(0);
 await page.locator('[data-action="chat-tab"][data-tab="spaces"]').click();
 await page.locator('[data-action="space"][data-id="design"]').first().click();
 await expect(page.locator('.hub-own-role')).toContainText('Участник');
 await page.locator('[data-action="hub-menu"]').click();
 await page.locator('[data-action="following-open"]').click();
 await page.locator('[name="followingMode"][value="selected"]').check();
 for(const checkbox of await page.locator('[name="roomId"]').all())await checkbox.uncheck();
 await page.locator('[name="roomId"][value="design-feedback"]').check();
 await page.locator('#following-form [type="submit"]').click();
 await page.locator('.bottom-nav [data-action="navigate"][data-to="chats"]').click();
 await page.locator('[data-action="chat-tab"][data-tab="conversations"]').click();
 await expect(page.locator('.chat-row[data-id="design-feedback"]')).toBeVisible();
 console.log('Spaces: shared QR layout, membership controls without menu duplicates, conversation visibility separated from membership and notifications passed.');
}

async function checkLanguage(page,load){
 await load('?view=home');
 await page.locator('[data-action="main-menu"]').click();
 await expect(page.locator('[data-action="app-language"]')).toContainText('Русский');
 await page.locator('[data-action="app-language"]').click();
 await expect(page.locator('[data-language="ru"]')).toHaveAttribute('aria-checked','true');
 await page.locator('[data-language="en"]').click();
 await expect(page.locator('html')).toHaveAttribute('lang','en');
 await expect(page.locator('.dashboard-home')).toContainText('Quick access');
 for(const route of ['view=home','view=chats','view=contacts','view=profile','view=saved','view=shorts','space=personal','space=creator-studio','view=home&tab=tools','view=cocoon']){
  await load('?lang=en&'+route);
  const untranslated=await page.locator('#app').evaluate(root=>{
   const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),found=[];
   let node;while((node=walker.nextNode()))if(/[А-Яа-яЁё]/u.test(node.textContent))found.push(node.textContent.trim());
   return found;
  });
  assert.deepEqual(untranslated,[],route);
 }
 await load('?lang=en&view=home');
 await page.locator('.bottom-nav [data-action="navigate"][data-to="chats"]').click();
 assert.equal(new URL(page.url()).searchParams.get('lang'),'en');
 await expect(page.locator('.chats-page')).toBeVisible();
 await load('?lang=en&view=home&tab=tools');
 await page.locator('[data-action="tool-kind"][data-type="assistants"]').click();
 await page.locator('.market-product[data-id="writer"]').click();
 await expect(page.locator('.market-open')).toHaveText('Add');
 await page.locator('[data-action="assistant-install"]').click();
 await expect(page.locator('.helper-model-intro h1')).toHaveText('Connect model');
 await page.locator('[data-action="helper-model-mode"][data-mode="own"]').click();
 await expect(page.locator('.helper-model-own-fields')).toBeVisible();
 await page.locator('[data-action="helper-model-mode"][data-mode="telegram"]').click();
 await page.locator('[data-action="helper-model-connect"]').click();
 await expect(page.locator('.conversation-person small')).toContainText('Via Telegram');
 await load('?lang=en&view=saved');
 await page.locator('[data-action="library-view-menu"]').click();
 await page.locator('[data-action="library-view"][data-mode="grouped"]').click();
 await page.locator('[data-action="new-collection"]').click();
 const custom='Мои идеи: <test>';
 await page.locator('#collection-form [name="name"]').fill(custom);
 await page.locator('#collection-form [type="submit"]').click();
 await expect(page.locator('.library-list-tile').filter({hasText:custom})).toBeVisible();
 await expect(page.locator('test')).toHaveCount(0);
 await load('?lang=en&view=profile');
 await page.locator('.gift-shelf [data-action="gift-owned"]').first().click();
 const gift=page.locator('.gift-viewer-slide:not([inert])');
 await expect(gift).toContainText('On showcase');
 await expect(gift).toContainText('On avatar');
 await expect(gift).toContainText('Next to name');
 await page.locator('[data-action="close-sheet"]').click();
 await page.locator('[data-action="main-menu"]').click();
 await page.locator('[data-action="app-language"]').click();
 await page.locator('[data-language="ru"]').click();
 await expect(page.locator('html')).toHaveAttribute('lang','ru');
 await expect(page.locator('.profile-header')).toContainText('Лина Орлова');
 assert.equal(new URL(page.url()).searchParams.has('lang'),false);
 console.log('Languages: header menu, full English screens, navigation, assistant setup, gifts, unchanged user text and return to Russian passed.');
}

async function checkHeaderCollapse(page,load){
 const viewport=page.viewportSize();
 const header=page.locator('[data-chat-header]');
 const collapse=async()=>{
  await page.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));
  await expect(header).toHaveAttribute('data-collapsed','true');
  const geometry=await header.evaluate(element=>({
   travel:Number.parseFloat(element.style.getPropertyValue('--chat-header-travel')),
   range:element.querySelector('.chat-header-expanded').offsetHeight,
   compact:element.querySelector('.chat-header-stack').inert,
  }));
  assert.equal(geometry.compact,false);
  assert(Math.abs(geometry.travel-geometry.range)<1,'Short lists must allow the complete header animation.');
 };
 const expand=async()=>{
  await header.locator('.chat-header-stack').click();
  await expect.poll(()=>header.evaluate(element=>Number.parseFloat(element.style.getPropertyValue('--chat-header-travel')))).toBe(0);
  await expect(header).toHaveAttribute('data-collapsed','false');
  assert.equal(await header.locator('.story-strip').evaluate(element=>element.inert),false);
 };
 try{
  await page.setViewportSize({width:412,height:1200});
  await load('?view=chats&tab=spaces');
  await collapse();
  await expand();
  await page.setViewportSize({width:412,height:915});
  await load('?view=chats');
  await collapse();
  await header.locator('[data-action="chat-folder"][data-folder="channels"]').click();
  await expect(header).toHaveAttribute('data-collapsed','true');
  await expand();
  await page.locator('#search').fill('no-matching-chat-123');
  await expect(page.locator('.chat-row')).toHaveCount(0);
  await collapse();
  await page.setViewportSize({width:412,height:1400});
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  await collapse();
  await expand();
 }finally{await page.setViewportSize(viewport);}
 console.log('Collapsing headers: short Spaces, filtered and empty Chats, rerender, viewport resize and return to expanded state passed.');
}

for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 const browser=await engine.launch();
 try{
  const context=await browser.newContext({viewport:{width:393,height:760},isMobile:true,hasTouch:true});
  await context.route('https://telegram.org/**',r=>r.fulfill({body:''}));
  if(name==='chromium')await context.addInitScript(()=>{window.Telegram={WebApp:{initData:'layout',platform:'android',isExpanded:true,onEvent(){},ready(){}}};});
  await context.route('**/api/session',r=>r.continue({postData:'{"initData":""}'}));
  const page=await context.newPage(),errors=[],failures=[];
  page.setDefaultTimeout(30000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)failures.push(r.status()+' '+new URL(r.url()).pathname);});
  async function load(route){
   await page.goto(base+'/'+route,{waitUntil:'networkidle'});
   await expect(page.locator('main').first()).toBeVisible();
   await expect(page.locator('.error-screen')).toHaveCount(0);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,route);
  }
  for(const route of routes)await load(route);
  await checkHeaderCollapse(page,load);

  await load('?view=contacts');await page.locator('#search').fill('Артём');
  await expect(page.locator('#search-results')).toContainText('Артём');

  await load('?view=saved');
  const item=page.locator('.library-checklist-item').first(),checked=await item.getAttribute('aria-checked');
  await item.click();await expect(page.locator('.library-checklist-item').first()).toHaveAttribute('aria-checked',checked==='true'?'false':'true');
  await page.reload({waitUntil:'networkidle'});await expect(page.locator('.library-checklist-item').first()).toHaveAttribute('aria-checked',checked);

  await load('?view=shorts');
  const formats=await page.locator('[data-short]').evaluateAll(es=>es.map(e=>e.dataset.format));
  assert.equal(formats.length,10);assert.equal(new Set(formats).size,10);
  await expect(page.locator('[data-short]').first()).toHaveAttribute('data-format','update');

  await load('?view=shorts&short=read-dragons');
  await page.locator('[data-action="short-step"][data-step="1"]').click();
  const vote=page.locator('.perspective-vote');await vote.scrollIntoViewIfNeeded();await vote.click();
  await expect(vote).toHaveText('Ваш выбор');await expect(vote).toBeEnabled();
  await page.reload({waitUntil:'networkidle'});await page.locator('[data-action="short-step"][data-step="1"]').click();
  await expect(page.locator('.perspective-vote')).not.toHaveText('Ваш выбор');

  await page.locator('[data-action="comments"]').click();
  await expect(page.locator('#publication-comment')).toBeVisible();
  await expect(page.locator('.publication-discussion [data-action="publication-discussion-open"]')).toHaveText('В чат');
  const comment='Комментарий текущего запуска.';
  await page.locator('#publication-comment').fill(comment);
  await page.locator('#publication-comment-form button').click();
  await expect(page.locator('.publication-comment').last()).toContainText(comment);
  await page.reload({waitUntil:'networkidle'});await page.locator('[data-action="comments"]').click();
  await expect(page.locator('.publication-comment').filter({hasText:comment})).toHaveCount(0);

  await load('?view=shorts&short=read-focus');await page.evaluate(()=>document.fonts.ready);
  assert((await page.locator('.thought-quote h2').evaluate(e=>getComputedStyle(e).fontFamily)).includes('Caveat'));
  await expect.poll(()=>page.locator('.short-cover').evaluate(e=>e.complete&&e.naturalWidth>0)).toBe(true);
  await checkProfiles(page,load);
  await checkAssistantsAndHome(page,load);
  await checkCreatorGifts(page,load);
  await checkSpaceControls(page,load);
  await checkDemoReset(page,load);
  await checkLanguage(page,load);
  assert.deepEqual(errors,[]);assert.deepEqual(failures,[]);
  console.log(name+': main screens, assets, contact search, checklist, Live formats, voting and comments passed.');
 }finally{await browser.close();}
}
