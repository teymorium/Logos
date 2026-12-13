/* LOGOStik pointer lantern — a single delegated, animation-frame-throttled overlay. */
(() => {
  "use strict";

  const GLASS_SELECTOR = ".site-header, .menu-shell, .menu-visual, .manifesto, .detail-tile, .ecosystem-card, .ecosystem-foot, .status-layout, .identity-card, .account-profile-menu, .account-menu-panel, .topbar, .panel, .subject-card, .grade-card, .grade-subject-block, .course-card, .journey-card, .stat-card, .role-tool, .continue-item, .course-layout, .chapter-list, .lesson-content, .video-placeholder, .quiz-question, .notice, .quick-panel, .modal, .app-header, .sidebar, .list-row, .ring-stat, .empty-state, .form-panel, .account-card, .goal-card, .habit-row, .settings-card, .onboarding-card, .quick-dialog, .more-tile, .conditional-block, .privacy-note, .auth-card, .verify-panel, .setup-banner, .account-hero, .identity-grid > div, .review-list, .role-option, .role-chip, .role-item, .identity-row, .account-nav a, .product-links a, .admin-summary, .admin-account-row, .field input, .field select, .field textarea, .control, .button-quiet, .icon-button, .secondary-button, .google-button";
  const hoverPointer = window.matchMedia &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  if (!hoverPointer || !document.body) return;

  const beam = document.createElement("div");
  beam.className = "glass-lantern-beam";
  beam.setAttribute("aria-hidden", "true");
  document.body.appendChild(beam);

  let activeSurface = null;
  let pointerX = 0;
  let pointerY = 0;
  let frame = 0;
  let previousWidth = -1;
  let previousHeight = -1;
  let previousRadius = "";

  function clearSurface() {
    if (activeSurface) activeSurface.classList.remove("is-lantern-lit");
    activeSurface = null;
    beam.classList.remove("is-visible");
    previousWidth = -1;
    previousHeight = -1;
    previousRadius = "";
  }

  function paint() {
    frame = 0;
    if (!activeSurface || !activeSurface.isConnected) {
      clearSurface();
      return;
    }

    const rect = activeSurface.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) {
      clearSurface();
      return;
    }

    const localX = Math.max(0, Math.min(rect.width, pointerX - rect.left));
    const localY = Math.max(0, Math.min(rect.height, pointerY - rect.top));
    beam.style.setProperty("--spot-x", (localX / rect.width * 100) + "%");
    beam.style.setProperty("--spot-y", (localY / rect.height * 100) + "%");
    beam.style.transform = "translate3d(" + rect.left + "px," + rect.top + "px,0)";

    if (rect.width !== previousWidth) {
      beam.style.width = rect.width + "px";
      previousWidth = rect.width;
    }
    if (rect.height !== previousHeight) {
      beam.style.height = rect.height + "px";
      previousHeight = rect.height;
    }
    if (activeSurface !== null) {
      const radius = window.getComputedStyle(activeSurface).borderRadius || "20px";
      if (radius !== previousRadius) {
        beam.style.borderRadius = radius;
        previousRadius = radius;
      }
    }

    beam.classList.add("is-visible");
  }

  function schedulePaint() {
    if (!frame) frame = window.requestAnimationFrame(paint);
  }

  function onPointerMove(event) {
    if (event.pointerType !== "mouse") {
      clearSurface();
      return;
    }

    const target = event.target instanceof Element
      ? event.target.closest(GLASS_SELECTOR)
      : null;

    if (!target) {
      clearSurface();
      return;
    }

    if (target !== activeSurface) {
      if (activeSurface) activeSurface.classList.remove("is-lantern-lit");
      activeSurface = target;
      activeSurface.classList.add("is-lantern-lit");
      previousWidth = -1;
      previousHeight = -1;
      previousRadius = "";
    }

    pointerX = event.clientX;
    pointerY = event.clientY;
    schedulePaint();
  }

  document.addEventListener("pointermove", onPointerMove, { passive: true });
  document.addEventListener("pointerout", event => {
    if (!event.relatedTarget) clearSurface();
  }, { passive: true });
  window.addEventListener("scroll", schedulePaint, { passive: true, capture: true });
  window.addEventListener("resize", schedulePaint, { passive: true });
  window.addEventListener("blur", clearSurface);
})();
