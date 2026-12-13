(() => {
  "use strict";

  try { document.documentElement.dataset.theme = localStorage.getItem("logos-theme") === "light" ? "light" : "dark"; } catch (_) { document.documentElement.dataset.theme = "dark"; }
  const BASE = window.LOGOSTIK_BASE_PATH || "/";
  const ROUTES = new Set([
    "login", "register", "forgot-password", "reset-password", "verify-email",
    "onboarding", "account", "account/profile", "account/security",
    "account/roles", "account/settings", "account/admin", "auth/callback"
  ]);
  const root = document.getElementById("auth-app");
  const config = window.LOGOSTIK_SUPABASE_CONFIG || {};
  const publicKey = config.publishableKey || config.anonKey || "";
  const siteUrl = String(config.siteUrl || (window.location.origin + BASE)).replace(/\/?$/, "/");
  const state = {
    client: null, user: null, session: null, profile: null, roles: [], avatarUrl: null,
    loading: true, dbError: "", notice: null, busy: false, returnTo: "",
    step: 0, draft: {}, systems: [], grades: [], lastEmail: "",
    adminAccounts: null, adminLoading: false, adminError: ""
  };

  const esc = value => String(value == null ? "" : value).replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[ch]);
  const fa = value => new Intl.NumberFormat("fa-IR").format(Number(value) || 0);
  const routeNow = () => {
    let path = window.location.pathname || "/";
    if (path.indexOf(BASE) === 0) path = path.slice(BASE.length);
    path = path.replace(/^\/+|\/+$/g, "");
    return path || "home";
  };
  const urlFor = path => {
    const parts = String(path || "").split("?");
    const clean = parts[0].split("/").filter(Boolean).join("/");
    const target = new URL(!clean || clean === "home" ? BASE : BASE + clean + "/", window.location.origin);
    if (parts[1]) target.search = parts[1];
    return target.href;
  };
  const navigate = (path, replace) => {
    if (String(path).split("?")[0] === "home") { window.location.assign(BASE); return; }
    const target = urlFor(path);
    if (replace) history.replaceState({}, "", target);
    else history.pushState({}, "", target);
    state.notice = null;
    render();
  };
  const isConfigured = () => !!(state.client && config.url && publicKey);
  const notice = (message, kind) => {
    state.notice = { message, kind: kind || "info" };
    const box = root.querySelector(".auth-notice");
    if (box) {
      box.className = "auth-notice " + (kind || "info");
      box.textContent = message;
      box.hidden = false;
    }
  };
  const noticeHtml = () => state.notice
    ? '<div class="auth-notice ' + esc(state.notice.kind) + '">' + esc(state.notice.message) + '</div>'
    : '<div class="auth-notice" hidden></div>';
  const backendBanner = () => {
    if (isConfigured()) return "";
    const sdkMissing = Boolean(config.url && publicKey && !window.supabase);
    const title = sdkMissing ? "کتابخانهٔ احراز هویت بارگذاری نشد." : "اتصال احراز هویت هنوز پیکربندی نشده است.";
    const detail = sdkMissing ? "اتصال شبکه یا بارگذاری CDN را بررسی کن." : "پیکربندی عمومی Supabase در خروجی استقرار موجود نیست. پس از اجرای ساخت و انتشار Pages دوباره تلاش کن.";
    return '<div class="setup-banner"><strong>' + title + '</strong><span>' + detail + '</span><a href="' + esc(urlFor("login")) + '">بازگشت به ورود</a></div>';
  };
  const frame = (title, subtitle, body, footer) => {
    root.innerHTML =
      '<div class="auth-shell"><header class="auth-brand"><a href="' + esc(BASE) + '" class="brand-mark" aria-label="بازگشت به LOGOStik"><span class="brand-symbol">L</span><span><b>LOGOStik</b><small>THINK · CREATE · BUILD</small></span></a><a class="site-return" href="' + esc(BASE) + '">بازگشت به سایت <span>←</span></a></header>' +
      '<section class="auth-card"><div class="auth-card-heading"><span class="eyebrow">LOGOSTIK IDENTITY</span><h1>' + esc(title) + '</h1><p>' + esc(subtitle) + '</p></div>' +
      backendBanner() + noticeHtml() + body + (footer || "") + '</section>' +
      '<footer class="auth-footer"><span>هویت یکپارچهٔ اکوسیستم LOGOStik</span><span>حریم خصوصی · امنیت · یادگیری</span></footer></div>';
  };
  const field = (label, name, type, value, attrs) =>
    '<label class="field"><span>' + esc(label) + '</span><input name="' + esc(name) + '" type="' + esc(type || "text") +
    '" value="' + esc(value || "") + '" ' + (attrs || "") + '></label>';
  const submitButton = (label, disabled) =>
    '<button class="primary-button" type="submit" ' + ((state.busy || disabled || !isConfigured()) ? "disabled" : "") + '>' +
    (state.busy ? '<span class="button-spinner"></span> در حال انجام…' : esc(label)) + '</button>';
  const googleButton = () =>
    '<button class="google-button" type="button" data-action="google" ' + ((!isConfigured() || state.busy) ? "disabled" : "") +
    '><span class="google-g">G</span> ادامه با حساب Google</button>';
  const footerLinks = items => '<div class="auth-links">' + items.map(item =>
    '<a href="' + esc(urlFor(item[1])) + '" data-route="' + esc(item[1]) + '">' + esc(item[0]) + '</a>'
  ).join("") + '</div>';

  function mapError(error, fallback) {
    const code = String(error && (error.code || error.name) || "").toLowerCase();
    const message = String(error && error.message || "").toLowerCase();
    if (code.includes("invalid_credentials") || message.includes("invalid login credentials")) return "ایمیل یا رمز عبور درست نیست.";
    if (code.includes("email_not_confirmed") || message.includes("email not confirmed")) return "ابتدا ایمیل خود را تأیید کنید.";
    if (code.includes("weak_password") || message.includes("password should")) return "رمز عبور با حداقل الزامات امنیتی مطابقت ندارد.";
    if (code.includes("user_already_exists") || message.includes("already registered")) return "در صورت وجود حساب، راهنمای ادامهٔ ورود به ایمیل شما ارسال می‌شود.";
    if (code.includes("user_not_found")) return "اطلاعات ورود معتبر نیست.";
    if (code.includes("username_taken")) return "این نام کاربری قبلاً انتخاب شده است.";
    if (code.includes("username_invalid")) return "نام کاربری معتبر نیست.";
    if (code.includes("23505")) return "این اطلاعات قبلاً ثبت شده‌اند؛ مقدار دیگری انتخاب کنید.";
    if (code.includes("42501") || code.includes("permission_denied")) return "برای این عملیات دسترسی لازم وجود ندارد.";
    if (message.includes("failed to fetch") || message.includes("network")) return "اتصال شبکه برقرار نیست. اینترنت را بررسی و دوباره تلاش کنید.";
    if (message.includes("redirect") || message.includes("provider")) return "اتصال Google کامل نشد. تنظیمات OAuth را بررسی کنید.";
    return fallback || "در انجام عملیات خطایی رخ داد. دوباره تلاش کنید.";
  }

  async function refreshAccount() {
    if (!isConfigured()) {
      state.loading = false;
      render();
      return;
    }
    state.loading = true;
    render();
    try {
      const sessionResult = await state.client.auth.getSession();
      if (sessionResult.error) throw sessionResult.error;
      state.session = sessionResult.data.session || null;
      if (!state.session) {
        state.user = null;
        state.profile = null;
        state.roles = [];
        state.dbError = "";
      } else {
        const userResult = await state.client.auth.getUser();
        if (userResult.error) throw userResult.error;
        state.user = userResult.data.user || null;
        if (state.user) {
          const profileResult = await state.client.from("profiles")
            .select("user_id,user_id_public,username,display_name,first_name,last_name,avatar_path,country_code,language_code,timezone,onboarding_status,primary_role,created_at,updated_at")
            .eq("user_id", state.user.id).maybeSingle();
          if (profileResult.error) throw profileResult.error;
          state.profile = profileResult.data || null;
          state.avatarUrl = null;
          if (state.profile && state.profile.avatar_path) {
            try {
              const avatarResult = await state.client.storage.from("avatars").createSignedUrl(state.profile.avatar_path, 300);
              if (!avatarResult.error && avatarResult.data) state.avatarUrl = avatarResult.data.signedUrl || null;
            } catch (_) {
              state.avatarUrl = null;
            }
          }
          if (state.profile) {
            const rolesResult = await state.client.from("user_roles")
              .select("role,is_primary,status,created_at").eq("user_id", state.user.id);
            if (rolesResult.error) throw rolesResult.error;
            state.roles = rolesResult.data || [];
          } else {
            state.roles = [];
          }
          state.dbError = "";
        } else {
          state.profile = null;
          state.roles = [];
        }
      }
    } catch (error) {
      state.dbError = mapError(error, "دریافت وضعیت حساب انجام نشد. لطفاً دوباره تلاش کنید.");
    } finally {
      state.loading = false;
      render();
    }
  }

  function goAfterAuth() {
    if (state.user && state.user.email && !state.user.email_confirmed_at) navigate("verify-email" + (state.returnTo ? "?next=" + encodeURIComponent(state.returnTo) : ""), true);
    else if (!state.profile) navigate("onboarding" + (state.returnTo ? "?next=" + encodeURIComponent(state.returnTo) : ""), true);
    else { const destination = state.returnTo || "account"; state.returnTo = ""; navigate(destination, true); }
  }

  function renderLogin() {
    frame("به LOGOStik خوش آمدی", "برای ورود به همهٔ فضاهای اکوسیستم، از حساب مرکزی خودت استفاده کن.",
      '<form id="loginForm" class="auth-form">' +
      field("ایمیل", "email", "email", state.lastEmail, 'autocomplete="email" required maxlength="254"') +
      field("رمز عبور", "password", "password", "", 'autocomplete="current-password" required minlength="10"') +
      '<div class="form-between"><label class="check-line"><input type="checkbox" data-password-toggle="password"> نمایش رمز عبور</label><a href="' + esc(urlFor("forgot-password")) + '">رمز را فراموش کرده‌ام</a></div>' +
      submitButton("ورود به حساب") + '</form><div class="separator"><span>یا</span></div>' + googleButton(),
      footerLinks([["حساب نداری؟ ثبت‌نام کن", "register"]]));
  }

  function renderRegister() {
    frame("ساخت حساب LOGOStik", "یک حساب مرکزی بساز تا بتوانی از تمام محصولات با یک هویت استفاده کنی.",
      '<form id="registerForm" class="auth-form">' +
      field("ایمیل", "email", "email", state.lastEmail, 'autocomplete="email" required maxlength="254"') +
      field("رمز عبور", "password", "password", "", 'autocomplete="new-password" required minlength="10"') +
      '<p class="field-hint">حداقل ۱۰ نویسه؛ ترکیبی از حروف و عدد انتخاب کن.</p>' +
      field("تکرار رمز عبور", "confirm_password", "password", "", 'autocomplete="new-password" required minlength="10"') +
      '<label class="check-line"><input type="checkbox" name="privacy" required> قوانین استفاده و حریم خصوصی LOGOStik را می‌پذیرم.</label>' +
      submitButton("ایجاد حساب") + '</form><div class="separator"><span>یا</span></div>' + googleButton() +
      '<p class="privacy-note">رمز عبور توسط سرویس امن احراز هویت مدیریت می‌شود و در پروفایل LOGOStik ذخیره نمی‌شود.</p>',
      footerLinks([["قبلاً حساب ساخته‌ای؟ وارد شو", "login"]]));
  }

  function renderForgot() {
    frame("بازیابی رمز عبور", "نشانی ایمیل حساب را وارد کن تا لینک امن بازنشانی برایت ارسال شود.",
      '<form id="forgotForm" class="auth-form">' + field("ایمیل حساب", "email", "email", state.lastEmail, 'autocomplete="email" required maxlength="254"') +
      submitButton("ارسال لینک بازیابی") + '</form>',
      footerLinks([["بازگشت به ورود", "login"]]));
  }

  function renderReset() {
    frame("انتخاب رمز عبور جدید", "رمز تازه‌ای انتخاب کن که قبلاً در حساب دیگری استفاده نکرده‌ای.",
      '<form id="resetForm" class="auth-form">' +
      field("رمز عبور جدید", "password", "password", "", 'autocomplete="new-password" required minlength="10"') +
      field("تکرار رمز عبور جدید", "confirm_password", "password", "", 'autocomplete="new-password" required minlength="10"') +
      submitButton("ذخیرهٔ رمز جدید") + '</form><p class="field-hint">این فرم فقط پس از بازشدن لینک معتبر بازیابی قابل‌استفاده است.</p>',
      footerLinks([["بازگشت به ورود", "login"]]));
  }

  function renderVerify() {
    const email = (state.user && state.user.email) || state.lastEmail || "";
    frame("تأیید نشانی ایمیل", "برای فعال‌شدن حساب، صندوق ورودی ایمیلت را بررسی و پیوند تأیید را باز کن.",
      '<div class="verify-panel"><div class="verify-icon">✉</div><p>پیوند تأیید به نشانی زیر ارسال شده است:</p><strong dir="ltr">' + esc(email || "ایمیل ثبت‌شده") + '</strong>' +
      '<form id="resendForm" class="auth-form">' + field("ایمیل برای ارسال مجدد", "email", "email", email, 'autocomplete="email" required maxlength="254"') +
      submitButton("ارسال دوبارهٔ ایمیل تأیید") + '</form><button class="text-button" type="button" data-action="check-session">بررسی وضعیت تأیید</button></div>',
      footerLinks([["بازگشت به ورود", "login"]]));
  }

  const roleNames = {
    student: "دانش‌آموز", teacher: "معلم", university_student: "دانشجو",
    parent: "والدین", other: "سایر کاربران", admin: "مدیر",
    verified_teacher: "مدرس تأییدشده", content_creator: "تولیدکنندهٔ محتوا",
    organization: "سازمان", super_admin: "مدیرکل سیستم"
  };
  const statusNames = { active: "فعال", pending: "در انتظار بررسی", suspended: "معلق", revoked: "غیرفعال" };
  const isSuperAdmin = () => state.roles.some(item => item.role === "super_admin" && item.status === "active");

  async function loadAdminAccounts() {
    if (!isSuperAdmin() || state.adminLoading) return;
    state.adminLoading = true;
    state.adminError = "";
    renderAdminAccounts();
    try {
      const result = await state.client.rpc("admin_list_accounts");
      if (result.error) throw result.error;
      state.adminAccounts = Array.isArray(result.data) ? result.data : [];
    } catch (error) {
      state.adminError = mapError(error, "دریافت فهرست حساب‌ها انجام نشد.");
    } finally {
      state.adminLoading = false;
      renderAdminAccounts();
    }
  }

  function renderAdminAccounts() {
    if (!isSuperAdmin()) {
      frame("دسترسی مجاز نیست", "این بخش فقط برای مدیرکل فعال است.", '<p class="empty-note">حساب شما مجوز مشاهدهٔ فهرست کاربران را ندارد.</p>',
        footerLinks([["بازگشت به حساب", "account"]]));
      return;
    }
    if (state.adminAccounts === null && !state.adminLoading && !state.adminError) {
      loadAdminAccounts();
    }
    const rows = (state.adminAccounts || []).map(account => {
      const roles = Array.isArray(account.roles) ? account.roles : [];
      const roleText = roles.map(role => (roleNames[role.role] || role.role) + " · " + (statusNames[role.status] || role.status)).join("، ") || "بدون نقش";
      const display = account.display_name || account.username || "بدون پروفایل";
      return '<article class="admin-account-row"><div class="admin-account-main"><strong>' + esc(display) + '</strong><span dir="ltr">' + esc(account.email || "ایمیل ثبت نشده") + '</span><small dir="ltr">' + esc(account.username ? "@" + account.username : account.user_id) + '</small></div><div class="admin-account-meta"><span>' + esc(roleText) + '</span><small>' + esc(account.onboarding_status === "complete" ? "پروفایل تکمیل‌شده" : "پروفایل تکمیل‌نشده") + '</small></div></article>';
    }).join("");
    frame("مدیریت حساب‌های کاربران", "نمای کلی حساب‌های ثبت‌شده در LOGOStik. این بخش در حال حاضر فقط برای مشاهده است.",
      (state.adminLoading ? '<div class="auth-loading-inline"><span class="auth-spinner"></span><p>در حال دریافت حساب‌ها…</p></div>' : '') +
      (state.adminError ? '<div class="auth-notice error">' + esc(state.adminError) + '</div><button class="secondary-button" type="button" data-action="reload-admin-accounts">تلاش دوباره</button>' : '') +
      (state.adminAccounts ? '<div class="admin-summary"><strong>' + fa(state.adminAccounts.length) + '</strong><span>حساب ثبت‌شده</span></div><div class="admin-account-list">' + (rows || '<p class="empty-note">هنوز حسابی ثبت نشده است.</p>') + '</div>' : '') +
      '<button class="secondary-button full-width" type="button" data-action="reload-admin-accounts" ' + (state.adminLoading ? 'disabled' : '') + '>به‌روزرسانی فهرست</button>',
      footerLinks([["بازگشت به حساب من", "account"]]));
  }

  function renderOnboarding() {
    const names = ["اطلاعات پایه", "نوع حساب", "نام کاربری", "پروفایل تخصصی", "تصویر", "مرور نهایی"];
    const step = Math.max(0, Math.min(5, state.step));
    const progress = names.map((name, i) =>
      '<div class="progress-step ' + (i === step ? "current" : (i < step ? "done" : "")) + '"><span>' + (i < step ? "✓" : fa(i + 1)) + '</span><small>' + esc(name) + '</small></div>'
    ).join("");
    let body = "";
    if (step === 0) {
      body = field("نام", "first_name", "text", state.draft.first_name, 'required maxlength="60" autocomplete="given-name"') +
        field("نام خانوادگی", "last_name", "text", state.draft.last_name, 'required maxlength="60" autocomplete="family-name"') +
        field("نام نمایشی", "display_name", "text", state.draft.display_name, 'maxlength="80" placeholder="نامی که دیگران می‌بینند"') +
        field("کشور محل زندگی یا تحصیل (کد دوحرفی)", "country_code", "text", state.draft.country_code, 'maxlength="2" minlength="2" pattern="[A-Za-z]{2}" placeholder="DE" required') +
        '<label class="field"><span>زبان</span><select name="language_code"><option value="fa" ' + (state.draft.language_code === "fa" ? "selected" : "") + '>فارسی</option><option value="en" ' + (state.draft.language_code === "en" ? "selected" : "") + '>English</option><option value="de" ' + (state.draft.language_code === "de" ? "selected" : "") + '>Deutsch</option><option value="tr" ' + (state.draft.language_code === "tr" ? "selected" : "") + '>Türkçe</option></select></label>' +
        field("منطقهٔ زمانی", "timezone", "text", state.draft.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone, 'maxlength="80" placeholder="Europe/Berlin"') +
        '<label class="check-line check-terms"><input type="checkbox" name="terms_accepted" ' + (state.draft.terms_accepted ? "checked" : "") + ' required> قوانین استفاده و سیاست حریم خصوصی را می‌پذیرم.</label>';
    } else if (step === 1) {
      const choices = [
        ["student", "دانش‌آموز", "برای یادگیری مدرسه‌ای و پیگیری پایهٔ تحصیلی"],
        ["teacher", "معلم", "برای ساخت مسیر آموزشی و تدریس"],
        ["university_student", "دانشجو", "برای ثبت دانشگاه و رشته"],
        ["parent", "والدین", "برای ارتباط رضایت‌محور با حساب فرزند"],
        ["other", "سایر کاربران", "برای استفادهٔ عمومی از اکوسیستم"]
      ];
      body = '<div class="role-options">' + choices.map(item =>
        '<label class="role-option ' + (state.draft.role === item[0] ? "selected" : "") + '"><input type="radio" name="role" value="' + item[0] + '" ' + (state.draft.role === item[0] ? "checked" : "") + ' required><span><b>' + item[1] + '</b><small>' + item[2] + '</small></span></label>'
      ).join("") + '</div>';
    } else if (step === 2) {
      body = field("نام کاربری دلخواه", "username", "text", state.draft.username, 'required minlength="3" maxlength="24" pattern="[A-Za-z0-9][A-Za-z0-9._]{2,23}" autocapitalize="none" autocomplete="username" placeholder="ali.teacher"') +
        '<p class="field-hint">۳ تا ۲۴ نویسه؛ حروف انگلیسی، عدد، نقطه و زیرخط. یکتایی نهایی در دیتابیس بررسی می‌شود.</p>' +
        '<button class="secondary-button" type="button" data-action="check-username" ' + (!isConfigured() ? "disabled" : "") + '>بررسی آزادبودن نام کاربری</button>';
    } else if (step === 3) {
      body = renderRoleFields();
    } else if (step === 4) {
      body = '<div class="avatar-uploader"><div class="avatar-preview">' + (state.draft.avatarPreview ? '<img src="' + esc(state.draft.avatarPreview) + '" alt="پیش‌نمایش تصویر">' : '<span>' + esc((state.draft.first_name || "L").slice(0, 1)) + '</span>') + '</div>' +
        '<label class="field"><span>تصویر پروفایل (اختیاری)</span><input type="file" name="avatar" accept="image/png,image/jpeg,image/webp"></label><p class="field-hint">PNG، JPG یا WebP؛ حداکثر ۲ مگابایت. می‌توانی بعداً هم تصویر اضافه کنی.</p></div>';
    } else {
      body = '<div class="review-list">' +
        reviewRow("نام", (state.draft.first_name || "") + " " + (state.draft.last_name || "")) +
        reviewRow("نام نمایشی", state.draft.display_name || state.draft.first_name || "") +
        reviewRow("کشور", state.draft.country_code || "") +
        reviewRow("نوع حساب", roleNames[state.draft.role] || "") +
        reviewRow("نام کاربری", state.draft.username || "") +
        reviewRow("اطلاعات تخصصی", roleSummary()) +
        reviewRow("تصویر", state.draft.avatarFile ? "تصویر انتخاب شده" : "آواتار پیش‌فرض") +
        '</div><p class="privacy-note">شناسهٔ عمومی کاربر هنگام ثبت نهایی در دیتابیس ایجاد می‌شود و از مرورگر قابل‌تعیین نیست.</p>';
    }
    const nav = '<div class="step-actions">' +
      (step > 0 ? '<button class="secondary-button" type="button" data-action="step-back">مرحلهٔ قبل</button>' : '<span></span>') +
      (step < 5 ? '<button class="primary-button" type="button" data-action="step-next" ' + (state.busy ? "disabled" : "") + '>ادامه</button>' :
        '<button class="primary-button" type="button" data-action="finish-onboarding" ' + ((!isConfigured() || state.busy) ? "disabled" : "") + '>تکمیل و ساخت هویت</button>') +
      '</div>';
    frame("ساخت هویت اختصاصی", "اطلاعات پایه را ثبت کن و فضای مناسب خودت را در LOGOStik بساز.",
      '<div class="onboarding-progress">' + progress + '</div><form id="onboardStepForm" class="auth-form">' + body + '</form>' + nav,
      '<p class="field-hint centered">اطلاعات بین مراحل در پیش‌نویس خصوصی حسابت ذخیره می‌شود؛ تا ثبت نهایی، پروفایل کامل محسوب نمی‌شود.</p>');
  }

  function renderRoleFields() {
    const role = state.draft.role || "other";
    const p = state.draft.role_profile || {};
    if (role === "student") {
      const systems = state.systems.map(x => '<option value="' + esc(x.id) + '" ' + (p.education_system_id === x.id ? "selected" : "") + '>' + esc(x.name) + '</option>').join("");
      const grades = state.grades.map(x => '<option value="' + esc(x.id) + '" ' + (p.grade_id === x.id ? "selected" : "") + '>' + esc(x.name) + '</option>').join("");
      return field("کشور محل تحصیل (کد دوحرفی)", "country_code", "text", p.country_code || state.draft.country_code, 'maxlength="2" minlength="2" pattern="[A-Za-z]{2}" required') +
        '<label class="field"><span>نظام آموزشی</span><select name="education_system_id"><option value="">انتخاب نظام آموزشی</option>' + systems + '</select></label>' +
        '<label class="field"><span>پایهٔ تحصیلی</span><select name="grade_id"><option value="">انتخاب پایه</option>' + grades + '</select></label>' +
        field("رشتهٔ تحصیلی (اختیاری)", "field_of_study", "text", p.field_of_study, 'maxlength="120"') +
        field("نام مدرسه (اختیاری)", "school_name", "text", p.school_name, 'maxlength="120"') +
        field("سال تحصیلی (اختیاری)", "academic_year", "text", p.academic_year, 'maxlength="30" placeholder="2026–2027"') +
        '<p class="field-hint">فهرست نظام‌ها و پایه‌ها از جدول آموزشی دریافت می‌شود. در صورت خالی‌بودن فهرست، ابتدا کاتالوگ کشور در دیتابیس باید تکمیل شود.</p>';
    }
    if (role === "teacher") {
      return field("تخصص اصلی", "specialization", "text", p.specialization, 'required maxlength="120" placeholder="مثلاً ریاضی"') +
        field("درس‌های قابل‌تدریس (با ویرگول جدا کن)", "teaching_subjects", "text", p.teaching_subjects, 'required maxlength="400" placeholder="ریاضی، فیزیک، شیمی"') +
        field("مقاطع یا پایه‌های تدریس", "teaching_levels", "text", p.teaching_levels, 'maxlength="300" placeholder="متوسطهٔ اول، متوسطهٔ دوم"') +
        field("سابقهٔ تدریس به سال", "years_of_experience", "number", p.years_of_experience, 'min="0" max="60" step="1"') +
        '<label class="field"><span>معرفی کوتاه و روش تدریس</span><textarea name="bio" rows="4" maxlength="1200">' + esc(p.bio || "") + '</textarea></label>' +
        field("لینک نمونه‌کار (اختیاری)", "portfolio_url", "url", p.portfolio_url, 'maxlength="300" placeholder="https://..."') +
        '<p class="field-hint">نقش معلم پس از ثبت، «در انتظار بررسی» خواهد بود و به‌معنای تأیید صلاحیت نیست.</p>';
    }
    if (role === "university_student") {
      return field("نام دانشگاه", "university_name", "text", p.university_name, 'required maxlength="180"') +
        field("مقطع تحصیلی", "degree_level", "text", p.degree_level, 'required maxlength="80" placeholder="کارشناسی، کارشناسی ارشد…"') +
        field("رشته", "field_of_study", "text", p.field_of_study, 'required maxlength="120"') +
        field("گرایش (اختیاری)", "major", "text", p.major, 'maxlength="120"') +
        field("سال تحصیلی (اختیاری)", "academic_year", "text", p.academic_year, 'maxlength="30"');
    }
    if (role === "parent") {
      return '<label class="field"><span>روش ترجیحی اطلاع‌رسانی</span><select name="contact_preference"><option value="email">ایمیل</option><option value="in_app">اعلان داخل برنامه</option><option value="none">فعلاً هیچ‌کدام</option></select></label>' +
        '<p class="privacy-note">اتصال حساب فرزند بعداً با تأیید هر دو طرف و امکان لغو انجام می‌شود.</p>';
    }
    return field("حوزه‌های علاقه (با ویرگول جدا کن)", "interests", "text", p.interests, 'maxlength="300" placeholder="علوم، فناوری، هنر"') +
      '<label class="field"><span>معرفی کوتاه (اختیاری)</span><textarea name="bio" rows="4" maxlength="800">' + esc(p.bio || "") + '</textarea></label>';
  }

  const reviewRow = (label, value) =>
    '<div class="review-row"><span>' + esc(label) + '</span><b>' + esc(value || "ثبت نشده") + '</b></div>';
  function roleSummary() {
    const p = state.draft.role_profile || {};
    if (state.draft.role === "student") return [p.country_code, p.field_of_study, p.school_name].filter(Boolean).join(" · ") || "جزئیات پایه";
    if (state.draft.role === "teacher") return [p.specialization, p.teaching_subjects].filter(Boolean).join(" · ") || "جزئیات تدریس";
    if (state.draft.role === "university_student") return [p.university_name, p.degree_level, p.field_of_study].filter(Boolean).join(" · ");
    if (state.draft.role === "parent") return "والدین";
    return p.interests || "پروفایل عمومی";
  }

  function renderAccount() {
    const profile = state.profile || {};
    const roleCards = state.roles.map(item =>
      '<div class="role-chip"><span>' + esc(roleNames[item.role] || item.role) + '</span><small class="' + (item.status === "active" ? "status-active" : "status-pending") + '">' + esc(statusNames[item.status] || item.status) + '</small></div>'
    ).join("") || '<p class="empty-note">هنوز نقشی ثبت نشده است.</p>';
    const primary = roleNames[profile.primary_role] || "کاربر LOGOStik";
    frame("حساب کاربری من", "مرکز هویت و دسترسی تو در اکوسیستم LOGOStik.",
      '<div class="account-hero"><div class="avatar-large">' + (state.avatarUrl ? '<img src="' + esc(state.avatarUrl) + '" alt="تصویر پروفایل">' : esc((profile.display_name || profile.first_name || "L").slice(0, 1))) + '</div><div><h2>' + esc(profile.display_name || ((profile.first_name || "") + " " + (profile.last_name || ""))) + '</h2><p dir="ltr">@' + esc(profile.username) + '</p><small>' + esc(primary) + '</small></div></div>' +
      '<div class="identity-grid"><div><span>شناسهٔ LOGOStik</span><b dir="ltr">' + esc(profile.user_id_public) + '</b></div><div><span>وضعیت پروفایل</span><b>تکمیل‌شده</b></div><div><span>ایمیل</span><b dir="ltr">' + esc(state.user && state.user.email) + '</b></div></div>' +
      '<section class="account-section"><div class="section-title"><h3>نقش‌های حساب</h3><a href="' + esc(urlFor("account/roles")) + '">مدیریت نقش‌ها</a></div><div class="role-chips">' + roleCards + '</div></section>' +
      '<section class="account-section"><h3>محصولات LOGOStik</h3><div class="product-links"><a href="' + esc(BASE + "products/academy/") + '"><b>Academy</b><small>فضای یادگیری و آموزش</small></a><a href="' + esc(BASE + "products/planner/") + '"><b>Planner</b><small>برنامه‌ریزی شخصی</small></a></div><p class="field-hint">اتصال داده‌های هر محصول به هویت مرکزی در مرحلهٔ یکپارچه‌سازی اختصاصی همان محصول انجام می‌شود.</p></section>' +
      '<nav class="account-nav"><a href="' + esc(urlFor("account/profile")) + '">پروفایل <span>←</span></a><a href="' + esc(urlFor("account/security")) + '">امنیت حساب <span>←</span></a><a href="' + esc(urlFor("account/roles")) + '">نقش‌ها <span>←</span></a><a href="' + esc(urlFor("account/settings")) + '">تنظیمات <span>←</span></a>' + (isSuperAdmin() ? '<a class="admin-nav-link" href="' + esc(urlFor("account/admin")) + '">مدیریت کاربران <span>←</span></a>' : '') + '</nav>' +
      '<button class="secondary-button full-width" type="button" data-action="signout">خروج از این دستگاه</button>',
      footerLinks([["بازگشت به سایت LOGOStik", "home"]]));
  }

  function renderProfile() {
    const p = state.profile || {};
    frame("پروفایل من", "اطلاعات عمومی حسابت را ویرایش کن. شناسهٔ عمومی و نقش‌ها قابل‌ویرایش نیستند.",
      '<form id="profileForm" class="auth-form">' +
      field("نام", "first_name", "text", p.first_name, 'required maxlength="60"') +
      field("نام خانوادگی", "last_name", "text", p.last_name, 'required maxlength="60"') +
      field("نام نمایشی", "display_name", "text", p.display_name, 'maxlength="80"') +
      field("نام کاربری", "username", "text", p.username, 'required minlength="3" maxlength="24" pattern="[A-Za-z0-9][A-Za-z0-9._]{2,23}"') +
      field("کشور (کد دوحرفی)", "country_code", "text", p.country_code, 'maxlength="2" minlength="2" pattern="[A-Za-z]{2}"') +
      '<label class="field"><span>زبان</span><select name="language_code"><option value="fa" ' + (p.language_code === "fa" ? "selected" : "") + '>فارسی</option><option value="en" ' + (p.language_code === "en" ? "selected" : "") + '>English</option><option value="de" ' + (p.language_code === "de" ? "selected" : "") + '>Deutsch</option></select></label>' +
      field("منطقهٔ زمانی", "timezone", "text", p.timezone, 'maxlength="80"') +
      submitButton("ذخیرهٔ تغییرات") + '</form><div class="identity-grid compact"><div><span>User ID</span><b dir="ltr">' + esc(p.user_id_public) + '</b></div><div><span>ایمیل ورود</span><b dir="ltr">' + esc(state.user && state.user.email) + '</b></div></div>',
      footerLinks([["بازگشت به حساب", "account"]]));
  }

  function renderSecurity() {
    const identities = (state.user && state.user.identities) || [];
    const identityHtml = identities.length ? identities.map(item =>
      '<div class="identity-row"><b>' + esc(item.provider || "provider") + '</b><span dir="ltr">' + esc((item.identity_data && item.identity_data.email) || state.user.email || "") + '</span></div>'
    ).join("") : '<p class="empty-note">روش ورود متصل در دسترس نیست.</p>';
    frame("امنیت حساب", "روش‌های ورود، رمز عبور و نشست‌های خود را مدیریت کن.",
      '<section class="account-section"><div class="section-title"><h3>وضعیت ایمیل</h3><span class="' + (state.user && state.user.email_confirmed_at ? "status-active" : "status-pending") + '">' +
      (state.user && state.user.email_confirmed_at ? "تأیید شده" : "تأیید نشده") + '</span></div>' +
      (state.user && !state.user.email_confirmed_at ? '<button class="secondary-button" type="button" data-action="resend-email">ارسال دوبارهٔ ایمیل تأیید</button>' : '') + '</section>' +
      '<section class="account-section"><div class="section-title"><h3>روش‌های ورود متصل</h3><button class="text-button" type="button" data-action="link-google">اتصال Google</button></div>' + identityHtml +
      '<p class="field-hint">اتصال دستی هویت Google نیازمند فعال‌سازی قابلیت Manual Identity Linking در Supabase است. اتصال فقط با تأیید OAuth انجام می‌شود.</p></section>' +
      '<section class="account-section"><h3>تغییر رمز عبور</h3><form id="passwordForm" class="auth-form">' +
      field("رمز عبور جدید", "password", "password", "", 'required minlength="10" autocomplete="new-password"') +
      field("تکرار رمز عبور", "confirm_password", "password", "", 'required minlength="10" autocomplete="new-password"') +
      submitButton("به‌روزرسانی رمز عبور") + '</form></section>' +
      '<section class="account-section danger-zone"><h3>نشست‌ها و حذف حساب</h3><button class="secondary-button" type="button" data-action="signout-global">خروج از تمام دستگاه‌ها</button><p class="field-hint">حذف حساب نیازمند Edge Function امن، تأیید مجدد مالکیت و پیکربندی سمت سرور است؛ تا زمان نصب آن، عملیات حذف در این صفحه فعال نیست.</p></section>',
      footerLinks([["بازگشت به حساب", "account"]]));
  }

  function renderRoles() {
    const rolesHtml = state.roles.map(item =>
      '<div class="role-item"><div><b>' + esc(roleNames[item.role] || item.role) + '</b><small>' + esc(statusNames[item.status] || item.status) + '</small></div>' +
      (item.status === "active" && !item.is_primary ? '<button class="text-button" type="button" data-action="set-primary" data-role="' + esc(item.role) + '">نقش اصلی شود</button>' : item.is_primary ? '<span class="primary-label">نقش اصلی</span>' : '') +
      '</div>'
    ).join("") || '<p class="empty-note">نقشی ثبت نشده است.</p>';
    frame("مدیریت نقش‌ها", "یک حساب می‌تواند در آینده چند نقش داشته باشد. نقش‌های در انتظار بررسی، دسترسی مدرس یا مدیر ایجاد نمی‌کنند.",
      '<div class="role-list">' + rolesHtml + '</div><form id="roleForm" class="auth-form"><label class="field"><span>درخواست نقش جدید</span><select name="role" required><option value="">انتخاب نقش</option><option value="student">دانش‌آموز</option><option value="teacher">معلم</option><option value="university_student">دانشجو</option><option value="parent">والدین</option><option value="other">سایر کاربران</option></select></label>' +
      submitButton("ثبت درخواست نقش") + '</form>',
      footerLinks([["بازگشت به حساب", "account"]]));
  }

  function renderSettings() {
    const currentTheme = document.documentElement.dataset.theme || "dark";
    frame("تنظیمات حساب", "ترجیحات نمایشی و زبان محیط را تنظیم کن.",
      '<form id="settingsForm" class="auth-form"><label class="field"><span>زبان رابط کاربری</span><select name="language_code"><option value="fa" ' + (state.profile.language_code === "fa" ? "selected" : "") + '>فارسی</option><option value="en" ' + (state.profile.language_code === "en" ? "selected" : "") + '>English</option><option value="de" ' + (state.profile.language_code === "de" ? "selected" : "") + '>Deutsch</option></select></label>' +
      '<label class="field"><span>پوسته</span><select name="theme"><option value="dark" ' + (currentTheme === "dark" ? "selected" : "") + '>تیره</option><option value="light" ' + (currentTheme === "light" ? "selected" : "") + '>روشن</option></select></label>' +
      submitButton("ذخیرهٔ تنظیمات") + '</form><p class="field-hint">تنظیم پوسته در مرورگر ذخیره می‌شود؛ اطلاعات امنیتی یا رمز عبور در آن ذخیره نمی‌شوند.</p>',
      footerLinks([["بازگشت به حساب", "account"]]));
  }

  function renderNotFound() {
    frame("صفحه پیدا نشد", "این مسیر در بخش حساب LOGOStik تعریف نشده است.",
      '<a class="primary-button anchor-button" href="' + esc(BASE) + '">بازگشت به صفحهٔ اصلی</a>',
      footerLinks([["ورود به حساب", "login"]]));
  }

  async function loadDraft() {
    if (!state.user || !isConfigured()) return;
    const result = await state.client.from("onboarding_drafts").select("draft_data")
      .eq("user_id", state.user.id).maybeSingle();
    if (!result.error && result.data && result.data.draft_data) {
      state.draft = result.data.draft_data;
      state.step = Number(state.draft._step || 0);
    }
    if (!state.draft.role) state.draft.role = "student";
  }

  async function loadSystems() {
    const country = String(state.draft.country_code || "").toUpperCase();
    if (!country || !isConfigured()) return;
    const result = await state.client.from("education_systems")
      .select("id,name,language_code").eq("country_code", country).eq("is_active", true).order("name");
    state.systems = result.data || [];
    if (state.draft.role_profile && state.draft.role_profile.education_system_id) await loadGrades(state.draft.role_profile.education_system_id);
  }

  async function loadGrades(systemId) {
    if (!systemId || !isConfigured()) { state.grades = []; return; }
    const result = await state.client.from("education_grades")
      .select("id,name,level,sort_order").eq("education_system_id", systemId).eq("is_active", true).order("sort_order");
    state.grades = result.data || [];
  }

  function collectForm(form) {
    const data = {};
    new FormData(form).forEach((value, key) => {
      if (key === "avatar") return;
      if (key === "terms_accepted" || key === "privacy") data[key] = true;
      else data[key] = String(value).trim();
    });
    if (form.elements.terms_accepted && !form.elements.terms_accepted.checked) data.terms_accepted = false;
    return data;
  }

  async function persistDraft() {
    if (!isConfigured() || !state.user) return;
    state.draft._step = state.step;
    const safeDraft = Object.assign({}, state.draft);
    delete safeDraft.avatarFile;
    delete safeDraft.avatarPreview;
    const result = await state.client.rpc("save_onboarding_draft", { p_data: safeDraft });
    if (result.error) notice(mapError(result.error, "ذخیرهٔ پیش‌نویس انجام نشد."), "error");
  }

  async function checkUsername() {
    const form = root.querySelector("#onboardStepForm");
    if (form) state.draft = Object.assign({}, state.draft, collectForm(form));
    const username = String(state.draft.username || "").toLowerCase();
    if (!/^[a-z0-9][a-z0-9._]{2,23}$/.test(username)) {
      notice("نام کاربری باید ۳ تا ۲۴ نویسه و با حروف یا عدد آغاز شود.", "error");
      return;
    }
    const result = await state.client.rpc("check_username_available", { p_username: username });
    if (result.error) notice(mapError(result.error, "امکان بررسی نام کاربری وجود ندارد."), "error");
    else notice(result.data ? "این نام کاربری آزاد است." : "این نام کاربری قابل‌استفاده نیست.", result.data ? "success" : "error");
  }

  async function nextStep() {
    const form = root.querySelector("#onboardStepForm");
    if (form && !form.reportValidity()) return;
    const values = form ? collectForm(form) : {};
    if (state.step === 0) {
      state.draft = Object.assign({}, state.draft, values);
      state.draft.country_code = String(state.draft.country_code || "").toUpperCase();
    } else if (state.step === 1) {
      state.draft.role = values.role || state.draft.role;
      state.draft.role_profile = {};
      await loadSystems();
    } else if (state.step === 2) {
      state.draft.username = String(values.username || "").toLowerCase();
      const check = await state.client.rpc("check_username_available", { p_username: state.draft.username });
      if (check.error) { notice(mapError(check.error), "error"); return; }
      if (!check.data) { notice("این نام کاربری آزاد نیست. نام دیگری انتخاب کن.", "error"); return; }
    } else if (state.step === 3) {
      const current = Object.assign({}, state.draft.role_profile || {}, values);
      if (state.draft.role === "teacher") {
        current.teaching_subjects = String(current.teaching_subjects || "").split(/[,،]/).map(x => x.trim()).filter(Boolean);
        current.teaching_levels = String(current.teaching_levels || "").split(/[,،]/).map(x => x.trim()).filter(Boolean);
      }
      if (state.draft.role === "other") current.interests = String(current.interests || "").split(/[,،]/).map(x => x.trim()).filter(Boolean);
      state.draft.role_profile = current;
    } else if (state.step === 4) {
      const input = form && form.elements.avatar;
      if (input && input.files && input.files[0]) {
        const file = input.files[0];
        if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) {
          notice("فایل تصویر باید PNG، JPG یا WebP و حداکثر ۲ مگابایت باشد.", "error");
          return;
        }
        state.draft.avatarFile = file;
        state.draft.avatarPreview = URL.createObjectURL(file);
      }
    }
    state.step = Math.min(5, state.step + 1);
    await persistDraft();
    renderOnboarding();
  }

  async function finishOnboarding() {
    if (!state.draft.terms_accepted) {
      notice("برای تکمیل هویت باید قوانین و حریم خصوصی را بپذیری.", "error");
      state.step = 0;
      renderOnboarding();
      return;
    }
    state.busy = true;
    renderOnboarding();
    try {
      let avatarPath = null;
      if (state.draft.avatarFile) {
        const file = state.draft.avatarFile;
        const extension = file.type === "image/png" ? "png" : (file.type === "image/webp" ? "webp" : "jpg");
        avatarPath = state.user.id + "/" + crypto.randomUUID() + "." + extension;
        const upload = await state.client.storage.from("avatars").upload(avatarPath, file, {
          upsert: false, contentType: file.type, cacheControl: "3600"
        });
        if (upload.error) throw upload.error;
      }
      const profile = {
        first_name: state.draft.first_name,
        last_name: state.draft.last_name,
        display_name: state.draft.display_name,
        username: state.draft.username,
        country_code: state.draft.country_code,
        language_code: state.draft.language_code || "fa",
        timezone: state.draft.timezone,
        terms_accepted: true,
        avatar_path: avatarPath
      };
      const roleProfile = Object.assign({}, state.draft.role_profile || {});
      if (state.draft.role === "student") roleProfile.country_code = roleProfile.country_code || state.draft.country_code;
      const result = await state.client.rpc("complete_onboarding", {
        p_profile: profile, p_role: state.draft.role, p_role_profile: roleProfile
      });
      if (result.error) throw result.error;
      state.profile = result.data && result.data.profile ? result.data.profile : null;
      await refreshAccount();
      notice("هویت LOGOStik با موفقیت ساخته شد.", "success");
      const destination = state.returnTo || "account";
      state.returnTo = "";
      navigate(destination, true);
    } catch (error) {
      notice(mapError(error, "تکمیل هویت انجام نشد. اطلاعات پیش‌نویس باقی مانده است."), "error");
    } finally {
      state.busy = false;
      render();
    }
  }

  async function saveProfile(form) {
    const values = collectForm(form);
    const result = await state.client.rpc("update_my_profile", { p_profile: values });
    if (result.error) throw result.error;
    await refreshAccount();
    notice("پروفایل با موفقیت به‌روزرسانی شد.", "success");
    renderProfile();
  }

  async function submitForm(form) {
    if (!form.reportValidity()) return;
    if (!isConfigured()) { notice("ابتدا اتصال Supabase پیکربندی شود.", "error"); return; }
    const data = collectForm(form);
    state.busy = true;
    render();
    try {
      if (form.id === "loginForm") {
        state.lastEmail = data.email;
        const result = await state.client.auth.signInWithPassword({ email: data.email, password: data.password });
        if (result.error) throw result.error;
        await refreshAccount();
        goAfterAuth();
      } else if (form.id === "registerForm") {
        if (data.password !== data.confirm_password) throw new Error("password_mismatch");
        if (data.password.length < 10) throw new Error("weak_password");
        state.lastEmail = data.email;
        const result = await state.client.auth.signUp({
          email: data.email, password: data.password,
          options: { emailRedirectTo: urlFor("verify-email" + (state.returnTo ? "?next=" + encodeURIComponent(state.returnTo) : "")) }
        });
        if (result.error) throw result.error;
        if (result.data.session) {
          await refreshAccount();
          goAfterAuth();
        } else if (result.data.user && Array.isArray(result.data.user.identities) && result.data.user.identities.length === 0) {
          navigate("login", true);
          notice("برای این ایمیل از قبل حساب وجود دارد. وارد حساب شو یا از گزینهٔ فراموشی رمز عبور استفاده کن؛ ثبت‌نام دوباره ایمیل تأیید نمی‌فرستد.", "info");
        } else {
          navigate("verify-email", true);
          notice("اگر ثبت‌نام قابل‌تکمیل باشد، پیوند تأیید به ایمیل ارسال می‌شود.", "success");
        }
      } else if (form.id === "forgotForm") {
        state.lastEmail = data.email;
        const result = await state.client.auth.resetPasswordForEmail(data.email, {
          redirectTo: urlFor("reset-password")
        });
        if (result.error) throw result.error;
        notice("اگر حسابی با این نشانی وجود داشته باشد، راهنمای بازیابی ارسال می‌شود.", "success");
      } else if (form.id === "resetForm") {
        if (data.password !== data.confirm_password) throw new Error("password_mismatch");
        const result = await state.client.auth.updateUser({ password: data.password });
        if (result.error) throw result.error;
        notice("رمز عبور با موفقیت تغییر کرد.", "success");
        navigate("account/security", true);
      } else if (form.id === "resendForm") {
        state.lastEmail = data.email;
        const result = await state.client.auth.resend({ type: "signup", email: data.email, options: { emailRedirectTo: urlFor("verify-email") } });
        if (result.error) throw result.error;
        notice("در صورت نیاز، ایمیل تأیید دوباره ارسال شد.", "success");
      } else if (form.id === "profileForm") {
        await saveProfile(form);
      } else if (form.id === "passwordForm") {
        if (data.password !== data.confirm_password) throw new Error("password_mismatch");
        const result = await state.client.auth.updateUser({ password: data.password });
        if (result.error) throw result.error;
        notice("رمز عبور تغییر کرد.", "success");
        renderSecurity();
      } else if (form.id === "roleForm") {
        const result = await state.client.rpc("request_role", { p_role: data.role, p_profile: {} });
        if (result.error) throw result.error;
        await refreshAccount();
        notice("درخواست نقش ثبت شد.", "success");
        renderRoles();
      } else if (form.id === "settingsForm") {
        const result = await state.client.rpc("update_my_profile", { p_profile: { language_code: data.language_code } });
        if (result.error) throw result.error;
        document.documentElement.dataset.theme = data.theme;
        try { localStorage.setItem("logos-theme", data.theme); } catch (_) {}
        await refreshAccount();
        notice("تنظیمات ذخیره شد.", "success");
        renderSettings();
      }
    } catch (error) {
      if (String(error && error.message) === "password_mismatch") notice("تکرار رمز عبور با مقدار اول یکسان نیست.", "error");
      else notice(mapError(error), "error");
    } finally {
      state.busy = false;
      if (root.querySelector("form")) {
        const current = routeNow();
        if (current === "login") renderLogin();
        else if (current === "register") renderRegister();
        else if (current === "forgot-password") renderForgot();
        else if (current === "reset-password") renderReset();
        else if (current === "verify-email") renderVerify();
        else if (current === "account/profile") renderProfile();
        else if (current === "account/security") renderSecurity();
        else if (current === "account/roles") renderRoles();
        else if (current === "account/settings") renderSettings();
      }
    }
  }

  async function handleGoogle() {
    if (!isConfigured()) return;
    state.busy = true;
    renderLogin();
    try {
      const result = await state.client.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: new URL("auth/callback/" + (state.returnTo ? "?next=" + encodeURIComponent(state.returnTo) : ""), siteUrl).href }
      });
      if (result.error) throw result.error;
    } catch (error) {
      state.busy = false;
      renderLogin();
      notice(mapError(error, "اتصال Google انجام نشد."), "error");
    }
  }

  async function start() {
    if (window.supabase && typeof window.supabase.createClient === "function" && config.url && publicKey) {
      try {
        state.client = window.supabase.createClient(config.url, publicKey, {
          auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" }
        });
        state.client.auth.onAuthStateChange((event, session) => {
          state.session = session || null;
          if (event === "SIGNED_OUT") {
            state.user = null; state.profile = null; state.roles = [];
          }
          if (event === "PASSWORD_RECOVERY") navigate("reset-password", true);
          setTimeout(() => refreshAccount(), 0);
        });
      } catch (_) {
        state.dbError = "تنظیمات Supabase معتبر نیست.";
      }
    }
    await refreshAccount();
    const route = routeNow();
    const requestedNext = new URLSearchParams(window.location.search).get("next");
    if (requestedNext && ((ROUTES.has(requestedNext) && requestedNext.indexOf("account") === 0) || requestedNext === "products/academy" || requestedNext === "products/planner")) state.returnTo = requestedNext;
    if (route === "home") navigate("login", true);
    else if (route === "auth/callback") {
      if (state.user) goAfterAuth();
      else renderLogin();
    } else if (state.user && state.user.email && !state.user.email_confirmed_at && route !== "verify-email") {
      navigate("verify-email", true);
    } else if (state.user && !state.profile && route.indexOf("account") === 0) {
      state.step = 0;
      await loadDraft();
      navigate("onboarding", true);
    } else if (state.user && state.profile && route === "onboarding") {
      const destination = state.returnTo || "account"; state.returnTo = ""; navigate(destination, true);
    } else if (!state.user && route.indexOf("account") === 0) {
      state.returnTo = route;
      navigate("login?next=" + encodeURIComponent(route), true);
    } else if (!state.user && route === "onboarding") {
      navigate("login", true);
    } else if (state.user && (route === "login" || route === "register")) {
      goAfterAuth();
    } else if (!ROUTES.has(route)) renderNotFound();
    else render();
  }

  function render() {
    const route = routeNow();
    if (state.loading) {
      root.innerHTML = '<div class="auth-loading"><span class="auth-spinner"></span><p>در حال بررسی نشست و وضعیت حساب…</p></div>';
      return;
    }
    if (state.dbError && state.user) {
      frame("اتصال حساب کامل نیست", "سرویس حساب نتوانست اطلاعات پروفایل را دریافت کند.",
        '<div class="auth-notice error">' + esc(state.dbError) + '</div><button class="primary-button" type="button" data-action="retry">تلاش دوباره</button>',
        footerLinks([["خروج از حساب", "login"]]));
      return;
    }
    const privateRoute = route === "onboarding" || route.indexOf("account") === 0;
    if (privateRoute && !state.user) { renderLogin(); return; }
    if (state.user && state.user.email && !state.user.email_confirmed_at && route !== "verify-email") { renderVerify(); return; }
    if (state.user && !state.profile && route.indexOf("account") === 0) { renderOnboarding(); return; }
    if (state.user && state.profile && route === "onboarding") { renderAccount(); return; }
    if (route === "login") renderLogin();
    else if (route === "register") renderRegister();
    else if (route === "forgot-password") renderForgot();
    else if (route === "reset-password") renderReset();
    else if (route === "verify-email") renderVerify();
    else if (route === "onboarding") renderOnboarding();
    else if (route === "account") renderAccount();
    else if (route === "account/profile") renderProfile();
    else if (route === "account/security") renderSecurity();
    else if (route === "account/roles") renderRoles();
    else if (route === "account/settings") renderSettings();
    else if (route === "account/admin") renderAdminAccounts();
    else if (route === "auth/callback") renderLogin();
    else renderNotFound();
  }

  root.addEventListener("submit", event => {
    if (event.target && event.target.matches("form")) {
      event.preventDefault();
      submitForm(event.target);
    }
  });
  root.addEventListener("click", async event => {
    const routeLink = event.target.closest("[data-route]");
    if (routeLink) { event.preventDefault(); navigate(routeLink.dataset.route); return; }
    const action = event.target.closest("[data-action]");
    if (!action) return;
    if (action.dataset.action === "google") { await handleGoogle(); return; }
    if (action.dataset.action === "check-username") { await checkUsername(); return; }
    if (action.dataset.action === "step-next") { await nextStep(); return; }
    if (action.dataset.action === "step-back") {
      const form = root.querySelector("#onboardStepForm");
      if (form) state.draft = Object.assign({}, state.draft, collectForm(form));
      state.step = Math.max(0, state.step - 1);
      await persistDraft(); renderOnboarding(); return;
    }
    if (action.dataset.action === "finish-onboarding") { await finishOnboarding(); return; }
    if (action.dataset.action === "check-session") { await refreshAccount(); if (state.user && state.user.email_confirmed_at) goAfterAuth(); else renderVerify(); return; }
    if (action.dataset.action === "retry") { await refreshAccount(); return; }
    if (action.dataset.action === "reload-admin-accounts") {
      state.adminAccounts = null;
      state.adminError = "";
      await loadAdminAccounts();
      return;
    }
    if (action.dataset.action === "signout") {
      const result = await state.client.auth.signOut({ scope: "local" });
      if (result.error) notice(mapError(result.error), "error");
      else navigate("login", true);
      return;
    }
    if (action.dataset.action === "signout-global") {
      if (window.confirm("خروج از تمام دستگاه‌ها انجام شود؟")) {
        const result = await state.client.auth.signOut({ scope: "global" });
        if (result.error) notice(mapError(result.error), "error");
        else navigate("login", true);
      }
      return;
    }
    if (action.dataset.action === "resend-email") {
      if (state.user && state.user.email) {
        const result = await state.client.auth.resend({ type: "signup", email: state.user.email, options: { emailRedirectTo: urlFor("verify-email") } });
        notice(result.error ? mapError(result.error) : "در صورت امکان، ایمیل تأیید دوباره ارسال شد.", result.error ? "error" : "success");
      }
      return;
    }
    if (action.dataset.action === "link-google") {
      const result = await state.client.auth.linkIdentity({ provider: "google", options: { redirectTo: urlFor("account/security") } });
      if (result.error) notice(mapError(result.error, "اتصال Google کامل نشد؛ قابلیت Manual Linking را در Supabase بررسی کن."), "error");
      return;
    }
    if (action.dataset.action === "set-primary") {
      const result = await state.client.rpc("set_primary_role", { p_role: action.dataset.role });
      if (result.error) notice(mapError(result.error), "error");
      else { await refreshAccount(); renderRoles(); notice("نقش اصلی تغییر کرد.", "success"); }
    }
  });
  root.addEventListener("change", async event => {
    const input = event.target;
    if (input.matches("[data-password-toggle]")) {
      const target = root.querySelector('[name="' + input.dataset.passwordToggle + '"]');
      if (target) target.type = input.checked ? "text" : "password";
      return;
    }
    if (routeNow() === "onboarding" && input.name === "education_system_id") {
      const form = root.querySelector("#onboardStepForm");
      if (form) state.draft.role_profile = Object.assign({}, state.draft.role_profile || {}, collectForm(form));
      state.draft.role_profile.education_system_id = input.value;
      state.draft.role_profile.grade_id = "";
      await loadGrades(input.value);
      renderOnboarding();
      return;
    }
    if (routeNow() === "onboarding" && input.name === "country_code") {
      const form = root.querySelector("#onboardStepForm");
      if (form) state.draft = Object.assign({}, state.draft, collectForm(form));
      state.draft.country_code = input.value.toUpperCase();
      if (state.draft.role_profile) {
        state.draft.role_profile.education_system_id = "";
        state.draft.role_profile.grade_id = "";
      }
      await loadSystems();
      await persistDraft();
    }
    if (routeNow() === "onboarding" && input.name === "avatar" && input.files && input.files[0]) {
      const file = input.files[0];
      if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) {
        notice("فرمت تصویر مجاز نیست یا حجم فایل بیش از ۲ مگابایت است.", "error");
        input.value = "";
      } else {
        if (state.draft.avatarPreview) URL.revokeObjectURL(state.draft.avatarPreview);
        state.draft.avatarFile = file;
        state.draft.avatarPreview = URL.createObjectURL(file);
        const preview = root.querySelector(".avatar-preview");
        if (preview) preview.innerHTML = '<img src="' + esc(state.draft.avatarPreview) + '" alt="پیش‌نمایش تصویر پروفایل">';
      }
    }
  });
  window.addEventListener("popstate", () => { state.notice = null; render(); });

  start();
})();