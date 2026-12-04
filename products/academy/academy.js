(() => {
  "use strict";
  const root = document.documentElement;
  const themeButton = document.getElementById("themeToggle");
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const applyTheme = (theme) => {
    const light = theme === "light";
    root.dataset.theme = light ? "light" : "dark";
    if (themeButton) {
      themeButton.setAttribute("aria-pressed", String(light));
      themeButton.setAttribute("aria-label", light ? "فعال‌کردن حالت تاریک" : "فعال‌کردن حالت روشن");
      const label = themeButton.querySelector("[data-theme-label]");
      const symbol = themeButton.querySelector(".theme-symbol");
      if (label) label.textContent = light ? "حالت تاریک" : "حالت روشن";
      if (symbol) symbol.textContent = light ? "☾" : "☼";
    }
    if (themeMeta) themeMeta.setAttribute("content", light ? "#f4f6fb" : "#080d19");
  };
  let savedTheme = "dark";
  try { savedTheme = localStorage.getItem("logos-theme") === "light" ? "light" : "dark"; } catch (_) {}
  applyTheme(savedTheme);
  themeButton?.addEventListener("click", () => {
    const next = root.dataset.theme === "light" ? "dark" : "light";
    applyTheme(next);
    try { localStorage.setItem("logos-theme", next); } catch (_) {}
  });

  document.querySelectorAll("[data-filter-input]").forEach((input) => {
    const selector = input.getAttribute("data-filter-input");
    const cards = Array.from(document.querySelectorAll(selector));
    const empty = document.querySelector(input.getAttribute("data-empty-target") || "");
    const filter = () => {
      const query = input.value.trim().toLocaleLowerCase("fa");
      let visible = 0;
      cards.forEach((card) => {
        const haystack = (card.getAttribute("data-keywords") || card.textContent).toLocaleLowerCase("fa");
        const match = !query || haystack.includes(query);
        card.hidden = !match;
        if (match) visible += 1;
      });
      if (empty) empty.classList.toggle("is-visible", visible === 0);
    };
    input.addEventListener("input", filter);
  });

  document.querySelectorAll(".mobile-links nav a").forEach((link) => {
    link.addEventListener("click", () => link.closest("details")?.removeAttribute("open"));
  });
})();