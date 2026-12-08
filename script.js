/**
 * Portfolio Interactions — Annajmu Tsaqieb
 * Modular, dependency-free vanilla JavaScript for navigation, theme switching,
 * scroll progress, reveal animations, practice filtering, local clock,
 * email copy feedback, and portrait fallback handling.
 */

(() => {
  "use strict";

  const THEME_STORAGE_KEY = "portfolio-theme";
  const THEME_COLORS = {
    dark: "#050408",
    light: "#f3f0ea",
  };

  /* ------------------------------------------------------------------------
     1. Theme Switcher (Dark Obsidian / Light Paper)
     ------------------------------------------------------------------------ */
  function initThemeToggle() {
    const toggle = document.getElementById("themeToggle");
    const label = document.getElementById("themeLabel");
    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (!toggle) return;

    const applyTheme = (theme) => {
      const normalized = theme === "light" ? "light" : "dark";
      document.documentElement.dataset.theme = normalized;
      toggle.setAttribute("aria-pressed", String(normalized === "light"));
      if (label) {
        label.textContent = normalized === "light" ? "Paper" : "Dark";
      }
      if (metaThemeColor) {
        metaThemeColor.setAttribute("content", THEME_COLORS[normalized]);
      }
    };

    const currentTheme = document.documentElement.dataset.theme || "dark";
    applyTheme(currentTheme);

    toggle.addEventListener("click", () => {
      const nextTheme =
        document.documentElement.dataset.theme === "light" ? "dark" : "light";
      applyTheme(nextTheme);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
      } catch (_) {
        // Storage unavailable (e.g., restricted browsing mode)
      }
    });
  }

  /* ------------------------------------------------------------------------
     2. Navigation Drawer & Active Section Tracking
     ------------------------------------------------------------------------ */
  function initNavigation() {
    const menuToggle = document.getElementById("menuToggle");
    const nav = document.getElementById("nav");
    if (!menuToggle || !nav) return;

    const navLinks = Array.from(nav.querySelectorAll('a[href^="#"]'));

    const setMenuOpen = (isOpen) => {
      nav.classList.toggle("open", isOpen);
      menuToggle.setAttribute("aria-expanded", String(isOpen));
      menuToggle.setAttribute(
        "aria-label",
        isOpen ? "Close navigation" : "Open navigation"
      );
    };

    menuToggle.addEventListener("click", () => {
      setMenuOpen(!nav.classList.contains("open"));
    });

    navLinks.forEach((link) => {
      link.addEventListener("click", () => setMenuOpen(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && nav.classList.contains("open")) {
        setMenuOpen(false);
        menuToggle.focus();
      }
    });

    document.addEventListener("click", (event) => {
      if (
        nav.classList.contains("open") &&
        !nav.contains(event.target) &&
        !menuToggle.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    });

    const desktopMedia = window.matchMedia("(min-width: 821px)");
    const handleMediaChange = (event) => {
      if (event.matches) setMenuOpen(false);
    };
    if (desktopMedia.addEventListener) {
      desktopMedia.addEventListener("change", handleMediaChange);
    }

    // Highlight active section in navigation
    const sections = navLinks
      .map((link) => document.querySelector(link.getAttribute("href")))
      .filter(Boolean);

    if (!("IntersectionObserver" in window) || sections.length === 0) return;

    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const activeHash = `#${entry.target.id}`;
          navLinks.forEach((link) => {
            if (link.getAttribute("href") === activeHash) {
              link.setAttribute("aria-current", "true");
            } else {
              link.removeAttribute("aria-current");
            }
          });
        });
      },
      { rootMargin: "-42% 0px -50% 0px" }
    );

    sections.forEach((section) => sectionObserver.observe(section));
  }

  /* ------------------------------------------------------------------------
     3. Reading Scroll Progress Indicator
     ------------------------------------------------------------------------ */
  function initScrollProgress() {
    const progressBar = document.getElementById("scrollProgress");
    if (!progressBar) return;

    let ticking = false;

    const updateProgress = () => {
      const scrollable =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio =
        scrollable > 0 ? Math.min(Math.max(window.scrollY / scrollable, 0), 1) : 0;
      progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
      ticking = false;
    };

    const requestTick = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateProgress);
        ticking = true;
      }
    };

    window.addEventListener("scroll", requestTick, { passive: true });
    window.addEventListener("resize", requestTick, { passive: true });
    updateProgress();
  }

  /* ------------------------------------------------------------------------
     4. Scroll Reveal Observer
     ------------------------------------------------------------------------ */
  function initRevealObserver() {
    const elements = document.querySelectorAll(".reveal");
    if (elements.length === 0) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      elements.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -4% 0px" }
    );

    elements.forEach((el) => revealObserver.observe(el));
  }

  /* ------------------------------------------------------------------------
     5. Practice Area Category Filter
     ------------------------------------------------------------------------ */
  function initWorkFilter() {
    const grid = document.getElementById("practiceGrid");
    const filterButtons = Array.from(document.querySelectorAll(".filter-btn"));
    const cards = Array.from(document.querySelectorAll(".practice-card"));
    if (!grid || filterButtons.length === 0 || cards.length === 0) return;

    filterButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const selected = button.dataset.filter || "all";
        grid.dataset.activeFilter = selected;

        filterButtons.forEach((btn) => {
          const active = btn === button;
          btn.classList.toggle("is-active", active);
          btn.setAttribute("aria-pressed", String(active));
        });

        cards.forEach((card) => {
          const matches =
            selected === "all" || card.dataset.category === selected;
          card.classList.toggle("is-hidden", !matches);
          if (matches) {
            card.classList.add("is-visible");
          }
        });
      });
    });
  }

  /* ------------------------------------------------------------------------
     6. Copy Email Interaction
     ------------------------------------------------------------------------ */
  function initCopyEmail() {
    const button = document.getElementById("copyEmailBtn");
    const buttonText = document.getElementById("copyEmailText");
    const statusRegion = document.getElementById("copyStatus");
    if (!button || !buttonText) return;

    const email = button.dataset.email || "annajmu28@gmail.com";
    const defaultLabel = buttonText.textContent;
    let resetTimer = null;

    const showCopiedState = () => {
      buttonText.textContent = "Email copied";
      if (statusRegion) {
        statusRegion.textContent = `${email} copied to clipboard.`;
      }
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        buttonText.textContent = defaultLabel;
        if (statusRegion) statusRegion.textContent = "";
      }, 2200);
    };

    const copyFallback = (value) => {
      const textarea = document.createElement("textarea");
      textarea.value = value;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand("copy");
        showCopiedState();
      } catch (_) {
        buttonText.textContent = email;
      } finally {
        textarea.remove();
      }
    };

    button.addEventListener("click", async () => {
      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(email);
          showCopiedState();
          return;
        } catch (_) {
          // Fall back below
        }
      }
      copyFallback(email);
    });
  }

  /* ------------------------------------------------------------------------
     7. Live Local Time (Indonesia — WIB / Asia/Jakarta)
     ------------------------------------------------------------------------ */
  function initLocalClock() {
    const timeEl = document.getElementById("clockTime");
    if (!timeEl) return;

    let formatter;
    try {
      formatter = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Jakarta",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });
    } catch (_) {
      return;
    }

    const updateClock = () => {
      const now = new Date();
      timeEl.textContent = formatter.format(now);
      timeEl.setAttribute("datetime", now.toISOString());
    };

    updateClock();
    window.setInterval(updateClock, 30000);
  }

  /* ------------------------------------------------------------------------
     8. Portrait Image Fallback
     ------------------------------------------------------------------------ */
  function initPortraitFallback() {
    const portraitCard = document.getElementById("portraitCard");
    const portraitImg = document.getElementById("portraitImg");
    if (!portraitCard || !portraitImg) return;

    const markLoaded = () => portraitCard.classList.add("has-photo");
    const handleMissing = () => portraitImg.remove();

    if (portraitImg.complete) {
      if (portraitImg.naturalWidth > 0) {
        markLoaded();
      } else {
        handleMissing();
      }
    } else {
      portraitImg.addEventListener("load", markLoaded, { once: true });
      portraitImg.addEventListener("error", handleMissing, { once: true });
    }
  }

  /* ------------------------------------------------------------------------
     9. Footer Year
     ------------------------------------------------------------------------ */
  function initCurrentYear() {
    const yearEl = document.getElementById("year");
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  }

  /* ------------------------------------------------------------------------
     Bootstrap
     ------------------------------------------------------------------------ */
  initThemeToggle();
  initNavigation();
  initScrollProgress();
  initRevealObserver();
  initWorkFilter();
  initCopyEmail();
  initLocalClock();
  initPortraitFallback();
  initCurrentYear();
})();
