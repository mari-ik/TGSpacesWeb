import { i18nText } from "./i18n.js?v=233";
import {
  canViewProfile,
  mainProfileLinkVisible,
  receivedPresentation,
  presentedContact,
} from "./profile-model.js?v=233";

export function createProfileIdentity({ getState: state, ui, visitor }) {
  const roles = () => [
    {
      id: "personal",
      label: i18nText("Основной"),
      title: i18nText("Основной профиль"),
      icon: "user",
      color: "purple",
      profile: state().profile,
    },
    ...state()
      .roles.filter((r) => !r.demoHidden)
      .map((r) => {
        const demo = {
          astra: [
            i18nText("Лина О."),
            "assets/lina-production-designer.webp",
            "assets/avatar-anna.jpg",
          ],
          north: ["Lina Orlova", "assets/avatar-sofia.jpg"],
          creator: [
            "Lina",
            "assets/lina-book-club.webp",
            "assets/avatar-eva.jpg",
          ],
        }[r.id];
        return {
          ...r,
          title: r.profile.occupation,
          profile: {
            ...r.profile,
            ...(demo &&
            !r.presentationEdited &&
            [i18nText("Лина Орлова"), state().profile.name].includes(
              r.profile.name,
            )
              ? { name: demo[0] }
              : {}),
            ...(demo &&
            !r.avatarEdited &&
            (!r.profile.avatar ||
              [
                state().profile.avatar,
                "assets/avatar-lina.jpg",
                demo[2],
              ].includes(r.profile.avatar))
              ? { avatar: demo[1] }
              : {}),
          },
        };
      }),
  ];
  const activeRole = () =>
    roles().find((r) => r.id === state().settings.activeRole) || roles()[0];
  const activeProfile = () => activeRole().profile;
  const profileView = (roleId = activeRole().id) =>
    roleId === "personal" ? state().profile.id : "sub:" + roleId;
  const profileRoleId = () => {
    if (ui.profile.startsWith("sub:")) return ui.profile.slice(4);
    const contact = state().contacts.find((p) => p.id === ui.profile);
    return contact?.roleId || "personal";
  };
  function lookupPerson(id, roleId = "personal") {
    if (id?.startsWith("hub:")) {
      const space = state().spaces.find((s) => s.id === id.slice(4));
      return {
        name: space?.name || i18nText("Команда пространства"),
        avatar: space?.hub?.cover,
      };
    }
    if (id?.startsWith("sub:"))
      return (
        roles().find((r) => r.id === id.slice(4))?.profile || {
          name: i18nText("Профиль недоступен"),
        }
      );
    if (id === state().profile.id)
      return roles().find((r) => r.id === roleId)?.profile || state().profile;
    const contact = state().contacts.find((p) => p.id === id);
    if (contact)
      return id === "artem" && !contact.presentation && !contact.profileRef
        ? { ...visitor, ...contact }
        : presentedContact(contact);
    return id === "artem" ? visitor : state().profile;
  }
  const person = () => lookupPerson(ui.profile);
  const ownAuthor = (id) =>
    id === state().profile.id ||
    (id?.startsWith("sub:") && state().roles.some((r) => r.id === id.slice(4)));
  const owner = () => ui.profile === state().profile.id && !ui.guest;
  const roleLabel = (id) =>
    roles().find((r) => r.id === (id || "personal"))?.label ||
    i18nText("Личный");
  const profileSettings = () =>
    ui.profile === state().profile.id
      ? state().settings
      : ui.profile.startsWith("sub:")
        ? roles().find((r) => r.id === profileRoleId())?.profile.preferences ||
          {}
        : presentedContact(state().contacts.find((p) => p.id === ui.profile))
            ?.privacy || {
            showCareer: true,
            showSpaces: true,
            publicProfile: true,
          };
  const visibleSetting = (key) => profileSettings()[key] !== false;
  const ownsViewedProfile = () => ownAuthor(ui.profile) && !ui.guest;
  const identityRole = () =>
    ui.section === "settings"
      ? ui.settingsRole
      : ownAuthor(ui.profile)
        ? profileRoleId()
        : "personal";
  const identities = () =>
    roles().map((r) => ({
      id: profileView(r.id),
      roleId: r.id,
      kind: r.id === "personal" ? "main" : "subprofile",
      profile: r.profile,
    }));
  const selectedIdentity = () =>
    identities().find((p) => p.roleId === identityRole()) || identities()[0];
  const identityPreferences = (id) =>
    id === "personal"
      ? state().settings
      : state().roles.find((r) => r.id === id)?.profile.preferences || {};
  const identityContexts = () => roles().map((r) => r.id);
  function relatedProfile() {
    if (ui.profile.startsWith("sub:") && ownAuthor(ui.profile)) {
      const allowed =
        ownsViewedProfile() ||
        mainProfileLinkVisible(
          profileSettings(),
          state().settings,
          null,
          identityContexts(),
        );
      return {
        id: state().profile.id,
        profile: allowed ? state().profile : null,
        main: true,
        allowed,
      };
    }
    if (
      ui.guest &&
      ui.profile === state().profile.id &&
      ui.profilePair?.startsWith("sub:")
    ) {
      const role = roles().find((r) => profileView(r.id) === ui.profilePair),
        prefs = role?.profile.preferences || {};
      if (
        role &&
        canViewProfile(prefs, null, identityContexts()) &&
        mainProfileLinkVisible(
          prefs,
          state().settings,
          null,
          identityContexts(),
        )
      )
        return {
          id: ui.profilePair,
          profile: role.profile,
          main: false,
          allowed: true,
        };
    }
    if (
      receivedPresentation(state().contacts.find((c) => c.id === ui.profile))
        .kind === "subprofile"
    )
      return { profile: null, main: true, allowed: false };
    return null;
  }
  return {
    roles,
    activeRole,
    activeProfile,
    profileView,
    profileRoleId,
    lookupPerson,
    person,
    ownAuthor,
    owner,
    roleLabel,
    profileSettings,
    visibleSetting,
    ownsViewedProfile,
    identityRole,
    identities,
    selectedIdentity,
    identityPreferences,
    identityContexts,
    relatedProfile,
  };
}
