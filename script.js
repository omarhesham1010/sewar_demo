/* =====================================================
   سوار الذهب — Sewar Al Dhahab
   Interactive behavior (vanilla JS)
   ===================================================== */
(function () {
  "use strict";

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isDesktop = window.matchMedia("(pointer: fine) and (min-width: 900px)").matches;
  const $  = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* ---------- 1. ASSET / LOGO PRELOADING ---------- */
  function preloadAssets() {
    const critical = [
      "assets/sewar-logo-ivory.png",
      "assets/sewar-logo-primary.png",
      "assets/Hero Exterior.png"
    ];
    critical.forEach((src) => { const img = new Image(); img.src = src; });
  }

  /* ---------- 2. LOADING SCREEN (quick) ---------- */
  function initLoader() {
    const loader = $("#loader");
    if (!loader) return;
    const hide = () => loader.classList.add("is-hidden");

    let done = false;
    const finish = () => { if (done) return; done = true; setTimeout(hide, 300); };

    window.addEventListener("load", finish);
    setTimeout(finish, 1300); // fallback so the page is never gated for long
  }

  /* ---------- 3. VIDEO AUTOPLAY (robust) ---------- */
  function initVideo() {
    const vids = $$("video");
    if (!vids.length) return;

    const SLOW_RATE = 0.5;       // play at half speed for a calmer, cinematic feel

    const tryPlay = () => vids.forEach((v) => {
      v.muted = true;            // required for autoplay in most browsers
      v.defaultMuted = true;
      v.playbackRate = SLOW_RATE;
      const p = v.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    });

    tryPlay();
    vids.forEach((v) => {
      v.addEventListener("loadeddata", tryPlay, { once: true });
      v.addEventListener("canplay", tryPlay, { once: true });
      // keep the slow rate after every loop / any reset
      v.addEventListener("ratechange", () => { if (v.playbackRate !== SLOW_RATE) v.playbackRate = SLOW_RATE; });
      v.addEventListener("play", () => { v.playbackRate = SLOW_RATE; });
    });

    // Fallback: kick playback on the first user interaction (autoplay policies).
    const onInteract = () => {
      tryPlay();
      window.removeEventListener("pointerdown", onInteract);
      window.removeEventListener("keydown", onInteract);
      window.removeEventListener("scroll", onInteract);
    };
    window.addEventListener("pointerdown", onInteract, { passive: true });
    window.addEventListener("keydown", onInteract);
    window.addEventListener("scroll", onInteract, { passive: true });
  }

  /* ---------- 4. NAVBAR SCROLL STATE ---------- */
  function initNavbar() {
    const nav = $("#nav");
    if (!nav) return;
    const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------- 5. MOBILE MENU ---------- */
  function initMobileMenu() {
    const burger = $("#burger");
    const links  = $("#navLinks");
    const scrim  = $("#navScrim");
    if (!burger || !links) return;

    const toggle = (open) => {
      const isOpen = (open === undefined) ? !links.classList.contains("is-open") : open;
      links.classList.toggle("is-open", isOpen);
      burger.classList.toggle("is-open", isOpen);
      if (scrim) scrim.classList.toggle("is-open", isOpen);
      burger.setAttribute("aria-expanded", String(isOpen));
      burger.setAttribute("aria-label", isOpen ? "إغلاق القائمة" : "فتح القائمة");
      document.body.classList.toggle("no-scroll", isOpen);
    };

    burger.addEventListener("click", () => toggle());
    if (scrim) scrim.addEventListener("click", () => toggle(false));
    // closing on any link / the in-menu WhatsApp button
    $$("a", links).forEach((l) => l.addEventListener("click", () => toggle(false)));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") toggle(false); });
    // reset the menu when resizing up to desktop
    window.addEventListener("resize", () => { if (window.innerWidth > 880) toggle(false); });
  }

  /* ---------- 6. SMOOTH ANCHOR SCROLL ---------- */
  function initSmoothScroll() {
    $$('a[href^="#"]').forEach((link) => {
      link.addEventListener("click", (e) => {
        const id = link.getAttribute("href");
        if (id === "#" || id.length < 2) return;
        const target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        target.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "start" });
      });
    });
  }

  /* ---------- 7. SCROLL REVEAL (bidirectional + stagger) ---------- */
  function initReveal() {
    const items = $$(".reveal");
    if (prefersReduced || !("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-in"));
      return;
    }

    // Stagger children inside [data-stagger] groups for a cascading effect.
    // Smaller steps + a cap on mobile so later items don't lag behind the scroll.
    const isSmall = window.innerWidth <= 880;
    const step = isSmall ? 40 : 60;
    const maxDelay = isSmall ? 180 : 420;
    $$("[data-stagger]").forEach((group) => {
      $$(":scope > .reveal", group).forEach((child, i) => {
        child.style.transitionDelay = Math.min(i * step, maxDelay) + "ms";
      });
    });

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        // Animate IN when entering, reset OUT when leaving → replays on scroll up AND down.
        entry.target.classList.toggle("is-in", entry.isIntersecting);
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -4% 0px" });

    items.forEach((el) => io.observe(el));
  }

  /* ---------- 8. STATS COUNT-UP ---------- */
  function initCounters() {
    const stats = $("#stats");
    if (!stats) return;
    const nums = $$(".stat__num", stats);

    const format = (n) => n.toLocaleString("en-US");

    const run = (el) => {
      const target = parseInt(el.dataset.count, 10) || 0;
      const prefix = el.dataset.prefix || "";
      const suffix = el.dataset.suffix || "";
      if (prefersReduced) { el.textContent = prefix + format(target) + suffix; return; }
      const duration = 2200;
      const start = performance.now();
      const step = (now) => {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3); // easeOutCubic
        el.textContent = prefix + format(Math.floor(eased * target)) + suffix;
        if (p < 1) requestAnimationFrame(step);
        else el.textContent = prefix + format(target) + suffix;
      };
      requestAnimationFrame(step);
    };

    if (!("IntersectionObserver" in window)) { nums.forEach(run); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) nums.forEach(run);       // re-run each time it scrolls into view
        else nums.forEach((n) => (n.textContent = "0"));   // reset when out of view
      });
    }, { threshold: 0.45 });
    io.observe(stats);
  }

  /* ---------- 9. ACTIVE NAV LINK ON SCROLL ---------- */
  function initScrollSpy() {
    const map = {
      home: "home", about: "about", journey: "journey", highlights: "highlights",
      value: "highlights", compare: "highlights", gallery: "gallery",
      night: "gallery", lifestyle: "gallery", location: "location", contact: "contact"
    };
    const sections = Object.keys(map).map((id) => document.getElementById(id)).filter(Boolean);
    const links = $$(".nav__link");

    const setActive = (id) => {
      const targetHref = "#" + (map[id] || id);
      links.forEach((l) => l.classList.toggle("is-active", l.getAttribute("href") === targetHref));
    };

    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) setActive(entry.target.id); });
    }, { threshold: 0.5, rootMargin: "-20% 0px -50% 0px" });
    sections.forEach((s) => io.observe(s));
  }

  /* ---------- 10. BACK TO TOP ---------- */
  function initBackToTop() {
    const btn = $("#toTop");
    if (!btn) return;
    const onScroll = () => btn.classList.toggle("is-visible", window.scrollY > 700);
    window.addEventListener("scroll", onScroll, { passive: true });
    btn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" }));
  }

  /* ---------- 11. JOURNEY PROGRESS ---------- */
  function initJourneyProgress() {
    const track = $("#journeyTrack");
    const fill  = $("#journeyProgress");
    if (!track || !fill) return;
    const update = () => {
      const rect = track.getBoundingClientRect();
      const vh = window.innerHeight;
      const total = rect.height + vh * 0.5;
      const passed = Math.min(Math.max(vh - rect.top, 0), total);
      fill.style.height = (passed / total * 100).toFixed(2) + "%";
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
  }

  /* ---------- 12. PARALLAX (cinematic backgrounds only, smooth) ---------- */
  function initParallax() {
    if (prefersReduced) return;
    const els = $$("[data-parallax-bg]");
    if (!els.length) return;

    let ticking = false;
    const update = () => {
      const vh = window.innerHeight;
      els.forEach((el) => {
        const host = el.parentElement || el;
        const rect = host.getBoundingClientRect();
        if (rect.bottom < -200 || rect.top > vh + 200) return;
        const offset = ((rect.top + rect.height / 2) - vh / 2) / vh; // -1..1
        el.style.transform = `translate3d(0, ${(offset * -50).toFixed(1)}px, 0)`;
      });
      ticking = false;
    };
    const onScroll = () => { if (!ticking) { requestAnimationFrame(update); ticking = true; } };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  /* ---------- 13. MOUSE-FOLLOW GOLDEN GLOW ---------- */
  function initCursorGlow() {
    const glow = $("#cursorGlow");
    if (!glow || !isDesktop || prefersReduced) return;
    let x = window.innerWidth / 2, y = window.innerHeight / 2, cx = x, cy = y;
    document.addEventListener("mousemove", (e) => {
      x = e.clientX; y = e.clientY; glow.classList.add("is-on");
    });
    document.addEventListener("mouseleave", () => glow.classList.remove("is-on"));
    const render = () => {
      cx += (x - cx) * 0.1; cy += (y - cy) * 0.1;
      glow.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%)`;
      requestAnimationFrame(render);
    };
    render();
  }

  /* ---------- 14. GALLERY LIGHTBOX ---------- */
  function initLightbox() {
    const cells = $$(".gcell");
    const lb     = $("#lightbox");
    const lbImg  = $("#lbImg");
    const lbCap  = $("#lbCaption");
    const closeB = $("#lbClose");
    const prevB  = $("#lbPrev");
    const nextB  = $("#lbNext");
    if (!lb || !cells.length) return;

    const data = cells.map((c) => ({ src: c.dataset.src, title: c.dataset.title || "" }));
    let index = 0;

    const show = (i) => {
      index = (i + data.length) % data.length;
      lbImg.src = data[index].src;
      lbImg.alt = data[index].title;
      lbCap.textContent = data[index].title;
    };
    const open = (i) => {
      show(i);
      lb.classList.add("is-open");
      lb.setAttribute("aria-hidden", "false");
      document.body.classList.add("no-scroll");
      closeB.focus();
    };
    const close = () => {
      lb.classList.remove("is-open");
      lb.setAttribute("aria-hidden", "true");
      document.body.classList.remove("no-scroll");
    };

    cells.forEach((c, i) => {
      c.setAttribute("role", "button");
      c.setAttribute("tabindex", "0");
      c.addEventListener("click", () => open(i));
      c.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(i); }
      });
    });

    closeB.addEventListener("click", close);
    prevB.addEventListener("click", () => show(index - 1));
    nextB.addEventListener("click", () => show(index + 1));
    lb.addEventListener("click", (e) => { if (e.target === lb) close(); });

    document.addEventListener("keydown", (e) => {
      if (!lb.classList.contains("is-open")) return;
      if (e.key === "Escape") close();
      // RTL-friendly arrows: ArrowLeft = next, ArrowRight = prev
      else if (e.key === "ArrowLeft") show(index + 1);
      else if (e.key === "ArrowRight") show(index - 1);
    });
  }

  /* ---------- 15. CONTACT FORM ---------- */
  function initForm() {
    const form    = $("#contactForm");
    const success = $("#formSuccess");
    if (!form) return;

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }

      const fd = new FormData(form);
      const name    = (fd.get("name")    || "").toString().trim();
      const phone   = (fd.get("phone")   || "").toString().trim();
      const email   = (fd.get("email")   || "").toString().trim();
      const type    = (fd.get("type")    || "").toString().trim();
      const message = (fd.get("message") || "").toString().trim();

      // Build a prefilled WhatsApp message from the form data.
      const lines = [
        "السلام عليكم، أرغب بالتواصل مع سوار الذهب.",
        `الاسم: ${name}`,
        `الجوال: ${phone}`,
        email   ? `البريد: ${email}` : "",
        `نوع الطلب: ${type}`,
        message ? `الرسالة: ${message}` : ""
      ].filter(Boolean);
      const waUrl = "https://wa.me/966550000000?text=" + encodeURIComponent(lines.join("\n"));

      if (success) {
        success.hidden = false;
        success.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "center" });
      }
      form.reset();

      window.open(waUrl, "_blank", "noopener");
      setTimeout(() => { if (success) success.hidden = true; }, 9000);
    });
  }

  /* ---------- 16. FOOTER YEAR ---------- */
  function initYear() {
    const y = $("#year");
    if (y) y.textContent = new Date().getFullYear();
  }

  /* ---------- INIT ALL ---------- */
  function init() {
    preloadAssets();
    initLoader();
    initVideo();
    initNavbar();
    initMobileMenu();
    initSmoothScroll();
    initReveal();
    initCounters();
    initScrollSpy();
    initBackToTop();
    initJourneyProgress();
    initParallax();
    initCursorGlow();
    initLightbox();
    initForm();
    initYear();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
