import { i18nText, i18nTemplate } from "./i18n.js?v=233";
import { floatingDialogPosition } from "./dialog-layout.js?v=233";

export function createDialogs(h) {
  const { app, overlays, viewportSizing, esc, ibtn, render } = h;
  const win = h.window || window,
    doc = h.document || document;
  let sheetFocus,
    menuTrigger = null,
    dialogAnchor = null;
  function dialogViewport() {
    const viewport = win.visualViewport,
      frame = viewportSizing.toCssRect(app.getBoundingClientRect());
    const offset = viewportSizing.toCssPixels(viewport?.offsetLeft || 0),
      right =
        offset + viewportSizing.toCssPixels(viewport?.width || win.innerWidth),
      left = Math.max(offset, frame.left);
    return {
      left,
      top: viewportSizing.toCssPixels(viewport?.offsetTop || 0),
      width: Math.max(0, Math.min(right, frame.right) - left),
      height: viewportSizing.toCssPixels(viewport?.height || win.innerHeight),
    };
  }
  function positionSheet() {
    const sheet = overlays.querySelector(".sheet");
    if (!sheet) return;
    const v = dialogViewport();
    sheet.style.maxHeight = Math.max(0, v.height - 32) + "px";
    sheet.style.maxWidth = Math.max(0, v.width - 32) + "px";
    const pos = floatingDialogPosition(
      v,
      viewportSizing.toCssRect(sheet.getBoundingClientRect()),
      dialogAnchor,
    );
    sheet.style.left = pos.left + "px";
    sheet.style.top = pos.top + "px";
  }
  function showPopover(heading, body, anchor = h.getActionAnchor()) {
    if (!anchor) return showSheet(heading, body);
    closeSheet();
    sheetFocus = anchor.element;
    menuTrigger = anchor.element;
    menuTrigger?.setAttribute("aria-expanded", "true");
    overlays.innerHTML = `<div class="context-dismiss" data-action="dismiss"></div><section class="context-menu glass" role="dialog" aria-label="${esc(heading)}">${body}</section>`;
    const menu = overlays.querySelector(".context-menu"),
      { left: offsetX, top: offsetY, width, height } = dialogViewport();
    const box = viewportSizing.toCssRect(menu.getBoundingClientRect()),
      anchorBox = viewportSizing.toCssRect(anchor.rect),
      x = Math.max(
        offsetX + 8,
        Math.min(anchorBox.right - box.width, offsetX + width - box.width - 8),
      );
    const below = anchorBox.bottom + 6,
      y =
        below + box.height < offsetY + height - 8
          ? below
          : Math.max(offsetY + 8, anchorBox.top - box.height - 6);
    menu.style.left = x + "px";
    menu.style.top = y + "px";
    menu.querySelector("button:not(:disabled)")?.focus({ preventScroll: true });
  }
  function showSheet(heading, body, { className = "", centered = false } = {}) {
    const actionAnchor = h.getActionAnchor();
    if (
      actionAnchor &&
      /(?:menu$|^chat-filters$|^contact-options$)/.test(actionAnchor.action) &&
      !/<(?:form|input|textarea|select)\b/.test(body)
    )
      return showPopover(heading, body);
    const previous = overlays.querySelector(".sheet"),
      nested =
        previous &&
        actionAnchor?.element &&
        previous.contains(actionAnchor.element);
    if (!previous) sheetFocus = doc.activeElement;
    if (!nested)
      dialogAnchor =
        !centered && actionAnchor?.rect
          ? viewportSizing.toCssRect(actionAnchor.rect)
          : null;
    overlays.innerHTML = `<div class="overlay" data-action="dismiss"><section class="sheet ${/<form\b/.test(body) ? "" : "sheet-compact"} ${esc(className)}" role="dialog" aria-modal="true" aria-label="${esc(heading)}" tabindex="-1"><div class="sheet-header"><h2>${esc(heading)}</h2>${ibtn("close", i18nText("Закрыть"), "close-sheet")}</div>${body}</section></div>`;
    doc.body.style.overflow = "hidden";
    positionSheet();
    overlays.querySelector(".sheet")?.focus({ preventScroll: true });
  }
  function showEditor(heading, body) {
    const hadEditor = overlays.querySelector(".editor-panel"),
      scroll = hadEditor?.scrollTop || 0;
    sheetFocus = hadEditor ? sheetFocus : doc.activeElement;
    overlays.innerHTML = `<div class="editor-overlay" data-action="dismiss"><section class="editor-panel glass" role="dialog" aria-modal="true" aria-label="${esc(heading)}"><header class="editor-header"><h2>${esc(heading)}</h2>${ibtn("close", i18nText("Закрыть редактор"), "close-sheet", {}, "glass")}</header><div class="editor-body">${body}</div></section></div>`;
    doc.body.style.overflow = "hidden";
    const panel = overlays.querySelector(".editor-panel");
    panel.scrollTop = scroll;
    if (!hadEditor)
      panel
        .querySelector(".editor-header button")
        ?.focus({ preventScroll: true });
  }
  function photo(src) {
    sheetFocus = doc.activeElement;
    overlays.innerHTML = i18nTemplate`<div class="lightbox" role="dialog" aria-modal="true" aria-label="Просмотр фотографии"><img src="${esc(src)}" alt="Фотография в полном размере">${ibtn("close", i18nText("Закрыть фотографию"), "close-sheet")}</div>`;
    doc.body.style.overflow = "hidden";
    overlays.querySelector("button").focus();
  }

  function closeSheet() {
    if (!overlays.childElementCount) return;
    const hadDraft = h.hasAppearanceDraft();
    h.resetAppearanceDraft();
    overlays.innerHTML = "";
    doc.body.style.overflow = "";
    dialogAnchor = null;
    menuTrigger?.removeAttribute("aria-expanded");
    menuTrigger = null;
    if (
      sheetFocus?.isConnected &&
      !sheetFocus.matches?.('input,textarea,select,[contenteditable="true"]')
    )
      sheetFocus.focus?.({ preventScroll: true });
    if (hadDraft) render();
  }
  win.addEventListener("resize", positionSheet);
  win.visualViewport?.addEventListener("resize", positionSheet);
  win.visualViewport?.addEventListener("scroll", positionSheet);
  return {
    showPopover,
    showSheet,
    showEditor,
    photo,
    closeSheet,
    positionSheet,
    destroy() {
      win.removeEventListener("resize", positionSheet);
      win.visualViewport?.removeEventListener("resize", positionSheet);
      win.visualViewport?.removeEventListener("scroll", positionSheet);
    },
  };
}
