import {i18nText,i18nTemplate} from './i18n.js?v=233';
export function createAssets(h) {
  const { esc, icon, ibtn } = h;
  function assetIcon({
    id,
    name,
    text,
    mark = "",
    symbol = "box",
    symbolClass = "",
    installed,
  }) {
    const status =
      installed === true
        ? "is-added"
        : installed === false
          ? "is-available"
          : "";
    return `<button type="button" class="asset-icon ${status}" data-asset="${esc(id)}" data-action="asset-detail" data-id="${esc(id)}" aria-label="${installed === false ? i18nText("Подключить") : i18nText("Открыть")}: ${esc(name)}"><span class="asset-symbol ${symbolClass}" aria-hidden="true">${mark || icon(symbol)}</span><span class="asset-copy"><strong>${esc(name)}</strong><small>${esc(text)}</small>${installed === false ? i18nText('<span class="asset-connect">Подключить</span>') : ""}</span></button>`;
  }
  function assetService(id) {
    const a = h.tools
      .catalog()
      .find((item) => item.id === id && item.type === "miniapps");
    if (!a) return "";
    return assetIcon({
      id,
      name: id === "wallet" ? i18nText("Кошелёк") : a.name,
      text: id === "cocoon" ? i18nText("Вычисления") : i18nText("TON и крипто"),
      symbol: "ton",
      symbolClass: `asset-${id}-mark`,
      mark: id === "cocoon" ? '<img class="asset-cocoon-vector" src="assets/home/cocoon.svg" width="38" height="42" alt="" decoding="async">' : "",
      installed: h.tools.isInstalled(id),
    });
  }
  function view() {
    return i18nTemplate`<section class="dashboard-assets" aria-labelledby="assets-heading"><h2 id="assets-heading">Возможности Telegram</h2><div class="asset-grid">${assetIcon({ id: "premium", name: "Premium", text: i18nText("Подписка Telegram"), symbol: "sparkle", symbolClass: "asset-premium-mark" })}${assetIcon({ id: "stars", name: "Stars", text: i18nText("Покупки и подарки"), symbol: "star", symbolClass: "asset-stars-mark" })}${assetIcon({ id: "gifts", name: i18nText("Подарки"), text: i18nText("Полученные"), symbol: "gift", symbolClass: "asset-gifts-mark" })}${assetService("wallet")}${assetIcon({ id: "fragment", name: "Fragment", text: i18nText("Имена и номера"), symbol: "fragment", symbolClass: "asset-fragment-mark" })}${assetService("cocoon")}</div></section>`;
  }
  function open(id) {
    if (id === "gifts")
      return h.gifts.open({ type: "profile", id: h.getState().profile.id });
    if (["wallet", "cocoon"].includes(id))
      return h.tools.actions["tool-detail"]({
        dataset: { id, type: "miniapps", origin: "assets" },
      });
    const info = {
      stars: {
        name: "Telegram Stars",
        symbol: "star",
        symbolClass: "asset-stars-mark",
        text: i18nText("Stars используются в Telegram для цифровых покупок, подарков и поддержки авторов."),
      },
      premium: {
        name: "Telegram Premium",
        symbol: "sparkle",
        symbolClass: "asset-premium-mark",
        text: i18nText("Подписка Telegram Premium открывает дополнительные возможности вашего аккаунта Telegram."),
      },
      fragment: {
        name: "Fragment",
        symbol: "fragment",
        text: i18nText("Имена пользователей и коллекционные номера для вашего аккаунта Telegram."),
      },
    }[id];
    if (!info) return;
    h.showPopover(
      info.name,
      `<div class="asset-info"><div class="row"><span class="badge-icon ${info.symbolClass || ""}" aria-hidden="true">${icon(info.symbol)}</span><strong class="grow">${info.name}</strong>${ibtn("close", i18nText("Закрыть"), "close-sheet")}</div><p>${info.text}</p></div>`,
    );
  }

  return { view, open };
}
