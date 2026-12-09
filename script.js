(() => {
  "use strict";

  const THEME_STORAGE_KEY = "portfolio-theme";
  const THEME_COLORS = {
    dark: "#070607",
    light: "#f7f5f4",
  };

  async function copyText(value) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(value);
        return true;
      } catch (_) {
        // Fall back to textarea copy when clipboard API is blocked.
      }
    }

    const textarea = document.createElement("textarea");
    textarea.value = value;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();

    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (_) {
      copied = false;
    } finally {
      textarea.remove();
    }
    return copied;
  }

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

    applyTheme(document.documentElement.dataset.theme || "dark");

    toggle.addEventListener("click", () => {
      const nextTheme =
        document.documentElement.dataset.theme === "light" ? "dark" : "light";
      applyTheme(nextTheme);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
      } catch (_) {
        // Ignore storage errors in restricted browsing contexts.
      }
    });
  }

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
        isOpen ? "Close navigation menu" : "Open navigation menu"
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

    const desktopMedia = window.matchMedia("(min-width: 761px)");
    const handleMediaChange = (event) => {
      if (event.matches) setMenuOpen(false);
    };
    if (desktopMedia.addEventListener) {
      desktopMedia.addEventListener("change", handleMediaChange);
    }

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
      { rootMargin: "-40% 0px -50% 0px" }
    );

    sections.forEach((section) => sectionObserver.observe(section));
  }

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
      { threshold: 0.1, rootMargin: "0px 0px -4% 0px" }
    );

    elements.forEach((el) => revealObserver.observe(el));
  }

  function initWorkFilter() {
    const grid = document.getElementById("practiceGrid");
    const filterButtons = Array.from(document.querySelectorAll(".filter-btn"));
    const cards = Array.from(document.querySelectorAll(".work-plate"));
    const emptyState = document.getElementById("filterEmpty");
    const resetBtn = document.getElementById("resetFilterBtn");
    const statusRegion = document.getElementById("filterStatus");
    if (!grid || filterButtons.length === 0 || cards.length === 0) return;

    const applyFilter = (selected) => {
      grid.dataset.activeFilter = selected;

      filterButtons.forEach((btn) => {
        const active = (btn.dataset.filter || "all") === selected;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });

      let visibleCount = 0;
      cards.forEach((card) => {
        const matches = selected === "all" || card.dataset.category === selected;
        card.classList.toggle("is-hidden", !matches);
        if (matches) {
          visibleCount += 1;
          card.classList.add("is-visible");
        }
      });

      if (emptyState) {
        emptyState.hidden = visibleCount > 0;
      }

      if (statusRegion) {
        statusRegion.textContent =
          selected === "all"
            ? `Showing all ${visibleCount} disciplines.`
            : `Showing ${visibleCount} ${selected} ${
                visibleCount === 1 ? "discipline" : "disciplines"
              }.`;
      }
    };

    filterButtons.forEach((button) => {
      button.addEventListener("click", () => {
        applyFilter(button.dataset.filter || "all");
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener("click", () => applyFilter("all"));
    }
  }

  function initPaletteSwatches() {
    const swatches = Array.from(document.querySelectorAll(".palette-swatch"));
    const hint = document.getElementById("swatchHint");
    if (swatches.length === 0 || !hint) return;

    const defaultHint = hint.textContent;
    let resetTimer = null;

    swatches.forEach((swatch) => {
      swatch.addEventListener("click", async () => {
        const hex = swatch.dataset.hex;
        if (!hex) return;
        const ok = await copyText(hex);
        hint.textContent = ok ? `Copied ${hex}` : `Color ${hex}`;
        window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(() => {
          hint.textContent = defaultHint;
        }, 2000);
      });
    });
  }

  function initCopyEmail() {
    const button = document.getElementById("copyEmailBtn");
    const buttonText = document.getElementById("copyEmailText");
    const statusRegion = document.getElementById("copyStatus");
    if (!button || !buttonText) return;

    const email = button.dataset.email || "annajmu28@gmail.com";
    const defaultLabel = buttonText.textContent;
    let resetTimer = null;

    button.addEventListener("click", async () => {
      const ok = await copyText(email);
      buttonText.textContent = ok ? "Email copied" : email;
      if (statusRegion) {
        statusRegion.textContent = ok
          ? `${email} copied to clipboard.`
          : `Email address: ${email}`;
      }
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        buttonText.textContent = defaultLabel;
        if (statusRegion) statusRegion.textContent = "";
      }, 2200);
    });
  }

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

  function initCurrentYear() {
    const yearEl = document.getElementById("year");
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  }

  initThemeToggle();
  initNavigation();
  initScrollProgress();
  initRevealObserver();
  initWorkFilter();
  initPaletteSwatches();
  initCopyEmail();
  initLocalClock();
  initPortraitFallback();
  initCurrentYear();
})();
