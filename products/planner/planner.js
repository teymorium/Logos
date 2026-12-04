(() => {
  "use strict";
  const root = document.documentElement;
  const themeButton = document.getElementById("themeToggle");
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const applyTheme = (theme) => {
    const normalized = theme === "light" ? "light" : "dark";
    root.dataset.theme = normalized;
    const light = normalized === "light";
    if (themeButton) {
      themeButton.setAttribute("aria-pressed", String(light));
      themeButton.setAttribute("aria-label", light ? "فعال‌کردن حالت تاریک" : "فعال‌کردن حالت روشن");
      const label = themeButton.querySelector(".theme-label");
      const symbol = themeButton.querySelector(".theme-symbol");
      if (label) label.textContent = light ? "حالت تاریک" : "حالت روشن";
      if (symbol) symbol.textContent = light ? "☾" : "☼";
    }
    if (themeColor) themeColor.content = light ? "#f4f6fb" : "#080b14";
  };
  let savedTheme = "dark";
  try { savedTheme = localStorage.getItem("logos-theme") === "light" ? "light" : "dark"; } catch (_) {}
  applyTheme(savedTheme);
  themeButton?.addEventListener("click", () => {
    const next = root.dataset.theme === "light" ? "dark" : "light";
    applyTheme(next);
    try { localStorage.setItem("logos-theme", next); } catch (_) {}
  });
  window.addEventListener("storage", (event) => {
    if (event.key === "logos-theme") applyTheme(event.newValue);
  });

  const views = {
    dashboard: ["داشبورد", "نمایی یکپارچه از مسیر مالی، برنامه روزانه و پیشرفت شخصی."],
    finance: ["نمای کلی مالی", "ساختار این بخش آماده توسعه است؛ منطق مالی پس از بررسی فایل Excel تعیین می‌شود."],
    accounts: ["مدیریت حساب‌ها", "ساختار حساب‌ها پس از بررسی فایل Excel و تأیید مدل داده پیاده‌سازی خواهد شد."],
    transactions: ["تراکنش‌ها", "فرم‌ها، دسته‌بندی‌ها و محاسبات تراکنش هنوز پیاده‌سازی نشده‌اند."],
    planning: ["برنامه‌ریزی روزانه", "ساختار برنامه‌ریزی روزانه در این محیط پیش‌بینی شده و در مرحله بعد توسعه می‌یابد."],
    goals: ["مدیریت اهداف", "ساختار اهداف آماده توسعه است؛ هنوز داده‌ای ثبت یا ذخیره نمی‌شود."],
    habits: ["پیگیری عادت‌ها", "ساختار پیگیری عادت‌ها آماده توسعه است؛ رفتار نهایی هنوز تعریف نشده است."],
    reports: ["گزارش‌ها", "گزارش‌ها پس از مشخص‌شدن ساختار داده و قواعد محاسباتی ساخته خواهند شد."],
    settings: ["تنظیمات نرم‌افزار", "تنظیمات حساب کاربری، ذخیره‌سازی و همگام‌سازی در این مرحله فعال نیستند."]
  };
  const title = document.getElementById("viewTitle");
  const description = document.getElementById("viewDescription");
  const dashboard = document.getElementById("dashboardView");
  const placeholder = document.getElementById("placeholderView");
  const placeholderTitle = document.getElementById("placeholderTitle");
  const placeholderDescription = document.getElementById("placeholderDescription");
  function setView(name) {
    const selected = views[name] ? name : "dashboard";
    const copy = views[selected];
    if (title) title.textContent = copy[0];
    if (description) description.textContent = copy[1];
    if (placeholderTitle) placeholderTitle.textContent = copy[0] + "؛ در صف توسعه";
    if (placeholderDescription) placeholderDescription.textContent = copy[1] + " هیچ داده واقعی در این بخش ثبت یا پردازش نمی‌شود.";
    if (dashboard) dashboard.hidden = selected !== "dashboard";
    if (placeholder) placeholder.hidden = selected === "dashboard";
    document.querySelectorAll(".nav-item[data-view]").forEach((button) => {
      const active = button.dataset.view === selected;
      button.classList.toggle("is-active", active);
      if (active) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    closeSidebar();
  }
  document.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", () => setView(button.dataset.view)));

  const sidebar = document.getElementById("appSidebar");
  const mobileMenu = document.getElementById("mobileMenu");
  const scrim = document.getElementById("sidebarScrim");
  function closeSidebar() {
    sidebar?.classList.remove("is-open");
    scrim?.classList.remove("is-visible");
    mobileMenu?.setAttribute("aria-expanded", "false");
  }
  mobileMenu?.addEventListener("click", () => {
    const open = !sidebar?.classList.contains("is-open");
    sidebar?.classList.toggle("is-open", open);
    scrim?.classList.toggle("is-visible", open);
    mobileMenu.setAttribute("aria-expanded", String(open));
  });
  scrim?.addEventListener("click", closeSidebar);
  window.addEventListener("keydown", (event) => { if (event.key === "Escape") closeSidebar(); });
})();