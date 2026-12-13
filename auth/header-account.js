(() => {
  "use strict";

  const mount = document.querySelector(".account-actions");
  const config = window.LOGOSTIK_SUPABASE_CONFIG || {};
  const key = config.publishableKey || config.anonKey || "";
  if (!mount || !config.url || !key || !window.supabase) return;

  let client;
  try {
    client = window.supabase.createClient(config.url, key);
  } catch (error) {
    console.warn("LOGOStik header auth could not initialize:", error);
    return;
  }

  const escapeHtml = value => String(value == null ? "" : value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
  const homeBase = (() => {
    const path = window.location.pathname || "/";
    return window.location.hostname === "teymorium.github.io" && path.startsWith("/Logos/") ? "/Logos/" : "/";
  })();
  const accountUrl = path => homeBase + path.replace(/^\/+/, "").replace(/\/?$/, "/");
  let profile = null;
  let avatarUrl = "";
  let activeUser = null;
  let isSuperAdmin = false;
  let menuOpen = false;

  const closeMenu = () => {
    menuOpen = false;
    const menu = mount.querySelector(".account-profile-menu");
    const trigger = mount.querySelector(".account-avatar-trigger");
    if (menu) menu.hidden = true;
    if (trigger) trigger.setAttribute("aria-expanded", "false");
  };

  const renderSignedOut = () => {
    closeMenu();
    mount.innerHTML =
      '<a class="account-login" href="' + escapeHtml(accountUrl("login")) + '">ورود</a>' +
      '<a class="account-register" href="' + escapeHtml(accountUrl("register")) + '">ثبت‌نام</a>';
    mount.setAttribute("aria-label", "ورود و ثبت‌نام");
  };

  const renderSignedIn = () => {
    const displayName = profile && (profile.display_name || [profile.first_name, profile.last_name].filter(Boolean).join(" ")) ||
      (activeUser && activeUser.user_metadata && (activeUser.user_metadata.full_name || activeUser.user_metadata.name)) ||
      (activeUser && activeUser.email) || "حساب من";
    const username = profile && profile.username ? "@" + profile.username : "";
    const initial = Array.from(String(displayName).trim())[0] || "م";
    const avatar = avatarUrl
      ? '<img class="account-avatar-image" src="' + escapeHtml(avatarUrl) + '" alt="" referrerpolicy="no-referrer">'
      : '<span class="account-avatar-initial" aria-hidden="true">' + escapeHtml(initial) + '</span>';

    mount.innerHTML =
      '<div class="account-profile-wrap">' +
        '<button class="account-avatar-trigger" type="button" aria-label="باز کردن منوی پروفایل" aria-expanded="false" aria-haspopup="menu">' +
          avatar + '<span class="account-avatar-caret" aria-hidden="true">⌄</span>' +
        '</button>' +
        '<div class="account-profile-menu" role="menu" hidden>' +
          '<div class="account-profile-summary">' +
            '<strong>' + escapeHtml(displayName) + '</strong>' +
            (username ? '<span dir="ltr">' + escapeHtml(username) + '</span>' : '<span dir="ltr">' + escapeHtml(activeUser.email || "") + '</span>') +
          '</div>' +
          '<a role="menuitem" href="' + escapeHtml(accountUrl("account")) + '">حساب کاربری</a>' +
          '<a role="menuitem" href="' + escapeHtml(accountUrl("account/profile")) + '">پروفایل من</a>' +
          (isSuperAdmin ? '<a role="menuitem" class="account-admin-link" href="' + escapeHtml(accountUrl("account/admin")) + '">مدیریت کاربران</a>' : '') +
          '<button role="menuitem" type="button" data-header-signout>خروج از حساب</button>' +
        '</div>' +
      '</div>';
    mount.setAttribute("aria-label", "پروفایل کاربر");
  };

  const loadProfile = async user => {
    if (!user || !client) return;
    const [profileResult, roleResult] = await Promise.all([
      client.from("profiles").select("username,display_name,first_name,last_name,avatar_path").eq("user_id", user.id).maybeSingle(),
      client.from("user_roles").select("role,status").eq("user_id", user.id)
    ]);
    if (activeUser && activeUser.id !== user.id) return;
    profile = profileResult.error ? null : profileResult.data;
    isSuperAdmin = !roleResult.error && (roleResult.data || []).some(row => row.role === "super_admin" && row.status === "active");
    avatarUrl = "";
    if (profile && profile.avatar_path) {
      try {
        const signed = await client.storage.from("avatars").createSignedUrl(profile.avatar_path, 300);
        if (!signed.error && signed.data) avatarUrl = signed.data.signedUrl || "";
      } catch (_) {}
    }
    if (activeUser && activeUser.id === user.id) renderSignedIn();
  };

  const applySession = async session => {
    const user = session && session.user ? session.user : null;
    if (!user) {
      activeUser = null;
      profile = null;
      avatarUrl = "";
      isSuperAdmin = false;
      renderSignedOut();
      return;
    }
    if (activeUser && activeUser.id === user.id && profile) {
      renderSignedIn();
      return;
    }
    activeUser = user;
    profile = null;
    avatarUrl = "";
    isSuperAdmin = false;
    renderSignedIn();
    try {
      await loadProfile(user);
    } catch (error) {
      console.warn("LOGOStik profile summary could not be loaded:", error);
      renderSignedIn();
    }
  };

  mount.addEventListener("click", async event => {
    const trigger = event.target.closest(".account-avatar-trigger");
    if (trigger) {
      menuOpen = !menuOpen;
      const menu = mount.querySelector(".account-profile-menu");
      if (menu) menu.hidden = !menuOpen;
      trigger.setAttribute("aria-expanded", String(menuOpen));
      return;
    }
    if (event.target.closest("[data-header-signout]")) {
      const button = event.target.closest("[data-header-signout]");
      button.disabled = true;
      const result = await client.auth.signOut({ scope: "local" });
      if (result.error) {
        button.disabled = false;
        button.textContent = "خروج ناموفق بود؛ دوباره تلاش کن";
      }
      return;
    }
  });

  document.addEventListener("click", event => {
    if (menuOpen && !mount.contains(event.target)) closeMenu();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeMenu();
  });

  client.auth.onAuthStateChange((_event, session) => {
    Promise.resolve().then(() => applySession(session));
  });
  client.auth.getSession().then(({ data, error }) => {
    if (!error) applySession(data.session || null);
  }).catch(error => console.warn("LOGOStik session could not be checked:", error));
})();