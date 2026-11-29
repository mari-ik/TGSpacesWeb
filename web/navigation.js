import { withLanguage } from "./i18n.js?v=233";

export function createNavigation(h) {
  const { ui, overlays, closeSheet, render, haptic } = h;
  const win = h.window || window;
  function go(section, changes = {}) {
    if (section === "home" && !Object.hasOwn(changes, "homeTab"))
      changes = { ...changes, homeTab: "overview" };
    if (section === "home" && changes.homeTab === "spaces") {
      section = "chats";
      changes = { ...changes, homeTab: "overview", chatTab: "spaces" };
    }
    if (
      (section === "home" && changes.homeTab === "organizer") ||
      (section === "profile" && changes.tab === "saved")
    ) {
      section = "saved";
      changes = {
        ...changes,
        homeTab: "overview",
        profile: h.getProfileId(),
        guest: false,
      };
    }
    if (section === "studio") {
      section = "home";
      changes = { ...changes, homeTab: "tools", toolKind: "miniapps" };
    }
    if (
      section === "home" &&
      ["apps", "assistants"].includes(changes.homeTab)
    ) {
      const legacy = changes.homeTab;
      changes = {
        ...changes,
        homeTab: "tools",
        toolKind: legacy === "assistants" ? "assistants" : "miniapps",
      };
    }
    if (section === "cocoon") h.openCocoon();
    if (
      section !== "chat" ||
      Object.hasOwn(changes, "chat") ||
      Object.hasOwn(changes, "topic")
    )
      ui.focusMessage = "";
    if (section === "saved")
      changes = { ...changes, profile: h.getProfileId(), guest: false };
    closeSheet();
    if (section !== "shorts") {
      ui.shortImmersive = false;
      ui.shortContext = null;
    } else if (!Object.hasOwn(changes, "shortContext")) {
      ui.shortContext = null;
      ui.shortImmersive = false;
    }
    Object.assign(ui, { section, search: "" }, changes);
    syncRoute();
    render(false);
    haptic();
  }
  function syncRoute() {
    const url = new URL(win.location.href);
    url.search = "";
    withLanguage(url);
    if (
      ui.section === "space" ||
      (ui.section === "chat" && h.currentSpace() && h.chatKind() !== "direct")
    ) {
      url.searchParams.set("space", ui.space);
      if (ui.section === "chat") {
        url.searchParams.set("room", ui.chat);
        if (ui.topic && ui.topic !== "general")
          url.searchParams.set("topic", ui.topic);
      } else url.searchParams.set("tab", ui.spaceTab);
    } else if (ui.section === "profile" && ui.guest) {
      url.searchParams.set("profile", ui.profile);
      url.searchParams.set("tab", ui.tab);
    } else {
      url.searchParams.set(
        "view",
        ui.section === "chat" ? "chats" : ui.section,
      );
      if (ui.section === "chats" && ui.chatTab === "spaces")
        url.searchParams.set("tab", "spaces");
      if (ui.section === "home" && ui.homeTab !== "overview")
        url.searchParams.set("tab", ui.homeTab);
      if (ui.section === "profile" && ui.tab !== "wall")
        url.searchParams.set("tab", ui.tab);
      if (ui.section === "tool") {
        url.searchParams.set("id", ui.toolId || h.toolRoute().toolId);
        url.searchParams.set("kind", ui.toolKind || h.toolRoute().toolKind);
      }
      if (ui.section === "shorts") {
        if (ui.shortImmersive) url.searchParams.set("focus", "1");
        if (ui.shortContext) url.searchParams.set("short", ui.shortContext);
      }
    }
    if (ui.section === "settings")
      url.searchParams.set("identity", ui.settingsRole);
    if (
      ui.section === "profile" &&
      !ui.guest &&
      h.profileRoleId() !== "personal"
    )
      url.searchParams.set("identity", h.profileRoleId());
    if (ui.section === "profile" && ui.profilePreview)
      url.searchParams.set("preview", "1");
    if (ui.section === "profile" && ui.guest && ui.profilePair)
      url.searchParams.set("related", ui.profilePair);
    if (ui.section === "chat" && !h.currentSpace())
      url.searchParams.set("chat", ui.chat);
    if (ui.section === "discussion")
      url.searchParams.set("post", ui.discussionPost);
    if (ui.section === "following")
      url.searchParams.set("target", ui.followingSpace);
    if (ui.section === "assistant") {
      url.searchParams.set("id", ui.assistantId);
      url.searchParams.set("context", ui.assistantContext);
      url.searchParams.set("target", ui.assistantTarget);
      url.searchParams.set("page", ui.assistantPage);
    }
    if (ui.section === "gifts") {
      url.searchParams.set("context", ui.giftContext);
      url.searchParams.set("target", ui.giftTarget);
      url.searchParams.set("page", ui.giftPage);
      if (ui.giftId) url.searchParams.set("id", ui.giftId);
      if (ui.giftGuest) url.searchParams.set("guest", "1");
    }
    const route = appRoute();
    if (
      win.location.href === url.href &&
      JSON.stringify(win.history.state?.route) === JSON.stringify(route)
    )
      win.history.replaceState({ app: true, route }, "", url);
    else win.history.pushState({ app: true, route }, "", url);
  }
  const routeKeys = [
    "settingsRole",
    "profilePreview",
    "profilePair",
    "discussionPost",
    "chatTab",
    "shortContext",
    "section",
    "profile",
    "guest",
    "tab",
    "space",
    "spaceTab",
    "chat",
    "topic",
    "focusMessage",
    "previous",
    "homeTab",
    "shortActive",
    "shortImmersive",
    "toolId",
    "toolKind",
    "toolOrigin",
    "toolsMine",
    "assistantId",
    "assistantContext",
    "assistantTarget",
    "assistantPage",
    "giftContext",
    "giftTarget",
    "giftPage",
    "giftId",
    "giftGuest",
    "followingSpace",
  ];
  function appRoute() {
    return Object.fromEntries(routeKeys.map((key) => [key, ui[key]]));
  }
  function homeRoute() {
    return {
      ...appRoute(),
      section: "home",
      homeTab: "overview",
      shortImmersive: false,
      space: null,
      chat: null,
      guest: false,
    };
  }
  function installNavigationRoot() {
    const route = appRoute(),
      url = win.location.href,
      home = new URL(win.location.href);
    home.search = "?view=home";
    withLanguage(home);
    win.history.replaceState(
      { app: true, root: true, route: homeRoute() },
      "",
      home,
    );
    win.history.pushState({ app: true, route }, "", url);
  }
  function appBack() {
    if (
      ui.section === "cocoon" &&
      !overlays.childElementCount &&
      h.backCocoon()
    )
      return;
    if (overlays.childElementCount) {
      closeSheet();
      return;
    }
    if (ui.section === "home" && ui.homeTab === "tools") {
      go("home");
      return;
    }
    if (
      ui.section === "home" &&
      ui.homeTab === "overview" &&
      !ui.shortImmersive
    ) {
      win.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    win.history.back();
  }
  function restoreHistory(event) {
    closeSheet();
    if (event.state?.shortPreview) {
      Object.assign(ui, event.state.route, {
        section: "shorts",
        shortImmersive: false,
      });
      render(false);
      return;
    }
    Object.assign(ui, event.state?.route || homeRoute());
    if (event.state?.root || !event.state?.app) {
      const url = new URL(win.location.href);
      url.search = "?view=home";
      withLanguage(url);
      Object.assign(ui, homeRoute());
      win.history.pushState({ app: true, route: appRoute() }, "", url);
    }
    render(false);
  }

  win.addEventListener("popstate", restoreHistory);
  return {
    go,
    syncRoute,
    appRoute,
    homeRoute,
    installNavigationRoot,
    appBack,
    destroy() {
      win.removeEventListener("popstate", restoreHistory);
    },
  };
}
