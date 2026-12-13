(() => {
  "use strict";

  const mount = document.querySelector(".account-actions");
  const config = window.LOGOSTIK_SUPABASE_CONFIG || {};
  const key = config.publishableKey || config.anonKey || "";
  if (!mount || !config.url || !key || !window.supabase) return;

  let client;
  try { client = window.supabase.createClient(config.url, key); }
  catch (error) { console.warn("LOGOStik header auth could not initialize:", error); return; }

  const escapeHtml = value => String(value == null ? "" : value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
  const homeBase = (() => {
    const path = window.location.pathname || "/";
    return window.location.hostname === "teymorium.github.io" && path.startsWith("/Logos/") ? "/Logos/" : "/";
  })();
  const accountUrl = path => homeBase + path.replace(/^\/+/, "").replace(/\/?$/, "/");
  const icons = {
    user: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.4"/><path d="M5.5 20c.5-3.2 2.8-5 6.5-5s6 1.8 6.5 5"/></svg>',
    grid: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/></svg>',
    shield: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 19 6v5.2c0 4.3-2.8 7.8-7 9.8-4.2-2-7-5.5-7-9.8V6l7-3Z"/><path d="m9 12 2 2 4-4"/></svg>',
    logout: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20H10"/><path d="M14 8l4 4-4 4M8 12h10"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
  };

  let profile = null;
  let avatarUrl = "";
  let activeUser = null;
  let isSuperAdmin = false;
  let menuOpen = false;

  const closeMenu = () => {
    menuOpen = false;
    const menu = mount.querySelector(".account-profile-menu");
    const trigger = mount.querySelector(".account-avatar-trigger");
    if (menu) { menu.classList.remove("is-open"); menu.hidden = true; }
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
    const metadata = activeUser && activeUser.user_metadata || {};
    const displayName = profile && (profile.display_name || [profile.first_name, profile.last_name].filter(Boolean).join(" ")) ||
      metadata.full_name || metadata.name || (activeUser && activeUser.email) || "حساب من";
    const username = profile && profile.username ? "@" + profile.username : "";
    const email = activeUser && activeUser.email || "";
    const initial = Array.from(String(displayName).trim())[0] || "م";
    const imageUrl = avatarUrl || metadata.avatar_url || metadata.picture || "";
    const avatar = imageUrl
      ? '<img class="account-avatar-image" src="' + escapeHtml(imageUrl) + '" alt="" referrerpolicy="no-referrer">'
      : '<span class="account-avatar-initial" aria-hidden="true">' + escapeHtml(initial) + '</span>';

    mount.innerHTML =
      '<div class="account-profile-wrap">' +
        '<button class="account-avatar-trigger" type="button" aria-label="باز کردن پنل حساب کاربری" aria-expanded="false" aria-haspopup="menu">' +
          '<span class="account-avatar-ring">' + avatar + '</span>' +
          '<span class="account-trigger-copy"><strong>حساب من</strong><small>' + escapeHtml(displayName) + '</small></span>' +
          '<span class="account-avatar-caret" aria-hidden="true">⌄</span>' +
          '<span class="account-online-dot" aria-hidden="true"></span>' +
        '</button>' +
        '<section class="account-profile-menu" role="menu" aria-label="پنل حساب کاربری" hidden>' +
          '<div class="account-menu-head">' +
            '<div class="account-menu-orbit" aria-hidden="true"></div>' +
            '<div class="account-menu-user">' +
              '<span class="account-menu-avatar">' + avatar + '</span>' +
              '<div class="account-menu-identity"><strong>' + escapeHtml(displayName) + '</strong>' +
                '<span dir="ltr">' + escapeHtml(username || email) + '</span></div>' +
              (isSuperAdmin ? '<span class="account-role-chip"><span></span>مدیر کل</span>' : '<span class="account-role-chip account-role-member"><span></span>عضو LOGOStik</span>') +
            '</div>' +
            '<div class="account-menu-footnote"><span class="account-live-mark"></span> حساب شما فعال است <span>LOGOSTIK IDENTITY</span></div>' +
          '</div>' +
          '<div class="account-menu-section-label">فضای شخصی</div>' +
          '<a role="menuitem" class="account-menu-item" href="' + escapeHtml(accountUrl("account")) + '">' +
            '<span class="account-menu-icon">' + icons.grid + '</span><span><strong>نمای کلی حساب</strong><small>داشبورد و فعالیت‌های شما</small></span>' + icons.arrow +
          '</a>' +
          '<a role="menuitem" class="account-menu-item" href="' + escapeHtml(accountUrl("account/profile")) + '">' +
            '<span class="account-menu-icon">' + icons.user + '</span><span><strong>پروفایل من</strong><small>اطلاعات و مشخصات شخصی</small></span>' + icons.arrow +
          '</a>' +
          (isSuperAdmin ? '<a role="menuitem" class="account-menu-item account-menu-admin" href="' + escapeHtml(accountUrl("account/admin")) + '">' +
            '<span class="account-menu-icon">' + icons.shield + '</span><span><strong>مرکز مدیریت</strong><small>مدیریت کاربران و دسترسی‌ها</small></span>' + icons.arrow +
          '</a>' : '') +
          '<div class="account-menu-divider"></div>' +
          '<button role="menuitem" type="button" class="account-menu-signout" data-header-signout>' +
            '<span class="account-menu-icon">' + icons.logout + '</span><span><strong>خروج از حساب</strong><small>خروج امن از این دستگاه</small></span>' +
          '</button>' +
        '</section>' +
      '</div>';
    mount.setAttribute("aria-label", "پنل حساب کاربری");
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
      activeUser = null; profile = null; avatarUrl = ""; isSuperAdmin = false;
      renderSignedOut(); return;
    }
    if (activeUser && activeUser.id === user.id && profile) { renderSignedIn(); return; }
    activeUser = user; profile = null; avatarUrl = ""; isSuperAdmin = false;
    renderSignedIn();
    try { await loadProfile(user); }
    catch (error) { console.warn("LOGOStik profile summary could not be loaded:", error); renderSignedIn(); }
  };

  mount.addEventListener("click", async event => {
    const trigger = event.target.closest(".account-avatar-trigger");
    if (trigger) {
      menuOpen = !menuOpen;
      const menu = mount.querySelector(".account-profile-menu");
      if (menu) {
        if (menuOpen) { menu.hidden = false; requestAnimationFrame(() => menu.classList.add("is-open")); }
        else { menu.classList.remove("is-open"); menu.hidden = true; }
      }
      trigger.setAttribute("aria-expanded", String(menuOpen));
      return;
    }
    if (event.target.closest("[data-header-signout]")) {
      const button = event.target.closest("[data-header-signout]");
      button.disabled = true;
      const result = await client.auth.signOut({ scope: "local" });
      if (result.error) {
        button.disabled = false;
        button.querySelector("strong").textContent = "خروج انجام نشد؛ دوباره تلاش کن";
      }
    }
  });

  document.addEventListener("click", event => { if (menuOpen && !mount.contains(event.target)) closeMenu(); });
  document.addEventListener("keydown", event => { if (event.key === "Escape") closeMenu(); });
  client.auth.onAuthStateChange((_event, session) => { Promise.resolve().then(() => applySession(session)); });
  client.auth.getSession().then(({ data, error }) => { if (!error) applySession(data.session || null); })
    .catch(error => console.warn("LOGOStik session could not be checked:", error));
})();