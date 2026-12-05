(() => {
  "use strict";
  const script = document.currentScript;
  const product = script && script.dataset.product;
  const entry = script && script.dataset.entry;
  const config = window.LOGOSTIK_SUPABASE_CONFIG || {};
  const publicKey = config.publishableKey || config.anonKey || "";
  const path = window.location.pathname || "/";
  const base = window.location.hostname === "teymorium.github.io" && path.indexOf("/Logos/") === 0 ? "/Logos/" : "/";
  const productPath = path.indexOf(base) === 0 ? path.slice(base.length).replace(/^\/+|\/+$/g, "") : "";
  const storageKey = product === "academy" ? "logos-academy-v1" : "logostik.planner.v1";
  const showGate = message => {
    document.body.insertAdjacentHTML("beforeend",
      '<div id="logostik-identity-gate" role="status"><div><b>LOGOStik ID</b><p>' + message +
      '</p><span>در حال آماده‌سازی فضای شخصی…</span></div></div>');
    const style = document.createElement("style");
    style.textContent = "#logostik-identity-gate{position:fixed;inset:0;z-index:99999;display:grid;place-items:center;background:#080b14;color:#f1f4fa;font-family:Tahoma,sans-serif;text-align:center;padding:24px}#logostik-identity-gate>div{max-width:420px;padding:32px;border:1px solid #35445e;border-radius:20px;background:#101829}#logostik-identity-gate b{font-size:20px;color:#f2b84b}#logostik-identity-gate p{line-height:2}#logostik-identity-gate span{color:#9eabc0;font-size:12px}";
    document.head.appendChild(style);
  };
  showGate("در حال بررسی حساب و همگام‌سازی اطلاعات…");
  const redirect = route => {
    const next = encodeURIComponent(productPath || ("products/" + product));
    window.location.replace(base + route + (route.indexOf("?") >= 0 ? "&" : "?") + "next=" + next);
  };
  const parseLocal = () => {
    try { return JSON.parse(localStorage.getItem(storageKey) || "null"); } catch (_) { return null; }
  };
  const loadEntry = account => {
    window.LOGOSTIK_ACCOUNT = account;
    window.LOGOSTIK_PRODUCT_BRIDGE_READY = true;
    if (product === "academy") {
      const current = parseLocal() || { version: 1, role: "student", enrolled: [], completed: [], notes: {}, quizResults: [], customCourses: [] };
      current.role = account.activeRole === "teacher" ? "teacher" : "student";
      localStorage.setItem(storageKey, JSON.stringify(current));
      const css = document.createElement("style");
      css.textContent = ".role-switch,.demo-note{display:none!important}.role-panel>p{display:none!important}";
      document.head.appendChild(css);
    }
    const originalSetItem = Storage.prototype.setItem;
    let saveTimer = null;
    let saveInFlight = false;
    let pendingPayload = null;
    Storage.prototype.setItem = function(key, value) {
      originalSetItem.call(this, key, value);
      if (this !== localStorage || key !== storageKey || !window.LOGOSTIK_PRODUCT_BRIDGE_READY) return;
      pendingPayload = String(value);
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(async () => {
        if (saveInFlight || !pendingPayload) return;
        saveInFlight = true;
        const payloadText = pendingPayload;
        pendingPayload = null;
        try {
          const payload = JSON.parse(payloadText);
          const result = await window.LOGOSTIK_SUPABASE_CLIENT.rpc("save_product_data", {
            p_product: product, p_payload: payload
          });
          if (result.error) throw result.error;
          const status = document.getElementById("logostik-sync-status");
          if (status) status.textContent = "همگام‌سازی شد";
        } catch (error) {
          console.error("LOGOStik product sync failed:", error);
          const status = document.getElementById("logostik-sync-status");
          if (status) status.textContent = "ذخیرهٔ ابری ناموفق؛ اطلاعات محلی حفظ شده است";
        } finally {
          saveInFlight = false;
          if (pendingPayload) {
            const retry = pendingPayload;
            pendingPayload = null;
            try {
              const result = await window.LOGOSTIK_SUPABASE_CLIENT.rpc("save_product_data", {
                p_product: product, p_payload: JSON.parse(retry)
              });
              if (result.error) throw result.error;
            } catch (error) { console.error("LOGOStik product retry failed:", error); }
          }
        }
      }, 1100);
    };
    const loadScript = document.createElement("script");
    loadScript.src = entry;
    loadScript.defer = true;
    loadScript.onload = () => {
      const gate = document.getElementById("logostik-identity-gate");
      if (gate) gate.remove();
      if (product === "planner") {
        const chip = document.createElement("div");
        chip.id = "logostik-account-chip";
        chip.innerHTML = '<a href="' + base + 'account/">حساب ' + String(account.displayName || account.username || "من").replace(/[&<>"]/g, "") + '</a><span id="logostik-sync-status">متصل به حساب مرکزی</span><button type="button">خروج</button>';
        chip.style.cssText = "position:fixed;top:10px;left:12px;z-index:1000;display:flex;align-items:center;gap:10px;padding:7px 10px;border:1px solid #65718a55;border-radius:12px;background:#111a2beF;color:#eef;font:11px Tahoma,sans-serif";
        chip.querySelector("button").style.cssText = "border:0;border-radius:8px;padding:5px 8px;cursor:pointer";
        chip.querySelector("button").addEventListener("click", async () => {
          await window.LOGOSTIK_SUPABASE_CLIENT.auth.signOut();
          window.location.assign(base + "login/");
        });
        document.body.appendChild(chip);
      } else {
        const link = document.querySelector(".account-link");
        if (link) link.href = base + "account/";
      }
    };
    loadScript.onerror = () => {
      const gate = document.getElementById("logostik-identity-gate");
      if (gate) gate.textContent = "بارگذاری فضای محصول انجام نشد. صفحه را دوباره بارگذاری کنید.";
    };
    document.body.appendChild(loadScript);
  };
  async function start() {
    if (!window.supabase || !window.supabase.createClient || !config.url || !publicKey) {
      const gate = document.getElementById("logostik-identity-gate");
      if (gate) gate.textContent = "اتصال Supabase در دسترس نیست. لطفاً اتصال اینترنت و پیکربندی سایت را بررسی کنید.";
      return;
    }
    const client = window.supabase.createClient(config.url, publicKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" }
    });
    window.LOGOSTIK_SUPABASE_CLIENT = client;
    const sessionResult = await client.auth.getSession();
    if (sessionResult.error) throw sessionResult.error;
    if (!sessionResult.data.session) { redirect("login/"); return; }
    const userResult = await client.auth.getUser();
    if (userResult.error || !userResult.data.user) { redirect("login/"); return; }
    const user = userResult.data.user;
    if (user.email && !user.email_confirmed_at) { redirect("verify-email/"); return; }
    const profileResult = await client.from("profiles")
      .select("user_id_public,username,display_name,first_name,last_name,primary_role,onboarding_status")
      .eq("user_id", user.id).maybeSingle();
    if (profileResult.error) throw profileResult.error;
    if (!profileResult.data || profileResult.data.onboarding_status !== "complete") { redirect("onboarding/"); return; }
    const rolesResult = await client.from("user_roles").select("role,status,is_primary").eq("user_id", user.id);
    if (rolesResult.error) throw rolesResult.error;
    const activeTeacher = (rolesResult.data || []).some(r => r.role === "teacher" && r.status === "active");
    const account = {
      id: user.id, email: user.email, publicId: profileResult.data.user_id_public,
      username: profileResult.data.username, displayName: profileResult.data.display_name ||
        [profileResult.data.first_name, profileResult.data.last_name].filter(Boolean).join(" "),
      primaryRole: profileResult.data.primary_role, activeRole: activeTeacher ? "teacher" : "student"
    };
    const remoteResult = await client.from("product_user_data").select("payload")
      .eq("user_id", user.id).eq("product_key", product).maybeSingle();
    if (remoteResult.error) throw remoteResult.error;
    const local = parseLocal();
    if (remoteResult.data && remoteResult.data.payload) {
      if (local) {
        try { localStorage.setItem(storageKey + ".device-backup", JSON.stringify({ savedAt: new Date().toISOString(), data: local })); } catch (_) {}
      }
      localStorage.setItem(storageKey, JSON.stringify(remoteResult.data.payload));
    } else if (local) {
      const migrated = await client.rpc("save_product_data", { p_product: product, p_payload: local });
      if (migrated.error) throw migrated.error;
    }
    loadEntry(account);
  }
  start().catch(error => {
    console.error("LOGOStik identity bridge failed:", error);
    const gate = document.getElementById("logostik-identity-gate");
    if (gate) gate.innerHTML = "<div><b>خطا در اتصال حساب</b><p>فضای محصول بارگذاری نشد. اطلاعات محلی پاک نشده‌اند.</p><span>صفحه را تازه‌سازی کنید یا دوباره وارد حساب شوید.</span></div>";
  });
})();
