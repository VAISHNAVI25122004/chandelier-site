/* ==========================================================================
   AURELLE — main.js
   Load order: GSAP 3.12.5 + ScrollTrigger → AOS 2.3.4 → Lenis 1.1.13 → main.js
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- Environment flags ---------- */
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var desk = window.matchMedia('(hover:hover) and (min-width:992px)').matches;
  var hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  var motion = hasGsap && !reduce;
  var root = document.documentElement;

  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  /* ---------- Smooth scroll (Lenis) ---------- */
  var lenis = null;
  if (motion && typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({
      duration: 1.15,
      prevent: function (node) { return node.closest('[data-lenis-prevent]'); }
    });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    lenis.stop(); // held until the page loader lifts
  }

  function startSmooth() { if (lenis) lenis.start(); }

  /* ---------- Storage helpers (safe in private mode) ---------- */
  function readStore(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function writeStore(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* ignore */ } }

  /* ---------- Theme + direction toggles ---------- */
  var themeBtn = document.getElementById('themeToggle');
  var dirBtn = document.getElementById('dirToggle');

  var savedTheme = readStore('aurelle-theme');
  if (savedTheme) root.setAttribute('data-theme', savedTheme);
  var savedDir = readStore('aurelle-dir');
  if (savedDir) root.setAttribute('dir', savedDir);

  function syncThemeIcon() {
    if (!themeBtn) return;
    var icon = themeBtn.querySelector('i');
    var dark = root.getAttribute('data-theme') === 'dark';
    icon.className = dark ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
    themeBtn.setAttribute('aria-pressed', dark ? 'true' : 'false');
  }
  syncThemeIcon();

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      writeStore('aurelle-theme', next);
      syncThemeIcon();
    });
  }

  /* Text label: shows "RTL" in LTR mode and "LTR" in RTL mode */
  function syncDirLabel() {
    if (!dirBtn) return;
    var isRtl = root.getAttribute('dir') === 'rtl';
    dirBtn.textContent = isRtl ? 'LTR' : 'RTL';
    dirBtn.setAttribute('aria-pressed', isRtl ? 'true' : 'false');
    dirBtn.setAttribute('aria-label', isRtl ? 'Switch to left-to-right layout' : 'Switch to right-to-left layout');
  }
  syncDirLabel();

  if (dirBtn) {
    dirBtn.addEventListener('click', function () {
      var next = root.getAttribute('dir') === 'rtl' ? 'ltr' : 'rtl';
      root.setAttribute('dir', next);
      writeStore('aurelle-dir', next);
      syncDirLabel();
      if (hasGsap) ScrollTrigger.refresh();
    });
  }

  /* ---------- Header, mobile menu, back-to-top ---------- */
  var header = document.getElementById('siteHeader');
  var backTop = document.getElementById('backTop');
  var hero = document.querySelector('[data-hero]');
  var navToggle = document.getElementById('navToggle');

  if (navToggle && header) {
    navToggle.addEventListener('click', function () {
      var open = header.classList.toggle('nav-open');
      header.querySelectorAll('.has-dropdown.is-open').forEach(function (li) { li.classList.remove('is-open'); });
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      navToggle.querySelector('i').className = open ? 'fa-solid fa-xmark' : 'fa-solid fa-bars';
    });
    header.querySelectorAll('.main-nav a:not(.dropdown-toggle)').forEach(function (a) {
      a.addEventListener('click', function () {
        header.classList.remove('nav-open');
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.setAttribute('aria-label', 'Open menu');
        navToggle.querySelector('i').className = 'fa-solid fa-bars';
      });
    });
  }

  /* Home dropdown: opens on tap in the mobile/tablet menu (desktop uses hover/focus CSS) */
  if (header) {
    header.querySelectorAll('.has-dropdown').forEach(function (item) {
      var trigger = item.querySelector('.dropdown-toggle');
      if (!trigger) return;
      trigger.addEventListener('click', function (e) {
        if (!window.matchMedia('(max-width: 1279px)').matches) return;
        e.preventDefault();
        var open = item.classList.toggle('is-open');
        trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });
  }

  /* The page never scrolls sideways. Keyboard focus on off-screen cards can nudge the page
     sideways (the body hides overflow), which shifts the whole layout; snap it back. */
  var ticking = false;
  function onScroll() {
    if (window.pageXOffset) window.scrollTo(0, window.pageYOffset);
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.pageYOffset || document.documentElement.scrollTop;
      if (header) header.classList.toggle('scrolled', y > 40);
      /* Pages with a hero show the button once the hero has scrolled away; pages without one show it after 600px */
      /* Show once the reader has scrolled past the hero. Pinned heroes (home 1, home 2) stay on screen while they
         are pinned, so measure from the document position of the hero's end, not from its live rectangle. */
      if (backTop) {
        var heroEnd = hero ? hero.offsetTop + hero.offsetHeight : 0; /* no hero (404): always available */
        backTop.classList.toggle('show', y >= heroEnd - 40);
      }
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (backTop) {
    backTop.addEventListener('click', function () {
      if (lenis) lenis.scrollTo(0, { duration: 1.4 });
      else window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    });
  }

  /* ---------- Text splitting ---------- */
  function splitWords(el) {
    if (el.getAttribute('data-split-done')) return;
    var text = el.textContent.trim().replace(/\s+/g, ' ');
    el.setAttribute('aria-label', text);
    el.innerHTML = text.split(' ').map(function (w) {
      return '<span class="split-word" aria-hidden="true"><span>' + w + '</span></span>';
    }).join(' ');
    el.setAttribute('data-split-done', 'true');
  }
  document.querySelectorAll('[data-split]').forEach(splitWords);

  /* ---------- Reveal on scroll (IntersectionObserver, threshold 0.2, once) ---------- */
  var revealEls = document.querySelectorAll('[data-reveal]');
  if (reduce || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.2 });
    revealEls.forEach(function (el) { io.observe(el); });
  }

  /* ---------- AOS ---------- */
  if (window.AOS) {
    AOS.init({ duration: 900, once: true, offset: 60, easing: 'ease-out-cubic', disable: reduce });
  }

  /* ==========================================================================
     Interactions (always on — these are not motion)
     ========================================================================== */

  /* Tabs: bestsellers + style exploration */
  document.querySelectorAll('[data-tabs]').forEach(function (group) {
    var buttons = group.querySelectorAll('[data-tab]');
    var panels = group.querySelectorAll('[data-panel]');
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-tab');
        buttons.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        panels.forEach(function (p) {
          p.classList.toggle('is-active', p.getAttribute('data-panel') === key);
        });
        if (hasGsap) ScrollTrigger.refresh();
      });
    });
  });

  /* Forms: custom validation, no native browser bubbles */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function setError(input, message) {
    var field = input.closest('.field');
    input.setAttribute('aria-invalid', message ? 'true' : 'false');
    if (!field) return !message;
    field.classList.toggle('has-error', !!message);
    var err = field.querySelector('.field-error');
    if (err) err.textContent = message || '';
    return !message;
  }

  function validateInput(input) {
    var value = input.value.trim();
    var message = '';
    if (input.hasAttribute('data-required') && !value) {
      message = input.getAttribute('data-required') || 'This field is required.';
    } else if (input.type === 'email' && value && !EMAIL_RE.test(value)) {
      message = 'Please enter a valid email address, such as name@example.com.';
    } else if (input.hasAttribute('data-numeric') && value && (isNaN(Number(value)) || Number(value) <= 0)) {
      message = input.getAttribute('data-numeric') || 'Please enter a number.';
    } else if (input.hasAttribute('data-min') && value && value.length < Number(input.getAttribute('data-min'))) {
      message = 'Please enter at least ' + input.getAttribute('data-min') + ' characters.';
    }
    return setError(input, message);
  }

  document.querySelectorAll('form[data-validate]').forEach(function (form) {
    form.setAttribute('novalidate', '');
    var fields = form.querySelectorAll('input, textarea, select');

    fields.forEach(function (input) {
      input.addEventListener('blur', function () { validateInput(input); });
      input.addEventListener('input', function () {
        if (input.getAttribute('aria-invalid') === 'true') validateInput(input);
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var firstInvalid = null;
      var allValid = true;
      fields.forEach(function (input) {
        if (!validateInput(input)) {
          allValid = false;
          if (!firstInvalid) firstInvalid = input;
        }
      });
      var status = form.querySelector('.form-status');
      if (!allValid) {
        if (status) status.textContent = '';
        if (firstInvalid) firstInvalid.focus();
        return;
      }
      if (status) status.textContent = form.getAttribute('data-success') || 'Thank you. We will be in touch.';
      form.reset();
      fields.forEach(function (input) { setError(input, ''); });
    });
  });

  /* ==========================================================================
     Motion (GSAP) — skipped entirely under reduced motion
     ========================================================================== */

  /* Hero entrance — runs as the loader lifts */
  function heroIntro() {
    if (!hero || !motion) return;
    var media = hero.querySelector('.hero-media');
    var img = hero.querySelector('.hero-media .media');
    var tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    if (media) {
      tl.fromTo(media, { clipPath: 'inset(100% 0% 0% 0%)' },
        { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut' }, 0);
    }
    if (img) tl.fromTo(img, { scale: 1.25 }, { scale: 1, duration: 2.2 }, 0);
    tl.fromTo(hero.querySelectorAll('.split-word > span'), { yPercent: 110 },
      { yPercent: 0, duration: 1.2, stagger: 0.06 }, 0.55);
    tl.fromTo(hero.querySelectorAll('.hero-fade'), { opacity: 0, y: 24 },
      { opacity: 1, y: 0, duration: 1, stagger: 0.12 }, 1.1);
    tl.fromTo(hero.querySelectorAll('.scroll-cue'), { opacity: 0 },
      { opacity: 1, duration: 1 }, 1.6);
  }

  function initMotion() {
    /* Progress bar */
    var progress = document.querySelector('.scroll-progress');
    if (progress) {
      gsap.fromTo(progress, { scaleX: 0 }, {
        scaleX: 1, ease: 'none',
        scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 0.2 }
      });
    }

    /* Scrubbed parallax (desktop only) */
    if (desk) {
      gsap.utils.toArray('[data-speed]').forEach(function (el) {
        var s = parseFloat(el.getAttribute('data-speed')) || 8;
        gsap.fromTo(el, { yPercent: -s }, {
          yPercent: s, ease: 'none',
          scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true }
        });
      });
    }

    /* Image zoom: scale 1.3 → 1, scrubbed */
    gsap.utils.toArray('[data-zoom]').forEach(function (el) {
      var target = el.querySelector('.media') || el;
      gsap.fromTo(target, { scale: 1.3 }, {
        scale: 1, ease: 'none',
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'center center', scrub: true }
      });
    });

    /* Stacked cards: scale 0.92 / opacity 0.7 → 1 / 1, scrubbed */
    gsap.utils.toArray('[data-stack]').forEach(function (el) {
      gsap.fromTo(el, { scale: 0.92, opacity: 0.7 }, {
        scale: 1, opacity: 1, ease: 'none',
        scrollTrigger: { trigger: el, start: 'top 75%', end: 'top 25%', scrub: true }
      });
    });

    /* Split-text headings (once) */
    document.querySelectorAll('[data-split]').forEach(function (el) {
      if (hero && hero.contains(el)) return;
      gsap.fromTo(el.querySelectorAll('.split-word > span'), { yPercent: 110 }, {
        yPercent: 0, duration: 1, ease: 'expo.out', stagger: 0.05,
        scrollTrigger: { trigger: el, start: 'top 85%', once: true }
      });
    });

    /* Counters (once at top 90%) */
    document.querySelectorAll('[data-count]').forEach(function (el) {
      var target = parseFloat(el.getAttribute('data-count')) || 0;
      var obj = { v: 0 };
      ScrollTrigger.create({
        trigger: el, start: 'top 90%', once: true,
        onEnter: function () {
          gsap.to(obj, {
            v: target, duration: 1.8, ease: 'power2.out',
            onUpdate: function () { el.textContent = Math.round(obj.v).toLocaleString(); }
          });
        }
      });
    });

    /* Bars (once at top 90%) */
    document.querySelectorAll('[data-bar]').forEach(function (fill) {
      gsap.fromTo(fill, { scaleX: 0 }, {
        scaleX: 1, duration: 1.4, ease: 'expo.out',
        scrollTrigger: { trigger: fill, start: 'top 90%', once: true }
      });
    });

    /* Marquees: scroll velocity drives timeScale, eases back 6% per tick */
    var marquees = [];
    document.querySelectorAll('[data-marquee] .marquee-track').forEach(function (track) {
      marquees.push({
        tween: gsap.to(track, { xPercent: -50, ease: 'none', duration: 28, repeat: -1 }),
        current: 1
      });
    });
    if (marquees.length) {
      var lastY = window.pageYOffset || 0;
      var velocity = 0;
      gsap.ticker.add(function () {
        var y = window.pageYOffset || 0;
        velocity = y - lastY;
        lastY = y;
        marquees.forEach(function (m) {
          var target = 1 + Math.min(Math.abs(velocity), 25) * 0.35;
          m.current += (target - m.current) * 0.06;
          m.tween.timeScale(m.current);
        });
      });
    }

    /* Pinned horizontal gallery (desktop only) */
    var hs = document.querySelector('[data-hscroll]');
    var hsTrack = hs && hs.querySelector('.hs-track');
    /* The pin is created and removed as the screen size changes (a page that loads wide and is then
       narrowed must not keep the pin, or the layout shifts sideways on phones). */
    if (hs && hsTrack && gsap.matchMedia) {
      gsap.matchMedia().add('(hover: hover) and (min-width: 992px)', function () {
        var distance = function () { return Math.max(0, hsTrack.scrollWidth - window.innerWidth); };
        gsap.to(hsTrack, {
          x: function () { return -distance(); },
          ease: 'none',
          scrollTrigger: {
            trigger: hs, pin: true, scrub: 1, start: 'top top',
            end: function () { return '+=' + distance(); },
            invalidateOnRefresh: true, anticipatePin: 1
          }
        });
      });
    }

    /* Promise: the timeline line draws across as the steps scroll into view */
    var promiseFill = document.querySelector('.promise-fill');
    if (promiseFill) {
      gsap.fromTo(promiseFill, { scaleX: 0 }, {
        scaleX: 1, ease: 'none',
        scrollTrigger: { trigger: '.promise-track', start: 'top 75%', end: 'bottom 55%', scrub: true }
      });
    }

    /* Magnetic buttons + tilt frames (desktop hover only) */
    if (desk) {
      document.querySelectorAll('.magnetic').forEach(function (btn) {
        btn.addEventListener('mousemove', function (e) {
          var r = btn.getBoundingClientRect();
          var x = (e.clientX - r.left - r.width / 2) * 0.3;
          var y = (e.clientY - r.top - r.height / 2) * 0.3;
          btn.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
        });
        btn.addEventListener('mouseleave', function () { btn.style.transform = ''; });
      });

      document.querySelectorAll('.tilt-frame').forEach(function (frame) {
        frame.addEventListener('mousemove', function (e) {
          var r = frame.getBoundingClientRect();
          var px = (e.clientX - r.left) / r.width - 0.5;
          var py = (e.clientY - r.top) / r.height - 0.5;
          frame.style.transform = 'rotateY(' + (px * 6) + 'deg) rotateX(' + (-py * 6) + 'deg)';
          var img = frame.querySelector('.media');
          if (img) img.style.transform = 'scale(1.04)';
        });
        frame.addEventListener('mouseleave', function () {
          frame.style.transform = '';
          var img = frame.querySelector('.media');
          if (img) img.style.transform = '';
        });
      });
    }
  }

  /* Lighting guide hero video: play only while it is on screen; respect reduced motion */
  (function () {
    var vid = document.querySelector('.lg-hero-video');
    if (!vid) return;
    if (reduce) { vid.pause(); return; }
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { var p = vid.play(); if (p && p.catch) p.catch(function () {}); }
        else vid.pause();
      });
    }, { threshold: 0.15 });
    io.observe(vid);
  })();

  /* Loader lift → start smooth scroll, run hero intro */
  var loader = document.querySelector('.loader');
  var started = false;
  function startPage() {
    if (started) return;
    started = true;
    if (motion) {
      initMotion();
      heroIntro();
    }
    if (loader) loader.remove();
    startSmooth();
  }

  /* Put the hero in its hidden starting state before the loader lifts. Otherwise the finished hero is
     visible for a moment as the loader leaves, then snaps back and animates in a second time. */
  function primeHero() {
    if (!hero || !motion || !window.gsap) return;
    var media = hero.querySelector('.hero-media');
    var img = hero.querySelector('.hero-media .media');
    if (media) gsap.set(media, { clipPath: 'inset(100% 0% 0% 0%)' });
    if (img) gsap.set(img, { scale: 1.25 });
    gsap.set(hero.querySelectorAll('.split-word > span'), { yPercent: 110 });
    gsap.set(hero.querySelectorAll('.hero-fade'), { opacity: 0, y: 24 });
    gsap.set(hero.querySelectorAll('.scroll-cue'), { opacity: 0 });
  }
  primeHero();
  window.aurelleStartPage = startPage;

  function liftLoader() {
    if (!loader) { startPage(); return; }
    if (!motion) { startPage(); return; }
    gsap.to(loader, {
      yPercent: -100, duration: 0.9, ease: 'expo.inOut',
      onComplete: startPage
    });
  }

  if (document.readyState === 'complete') liftLoader();
  else window.addEventListener('load', liftLoader);

  /* Counters for reduced motion: show final numbers immediately */
  if (!motion) {
    document.querySelectorAll('[data-count]').forEach(function (el) {
      el.textContent = Number(el.getAttribute('data-count')).toLocaleString();
    });
  }


  /* ==========================================================================
     Shop: wishlist, cart, drawer, toast, quick-shop panels
     ========================================================================== */
  var CART_KEY = 'aurelle-cart';
  var WISH_KEY = 'aurelle-wish';
  var drawer = document.getElementById('drawer');
  var overlay = document.getElementById('drawerOverlay');
  var drawerList = document.getElementById('drawerList');
  var drawerTitle = document.getElementById('drawerTitle');
  var drawerTotal = document.getElementById('drawerTotal');
  var drawerMode = 'cart';

  function readJSON(key) {
    try {
      var v = JSON.parse(localStorage.getItem(key));
      return v && typeof v === 'object' ? v : {};
    } catch (e) { return {}; }
  }
  function saveJSON(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ } }
  function priceValue(text) { return Number(String(text).replace(/[^0-9.]/g, '')) || 0; }
  function money(n) { return '€ ' + n.toLocaleString('en-US'); }

  var cart = readJSON(CART_KEY);
  var wish = readJSON(WISH_KEY);

  function cartCount() { return Object.keys(cart).reduce(function (n, k) { return n + (cart[k].qty || 0); }, 0); }
  function wishCount() { return Object.keys(wish).length; }

  var toastEl = document.getElementById('toast');
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.id = 'toast';
    document.body.appendChild(toastEl);
  }
  toastEl.className = 'toast';
  toastEl.setAttribute('role', 'status');
  toastEl.setAttribute('aria-live', 'polite');
  var toastTimer = null;
  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-show'); }, 2200);
  }

  function renderShop() {
    var c = cartCount(), w = wishCount();
    document.querySelectorAll('[data-badge="cart"]').forEach(function (b) {
      b.textContent = c; b.setAttribute('data-zero', c ? 'false' : 'true');
    });
    document.querySelectorAll('[data-badge="wish"]').forEach(function (b) {
      b.textContent = w; b.setAttribute('data-zero', w ? 'false' : 'true');
    });
    document.querySelectorAll('[data-wish-id]').forEach(function (btn) {
      var on = !!wish[btn.getAttribute('data-wish-id')];
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      var icon = btn.querySelector('i');
      if (icon) icon.className = (on ? 'fa-solid' : 'fa-regular') + ' fa-heart';
    });
    if (drawer && drawer.classList.contains('is-open')) renderDrawer();
  }

  function removeItem(id) {
    if (drawerMode === 'cart') { delete cart[id]; saveJSON(CART_KEY, cart); }
    else { delete wish[id]; saveJSON(WISH_KEY, wish); }
    renderShop();
  }

  function renderDrawer() {
    if (!drawer) return;
    var isCart = drawerMode === 'cart';
    var store = isCart ? cart : wish;
    var ids = Object.keys(store);
    drawerTitle.textContent = isCart ? 'Your cart' : 'Your wishlist';
    drawerList.textContent = '';
    if (!ids.length) {
      var empty = document.createElement('li');
      empty.className = 'drawer-empty';
      empty.textContent = isCart ? 'Your cart is empty.' : 'Your wishlist is empty.';
      drawerList.appendChild(empty);
    }
    var total = 0;
    ids.forEach(function (id) {
      var item = store[id];
      var li = document.createElement('li');
      var left = document.createElement('div');
      var name = document.createElement('strong');
      name.textContent = item.name;
      left.appendChild(name);
      if (isCart) {
        var qty = document.createElement('span');
        qty.className = 'muted';
        qty.textContent = 'Qty ' + item.qty;
        left.appendChild(qty);
        total += priceValue(item.price) * item.qty;
      }
      var right = document.createElement('div');
      right.style.alignItems = 'flex-end';
      var price = document.createElement('span');
      price.textContent = item.price;
      right.appendChild(price);
      var rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'link-btn';
      rm.textContent = 'Remove';
      rm.addEventListener('click', function () { removeItem(id); });
      right.appendChild(rm);
      li.appendChild(left);
      li.appendChild(right);
      drawerList.appendChild(li);
    });
    drawerTotal.textContent = isCart
      ? 'Total ' + money(total)
      : ids.length + (ids.length === 1 ? ' piece saved' : ' pieces saved');
  }

  function openDrawer(mode) {
    if (!drawer) return;
    drawerMode = mode;
    renderDrawer();
    drawer.classList.add('is-open');
    overlay.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
  }
  function closeDrawer() {
    if (!drawer) return;
    drawer.classList.remove('is-open');
    overlay.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
  }

  document.addEventListener('click', function (e) {
    var wishBtn = e.target.closest('[data-wish-id]');
    if (wishBtn) {
      var wid = wishBtn.getAttribute('data-wish-id');
      if (wish[wid]) {
        delete wish[wid];
        toast('Removed from your wishlist');
      } else {
        wish[wid] = { name: wishBtn.getAttribute('data-name'), price: wishBtn.getAttribute('data-price') };
        toast('Saved to your wishlist');
      }
      saveJSON(WISH_KEY, wish);
      renderShop();
      return;
    }
    var addBtn = e.target.closest('[data-add-id]');
    if (addBtn) {
      var aid = addBtn.getAttribute('data-add-id');
      if (cart[aid]) cart[aid].qty += 1;
      else cart[aid] = { name: addBtn.getAttribute('data-name'), price: addBtn.getAttribute('data-price'), qty: 1 };
      saveJSON(CART_KEY, cart);
      renderShop();
      toast(addBtn.getAttribute('data-name') + ' added to your cart');
      return;
    }
    var opener = e.target.closest('[data-open-drawer]');
    if (opener) { openDrawer(opener.getAttribute('data-open-drawer')); return; }
    if (e.target.closest('[data-close-drawer]')) closeDrawer();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDrawer(); });

  /* Quick shop: one open panel at a time (tap, click or Enter) */
  document.querySelectorAll('.qs-strip').forEach(function (strip) {
    var slices = strip.querySelectorAll('.qs-slice');
    function toggleSlice(sl) {
      var willOpen = !sl.classList.contains('is-open');
      slices.forEach(function (s) { s.classList.remove('is-open'); });
      if (willOpen) sl.classList.add('is-open');
    }
    slices.forEach(function (sl) {
      sl.addEventListener('click', function (e) {
        if (e.target.closest('button')) return;
        toggleSlice(sl);
      });
      sl.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleSlice(sl); }
      });
    });
  });

  renderShop();


  /* Light Studio: live colour + brightness preview */
  var studio = document.getElementById('studio');
  if (studio) {
    var preview = document.getElementById('studioPreview');
    var studioLabel = document.getElementById('studioLabel');
    var studioName = document.getElementById('studioName');
    var studioKelvin = document.getElementById('studioKelvin');
    var studioHex = document.getElementById('studioHex');
    var studioRequest = document.getElementById('studioRequest');
    var brightness = document.getElementById('studioBrightness');
    var brightnessOut = document.getElementById('studioBrightnessOut');
    var customColour = document.getElementById('studioCustom');
    var swatches = Array.prototype.slice.call(studio.querySelectorAll('[data-swatch]'));

    function hexToRgb(hex) {
      var n = parseInt(hex.slice(1), 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(', ');
    }
    function setLight(name, kelvin, hex) {
      preview.style.setProperty('--light-rgb', hexToRgb(hex));
      studioLabel.textContent = kelvin ? name + ' \u00b7 ' + kelvin : name;
      studioName.textContent = name;
      studioKelvin.textContent = kelvin || 'Custom';
      studioHex.textContent = hex.toUpperCase();
      studioRequest.setAttribute('href', 'contact.html?finish=' + encodeURIComponent(name));
    }
    function setBrightness(v) {
      preview.style.setProperty('--intensity', (v / 100).toFixed(2));
      brightnessOut.textContent = v + '%';
    }
    function activate(btn) {
      swatches.forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }

    swatches.forEach(function (btn) {
      btn.addEventListener('click', function () {
        activate(btn);
        customColour.value = btn.getAttribute('data-hex');
        setLight(btn.getAttribute('data-name'), btn.getAttribute('data-kelvin'), btn.getAttribute('data-hex'));
      });
    });
    customColour.addEventListener('input', function () {
      swatches.forEach(function (b) { b.classList.remove('is-active'); b.setAttribute('aria-pressed', 'false'); });
      setLight('Custom', '', customColour.value);
    });
    brightness.addEventListener('input', function () { setBrightness(Number(brightness.value)); });
    preview.addEventListener('click', function () {
      var current = swatches.findIndex(function (b) { return b.classList.contains('is-active'); });
      swatches[(current + 1) % swatches.length].click();
    });

    setLight('Warm', '2700K', '#FFD9A0');
    setBrightness(Number(brightness.value));
  }


  /* Quick shop spotlight: hover (fine pointers) or click/tap to switch product */
  document.querySelectorAll('[data-spot]').forEach(function (root) {
    var thumbs = Array.prototype.slice.call(root.querySelectorAll('[data-target]'));
    var items = root.querySelectorAll('[data-item]');
    function activate(id) {
      thumbs.forEach(function (t) {
        var on = t.getAttribute('data-target') === id;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      items.forEach(function (it) { it.classList.toggle('is-active', it.getAttribute('data-item') === id); });
    }
    var hoverDevice = window.matchMedia('(hover: hover)').matches;
    thumbs.forEach(function (t) {
      t.addEventListener('click', function () { activate(t.getAttribute('data-target')); });
      if (hoverDevice) t.addEventListener('pointerenter', function () { activate(t.getAttribute('data-target')); });
    });
  });


  /* The Edit: auto-scrolling shingle rail. The card at the centre opens. */
  document.querySelectorAll('[data-shingle]').forEach(function (rail) {
    var track = rail.querySelector('.shingle-track');
    if (!track) return;
    /* Focus on a card that sits off-screen must not scroll the rail sideways; the track moves itself */
    rail.addEventListener('scroll', function () { if (rail.scrollLeft) rail.scrollLeft = 0; }, { passive: true });
    var originals = Array.prototype.slice.call(track.querySelectorAll('[data-frame]'));
    var dots = Array.prototype.slice.call(document.querySelectorAll('[data-dot]'));
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var hoverDevice = window.matchMedia('(hover: hover)').matches;
    var SPEED = 36; // px per second
    var state = { x: 0, target: null, paused: false, active: -1, setWidth: 0, resumeTimer: null, lastT: null };

    /* Clone the set once so the loop has no gap. Clones keep the same order. */
    originals.forEach(function (f, i) {
      var c = f.cloneNode(true);
      c.classList.add('is-clone');
      c.setAttribute('aria-hidden', 'true');
      if (i === 0) c.setAttribute('data-clone-start', '');
      c.querySelectorAll('button, [tabindex]').forEach(function (el) { el.setAttribute('tabindex', '-1'); });
      track.appendChild(c);
    });
    var all = Array.prototype.slice.call(track.querySelectorAll('[data-frame]'));

    function measure() {
      var start = track.querySelector('[data-clone-start]');
      state.setWidth = start ? start.offsetLeft : 0;
    }
    function apply() { track.style.transform = 'translate3d(' + state.x.toFixed(2) + 'px,0,0)'; }
    function normalise() {
      var w = state.setWidth;
      if (!w) return;
      while (state.x <= -w) state.x += w;
      while (state.x > 0) state.x -= w;
    }
    function setActive(index) {
      if (index === state.active) return;
      state.active = index;
      all.forEach(function (f) { f.classList.toggle('is-open', Number(f.getAttribute('data-index')) === index); });
      dots.forEach(function (d) { d.classList.toggle('is-active', Number(d.getAttribute('data-dot-index')) === index); });
    }
    function detect() {
      var mid = rail.clientWidth / 2;
      var best = state.active, bestDist = Infinity;
      all.forEach(function (f) {
        var centre = f.offsetLeft + state.x + f.offsetWidth / 2;
        var dist = Math.abs(centre - mid);
        if (dist < bestDist) { bestDist = dist; best = Number(f.getAttribute('data-index')); }
      });
      setActive(best);
    }
    function pause(ms) {
      state.paused = true;
      clearTimeout(state.resumeTimer);
      state.resumeTimer = setTimeout(function () { state.paused = false; }, ms);
    }
    function centerOn(index) {
      var w = state.setWidth;
      var f = originals[index];
      if (!w || !f) return;
      var mid = rail.clientWidth / 2;
      var delta = mid - (f.offsetLeft + f.offsetWidth / 2) - state.x;
      delta = ((delta % w) + w + w / 2) % w - w / 2; // shortest way round the loop
      if (reduce) { state.x += delta; normalise(); apply(); }
      else { state.target = state.x + delta; }
      pause(4500);
      setActive(index);
    }

    function step(t) {
      if (state.lastT === null) state.lastT = t;
      var dt = Math.min(0.05, (t - state.lastT) / 1000);
      state.lastT = t;
      if (state.target !== null) {
        state.x += (state.target - state.x) * (1 - Math.exp(-dt * 7));
        if (Math.abs(state.target - state.x) < 0.3) { state.x = state.target; state.target = null; }
        normalise(); apply();
      } else if (!reduce && !state.paused && state.setWidth) {
        state.x -= SPEED * dt;
        normalise(); apply();
      }
      detect();
      requestAnimationFrame(step);
    }

    rail.addEventListener('focusin', function () { state.paused = true; clearTimeout(state.resumeTimer); });
    rail.addEventListener('focusout', function () { state.paused = false; });

    all.forEach(function (f) {
      f.addEventListener('click', function (e) {
        if (e.target.closest('button')) return;
        centerOn(Number(f.getAttribute('data-index')));
      });
      f.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); centerOn(Number(f.getAttribute('data-index'))); }
      });
    });
    dots.forEach(function (d) {
      d.addEventListener('click', function () { centerOn(Number(d.getAttribute('data-dot-index'))); });
    });
    window.addEventListener('resize', function () { measure(); normalise(); apply(); });

    measure();
    state.x = 0;
    centerOn(1);
    state.x = state.target !== null ? state.target : state.x;
    state.target = null;
    normalise(); apply();
    requestAnimationFrame(step);
  });

  /* Refresh ScrollTrigger and AOS once everything has loaded */
  window.addEventListener('load', function () {
    if (hasGsap) ScrollTrigger.refresh();
    if (window.AOS) AOS.refresh();
  });
})();

/* ==========================================================================
   Scroll animations for text and images (fade/blur up for text, wipe-in for images).
   Elements already animated by other code are skipped.
   ========================================================================== */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SKIP = '.hero, .campaign, .promise, .site-header, .site-footer, .drawer, ' +
    '[data-stack], [data-hscroll], [data-shingle], [data-spot], [data-speed], [data-zoom], [data-tilt], ' +
    '[data-reveal], [data-aos], [data-split], .marquee, .studio-preview';
  var TARGETS = 'main .section p, main .section h2, main .section h3, main .section .eyebrow, main .section .lead, main .section .media';

  var list = [];
  document.querySelectorAll(TARGETS).forEach(function (el) {
    if (el.hasAttribute('data-scroll-done') || el.closest(SKIP)) return;
    el.setAttribute('data-scroll-done', '');
    if (el.classList.contains('media')) el.setAttribute('data-scroll-img', '');
    else el.setAttribute('data-scroll', '');
    var i = Array.prototype.indexOf.call(el.parentNode.children, el) % 4;
    el.style.transitionDelay = (i * 90) + 'ms';
    list.push(el);
  });

  if (reduce || !('IntersectionObserver' in window)) {
    list.forEach(function (el) { el.classList.add('is-scrolled'); });
    return;
  }

  var io = new IntersectionObserver(function (entries, obs) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-scrolled');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
  list.forEach(function (el) { io.observe(el); });
})();

/* ==========================================================================
   ABOUT PAGE — interactions and motion. Self-contained; respects reduced motion.
   ========================================================================== */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  var canHover = window.matchMedia('(hover: hover) and (min-width: 992px)').matches;
  var motion = !reduce;

  /* 1 · Hero: dust motes + cursor light */
  var hero = document.querySelector('.ab-hero');
  var dust = document.querySelector('.ab-dust');
  if (dust && motion) {
    for (var i = 0; i < 26; i++) {
      var m = document.createElement('i');
      m.style.setProperty('--x', (Math.random() * 100).toFixed(1));
      m.style.setProperty('--s', (2 + Math.random() * 4).toFixed(1) + 'px');
      m.style.setProperty('--t', (9 + Math.random() * 12).toFixed(1) + 's');
      m.style.setProperty('--d', (-Math.random() * 14).toFixed(1) + 's');
      m.style.setProperty('--dx', (Math.random() * 120 - 60).toFixed(0));
      dust.appendChild(m);
    }
  }
  if (hero && canHover && motion) {
    hero.addEventListener('pointerenter', function () { hero.classList.add('is-hover'); });
    hero.addEventListener('pointerleave', function () { hero.classList.remove('is-hover'); });
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      hero.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
  }

  /* 2 · Philosophy: principle cards rise in; the quote's spotlight follows the pointer */
  var mf = document.querySelector('[data-mf]');
  if (mf) {
    if (!motion || !('IntersectionObserver' in window)) {
      mf.classList.add('is-in');
    } else {
      var mfIO = new IntersectionObserver(function (entries, obs) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add('is-in'); obs.unobserve(e.target); }
        });
      }, { threshold: 0.25 });
      mfIO.observe(mf);
    }
  }
  var spQuote = document.querySelector('.ab-sp-quote');
  if (spQuote && canHover && motion) {
    spQuote.addEventListener('pointermove', function (e) {
      var r = spQuote.getBoundingClientRect();
      spQuote.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      spQuote.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    }, { passive: true });
    spQuote.addEventListener('pointerleave', function () {
      spQuote.style.setProperty('--mx', '50%');
      spQuote.style.setProperty('--my', '190%');
    });
  }
  if (canHover && motion) {
    document.querySelectorAll('.ab-card').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty('--px', (e.clientX - r.left) + 'px');
        card.style.setProperty('--py', (e.clientY - r.top) + 'px');
      }, { passive: true });
    });
  }

  /* 3 · Heritage: the chandelier's halo and sparkles build as each chapter is reached */
  var hx = document.querySelector('[data-hx]');
  if (hx) {
    var hxItems = hx.querySelectorAll('.ab-hx-item');
    var hxImg = hx.querySelector('.ab-hx-img');
    var hxStage = hx.querySelector('.ab-hx-stage');
    var hxYear = document.getElementById('hxYear');
    var hxLabel = document.getElementById('hxLabel');
    var hxCur = -1;

    function setChapter(i) {
      if (i === hxCur) return;
      hxCur = i;
      hxItems.forEach(function (el, k) { el.classList.toggle('is-active', k === i); });
      if (hxYear) hxYear.textContent = hxItems[i].getAttribute('data-year');
      if (hxLabel) hxLabel.textContent = hxItems[i].getAttribute('data-label');
      var glow = (i + 1) / hxItems.length;
      if (hxStage) hxStage.style.setProperty('--glow', glow.toFixed(2));
      if (hxImg) hxImg.style.setProperty('--o', (0.3 + glow * 0.7).toFixed(2));
    }
    var hxTicking = false;
    function updateHx() {
      var anchor = window.innerHeight * 0.55;
      var idx = 0;
      hxItems.forEach(function (el, k) { if (el.getBoundingClientRect().top < anchor) idx = k; });
      setChapter(idx);
    }
    window.addEventListener('scroll', function () {
      if (hxTicking) return;
      hxTicking = true;
      requestAnimationFrame(function () { updateHx(); hxTicking = false; });
    }, { passive: true });
    window.addEventListener('resize', updateHx);
    updateHx();

    /* Pointer tilt on the chandelier (desktop) */
  }

  /* 4 · Atelier floor plan: pick a room from the list or the plan */
  var atelier = document.querySelector('.ab-atelier');
  if (atelier) {
    var roomBtns = atelier.querySelectorAll('.ab-room-btn');
    var rooms = atelier.querySelectorAll('.ab-room');
    var bulbs = atelier.querySelectorAll('.ab-bulb');
    var pulses = atelier.querySelectorAll('.ab-pulse');
    var descs = atelier.querySelectorAll('.ab-room-desc');
    function setRoom(key) {
      roomBtns.forEach(function (b) {
        var on = b.getAttribute('data-room') === key;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      rooms.forEach(function (r) { r.classList.toggle('is-active', r.getAttribute('data-room') === key); });
      bulbs.forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-room') === key); });
      pulses.forEach(function (p) { p.classList.toggle('is-on', p.getAttribute('data-room') === key); });
      descs.forEach(function (d) { d.classList.toggle('is-active', d.getAttribute('data-room') === key); });
    }
    roomBtns.forEach(function (b) {
      b.addEventListener('click', function () { setRoom(b.getAttribute('data-room')); });
      if (canHover) b.addEventListener('mouseenter', function () { setRoom(b.getAttribute('data-room')); });
    });
    rooms.forEach(function (r) {
      r.addEventListener('click', function () { setRoom(r.getAttribute('data-room')); });
      r.setAttribute('tabindex', '0');
      r.setAttribute('role', 'button');
      r.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setRoom(r.getAttribute('data-room')); }
      });
    });
    setRoom('glass');
  }

  /* 5 · Process: an expanding light-panel fold. The active panel warms up and reveals its text */
  var fold = document.querySelector('[data-fold]');
  if (fold) {
    var foldPanels = fold.querySelectorAll('.ab-panel');
    function setFold(i) {
      foldPanels.forEach(function (p, k) {
        var on = k === i;
        p.classList.toggle('is-active', on);
        p.setAttribute('aria-expanded', on ? 'true' : 'false');
      });
    }
    var canHoverFold = window.matchMedia && window.matchMedia('(hover: hover) and (min-width: 992px)').matches;
    foldPanels.forEach(function (p, k) {
      p.addEventListener('click', function () { setFold(k); });
      p.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setFold(k); }
      });
      if (canHoverFold) p.addEventListener('mouseenter', function () { setFold(k); });
    });
  }

  /* 6 · Numbers: the drops fill with light and the counters run, once, when the row is seen */
  var ndRow = document.querySelector('[data-nd-row]');
  if (ndRow) {
    var ndItems = ndRow.querySelectorAll('.ab-nd-item');
    function fillDrop(item, delay) {
      var num = item.querySelector('.ab-nd-num');
      var liquid = item.querySelector('.nd-glow');
      var pct = parseFloat(num.getAttribute('data-fill')) || 0;
      var target = parseFloat(num.getAttribute('data-nd')) || 0;
      function go() {
        if (liquid) liquid.style.transform = 'translateY(' + ((1 - pct) * 150).toFixed(1) + 'px)';
        if (!motion) { num.textContent = target.toLocaleString('en-US'); return; }
        var start = null, dur = 2200;
        function step(ts) {
          if (!start) start = ts;
          var t = Math.min(1, (ts - start) / dur);
          var eased = 1 - Math.pow(1 - t, 3);
          num.textContent = Math.round(target * eased).toLocaleString('en-US');
          if (t < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      }
      setTimeout(go, delay);
    }
    function revealRow() {
      ndRow.classList.add('is-in');
      ndItems.forEach(function (item, k) { fillDrop(item, motion ? k * 200 : 0); });
    }
    if (!motion || !('IntersectionObserver' in window)) {
      revealRow();
    } else {
      var ndIO = new IntersectionObserver(function (entries, obs) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { revealRow(); obs.unobserve(e.target); }
        });
      }, { threshold: 0.3 });
      ndIO.observe(ndRow);
    }
  }

  /* 8 · Makers: flip on tap/click (hover handled in CSS on desktop) */
  document.querySelectorAll('.ab-flip').forEach(function (card) {
    card.addEventListener('click', function () {
      var on = card.classList.toggle('is-flipped');
      card.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  });

  /* 9 · Prisms: edge refracts toward the pointer (desktop) */
  if (canHover && motion) {
    document.querySelectorAll('.ab-prism').forEach(function (p) {
      p.addEventListener('pointermove', function (e) {
        var r = p.getBoundingClientRect();
        p.style.setProperty('--px', (e.clientX - r.left) + 'px');
        p.style.setProperty('--py', (e.clientY - r.top) + 'px');
      }, { passive: true });
    });
  }
})();

/* ==========================================================================
   PRODUCTS — catalogue, filters, product sheet. Runs only on products.html.
   Cart + wishlist use the shared contract in this file (data-add-id,
   data-wish-id), so the drawer and badges stay in sync.
   ========================================================================== */
(function () {
  'use strict';
  var grid = document.getElementById('shopGrid');
  if (!grid) return;

  var ROOMS = { living: 'Living room', dining: 'Dining room', bedroom: 'Bedroom', foyer: 'Foyer', stairwell: 'Stairwell' };
  var STYLES = { classic: 'Classical', contemporary: 'Contemporary', organic: 'Organic' };
  var TYPES = { chandelier: 'Chandelier', pendant: 'Pendant', wall: 'Wall light', table: 'Table & floor' };
  var WISH_KEY = 'aurelle-wish';

  var PRODUCTS = [
    {
      id: 'p-aurora', name: 'Aurora Cascade Chandelier', type: 'chandelier', rooms: ['living'], style: 'classic',
      base: 2340, img: '../assets/images/pexels-artbovich-6508354.webp',
      short: 'Nine arms of hand-cut crystal over a brushed brass frame.',
      desc: 'A statement chandelier for a living room or double-height hall. Every crystal is cut by hand and hung on a frame that can be re-finished for decades.',
      sizes: [
        { k: 's', l: '60 cm', d: 0, dims: 'Ø 60 cm × H 80 cm' },
        { k: 'm', l: '80 cm', d: 420, dims: 'Ø 80 cm × H 95 cm' },
        { k: 'l', l: '100 cm', d: 860, dims: 'Ø 100 cm × H 110 cm' }
      ],
      finishes: [
        { k: 'brass', l: 'Patinated brass', c: '#B99A70' },
        { k: 'nickel', l: 'Satin nickel', c: '#C9C6BF' },
        { k: 'iron', l: 'Blackened iron', c: '#39332D' }
      ],
      light: '9 × E14 LED, 2700K, dimmable', materials: 'Lead-free crystal, solid brass', weight: '11 kg (80 cm)',
      highlights: ['Hand-cut lead-free crystal', 'Frame can be re-finished', 'Dimmable 2700K LED included']
    },
    {
      id: 'p-ember', name: 'Ember Glass Pendant', type: 'pendant', rooms: ['dining'], style: 'contemporary',
      base: 390, img: '../assets/images/glass-smoked.webp',
      short: 'A single hand-blown glass shade that glows warm over the table.',
      desc: 'Blown in our glassroom, each shade has its own subtle variation in tone. Hangs on a fine cable that adjusts to your table height.',
      sizes: [
        { k: 's', l: '20 cm', d: 0, dims: 'Ø 20 cm × H 28 cm' },
        { k: 'm', l: '30 cm', d: 110, dims: 'Ø 30 cm × H 36 cm' }
      ],
      finishes: [
        { k: 'amber', l: 'Amber glass', c: '#D9A066' },
        { k: 'smoke', l: 'Smoked glass', c: '#6B5B4B' },
        { k: 'opal', l: 'Opal glass', c: '#EFE7DA' }
      ],
      light: 'E27 LED, 2700K, dimmable', materials: 'Hand-blown glass, brass hardware', weight: '1.6 kg (30 cm)',
      highlights: ['Hand-blown, one of a kind tone', 'Adjustable cable up to 150 cm', 'Bulb supplied']
    },
    {
      id: 'p-halo', name: 'Halo Wall Sconce', type: 'wall', rooms: ['bedroom'], style: 'organic',
      base: 280, img: '../assets/images/round-mirror.webp',
      short: 'A soft ring of light for reading and bedside calm.',
      desc: 'A linen shade with a brass arm that swings out of the way. Fits beside a bed without taking up table space.',
      sizes: [
        { k: 's', l: 'Single', d: 0, dims: 'W 22 cm × D 18 cm × H 30 cm' },
        { k: 'd', l: 'Pair', d: 480, dims: 'Two units, W 22 cm × D 18 cm × H 30 cm each' }
      ],
      finishes: [
        { k: 'brass', l: 'Patinated brass', c: '#B99A70' },
        { k: 'linen', l: 'Natural linen', c: '#D9CFC0' }
      ],
      light: 'G9 LED, 2700K, switch on the arm', materials: 'Solid brass arm, linen shade', weight: '0.9 kg each',
      highlights: ['Swing arm, no table needed', 'Integrated switch', 'Wired for hard-wiring or plug-in']
    },
    {
      id: 'p-atelier-lamp', name: 'Atelier Brass Table Lamp', type: 'table', rooms: ['living'], style: 'classic',
      base: 420, img: '../assets/images/pexels-rebornfilmes-28747090.webp',
      short: 'Turned brass base with a pleated linen shade.',
      desc: 'Turned on our lathes and finished by hand. A quiet piece for a console or side table that gets better with age.',
      sizes: [
        { k: 's', l: 'Compact', d: 0, dims: 'Ø 30 cm × H 52 cm' },
        { k: 'l', l: 'Tall', d: 130, dims: 'Ø 34 cm × H 66 cm' }
      ],
      finishes: [
        { k: 'brass', l: 'Patinated brass', c: '#B99A70' },
        { k: 'nickel', l: 'Satin nickel', c: '#C9C6BF' }
      ],
      light: 'E27 LED, 2700K, dimmable', materials: 'Solid brass, pleated linen shade', weight: '2.4 kg (compact)',
      highlights: ['Turned solid brass base', 'Pleated linen shade included', 'Finish can be restored']
    },
    {
      id: 'p-opal', name: 'Opal Foyer Chandelier', type: 'chandelier', rooms: ['foyer'], style: 'classic',
      base: 1980, img: '../assets/images/pexels-ian-panelo-12024171.webp',
      short: 'Opal glass petals that scatter light across a foyer ceiling.',
      desc: 'Designed for entrance halls where the first impression matters. The opal glass diffuses light into a soft, even wash.',
      sizes: [
        { k: 'm', l: '70 cm', d: 0, dims: 'Ø 70 cm × H 90 cm' },
        { k: 'l', l: '90 cm', d: 520, dims: 'Ø 90 cm × H 110 cm' }
      ],
      finishes: [
        { k: 'brass', l: 'Patinated brass', c: '#B99A70' },
        { k: 'iron', l: 'Blackened iron', c: '#39332D' }
      ],
      light: '12 × E14 LED, 2700K, dimmable', materials: 'Opal glass, solid brass', weight: '13 kg (70 cm)',
      highlights: ['Opal glass diffuses light evenly', 'Suits double-height ceilings', 'Dimmable LED included']
    },
    {
      id: 'p-stair', name: 'Stair Cascade Pendant', type: 'pendant', rooms: ['stairwell'], style: 'contemporary',
      base: 1150, img: '../assets/images/spiral-pendant.webp',
      short: 'A tall, slim cascade made to follow a staircase.',
      desc: 'Staggered glass drops hang at different heights so the light falls down the stairs. Installed on a slim cable with a ceiling canopy.',
      sizes: [
        { k: 'm', l: '3 tiers', d: 0, dims: 'Ø 40 cm × H 150 cm (drop adjustable)' },
        { k: 'l', l: '5 tiers', d: 640, dims: 'Ø 40 cm × H 220 cm (drop adjustable)' }
      ],
      finishes: [
        { k: 'nickel', l: 'Satin nickel', c: '#C9C6BF' },
        { k: 'brass', l: 'Patinated brass', c: '#B99A70' }
      ],
      light: 'Integrated LED, 2700K, dimmable', materials: 'Glass drops, metal frame', weight: '6 kg (3 tiers)',
      highlights: ['Drop adjustable on site', 'Built-in LED, no bulbs to change', 'Installation guide included']
    },
    {
      id: 'p-lumen', name: 'Lumen Wall Pair', type: 'wall', rooms: ['bedroom'], style: 'contemporary',
      base: 540, img: '../assets/images/edison-bulbs.webp',
      short: 'Two slim wall lights with a sculpted glass diffuser.',
      desc: 'A pair that reads as one piece above a headboard. The diffuser softens the light so it never glares.',
      sizes: [
        { k: 's', l: 'Pair, short', d: 0, dims: 'Each: W 12 cm × D 10 cm × H 40 cm' },
        { k: 'l', l: 'Pair, tall', d: 160, dims: 'Each: W 12 cm × D 10 cm × H 60 cm' }
      ],
      finishes: [
        { k: 'nickel', l: 'Satin nickel', c: '#C9C6BF' },
        { k: 'iron', l: 'Blackened iron', c: '#39332D' }
      ],
      light: 'Integrated LED, 2700K, dimmable', materials: 'Frosted glass, steel', weight: '1.2 kg each',
      highlights: ['Sold as a pair', 'Integrated LED', 'Hardwired with backplate']
    },
    {
      id: 'p-dune', name: 'Dune Pendant', type: 'pendant', rooms: ['dining'], style: 'organic',
      base: 610, img: '../assets/images/pexels-fatih-guney-337108406-18699411.webp',
      short: 'A soft, sculpted shade in natural linen over an oak-ring frame.',
      desc: 'Relaxed, handmade and calm. The linen diffuses light gently over the table, and the oak ring keeps the shape true.',
      sizes: [
        { k: 'm', l: '45 cm', d: 0, dims: 'Ø 45 cm × H 35 cm' },
        { k: 'l', l: '60 cm', d: 240, dims: 'Ø 60 cm × H 45 cm' }
      ],
      finishes: [
        { k: 'linen', l: 'Natural linen', c: '#D9CFC0' },
        { k: 'charcoal', l: 'Charcoal linen', c: '#6B5B4B' }
      ],
      light: 'E27 LED, 2700K, dimmable', materials: 'Linen shade, oak ring', weight: '2.1 kg (45 cm)',
      highlights: ['Hand-stretched linen shade', 'Oak ring frame', 'Bulb supplied']
    },
    {
      id: 'p-linen', name: 'Linen Drum Floor Lamp', type: 'table', rooms: ['living'], style: 'organic',
      base: 360, img: '../assets/images/drum-shades.webp',
      short: 'A tall drum shade on a slim matt-black stem.',
      desc: 'A floor lamp that fills a corner without crowding it. The linen drum gives warm, even light for reading.',
      sizes: [
        { k: 's', l: '140 cm', d: 0, dims: 'Ø 40 cm × H 140 cm' },
        { k: 'l', l: '160 cm', d: 70, dims: 'Ø 45 cm × H 160 cm' }
      ],
      finishes: [
        { k: 'linen', l: 'Natural linen', c: '#D9CFC0' },
        { k: 'charcoal', l: 'Charcoal linen', c: '#6B5B4B' }
      ],
      light: 'E27 LED, 2700K, dimmable, foot switch', materials: 'Linen shade, steel stem', weight: '3.8 kg (140 cm)',
      highlights: ['Foot switch on the base', 'Fills a corner with warm light', 'Bulb supplied']
    },
    {
      id: 'p-gallery', name: 'Gallery Cluster Pendant', type: 'pendant', rooms: ['dining'], style: 'classic',
      base: 1240, img: '../assets/images/pexels-nathalie-swolfs-2156947351-35821698.webp',
      short: 'Three glass globes on a brass bar for long tables.',
      desc: 'Designed to hang over a long dining table. The three globes can be set at different heights to suit the table.',
      sizes: [
        { k: 'm', l: '120 cm bar', d: 0, dims: 'W 120 cm × H 40 cm (drop adjustable)' },
        { k: 'l', l: '160 cm bar', d: 360, dims: 'W 160 cm × H 40 cm (drop adjustable)' }
      ],
      finishes: [
        { k: 'brass', l: 'Patinated brass', c: '#B99A70' },
        { k: 'nickel', l: 'Satin nickel', c: '#C9C6BF' }
      ],
      light: '3 × E27 LED, 2700K, dimmable', materials: 'Blown glass, solid brass bar', weight: '5.2 kg (120 cm)',
      highlights: ['Suits long dining tables', 'Globes set at different heights', 'Bulbs supplied']
    }
  ];

  var STATE = { room: '', style: '', type: '', sort: 'featured' };
  var cur = null, sizeK = '', finK = '', qty = 1, lastTrigger = null;

  function fmt(n) { return '€ ' + n.toLocaleString('en-US'); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }
  function byId(id) { for (var i = 0; i < PRODUCTS.length; i++) if (PRODUCTS[i].id === id) return PRODUCTS[i]; return null; }
  function findSize(p, k) { for (var i = 0; i < p.sizes.length; i++) if (p.sizes[i].k === k) return p.sizes[i]; return p.sizes[0]; }
  function findFinish(p, k) { for (var i = 0; i < p.finishes.length; i++) if (p.finishes[i].k === k) return p.finishes[i]; return p.finishes[0]; }

  function readStore(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }

  /* ---------- Filters + sort ---------- */
  function readUrl() {
    var q = new URLSearchParams(window.location.search);
    STATE.room = q.get('room') || '';
    STATE.style = q.get('style') || '';
    STATE.type = q.get('type') || '';
  }
  function visibleList() {
    var list = PRODUCTS.filter(function (p) {
      return (!STATE.room || p.rooms.indexOf(STATE.room) > -1) &&
             (!STATE.style || p.style === STATE.style) &&
             (!STATE.type || p.type === STATE.type);
    });
    if (STATE.sort === 'price-asc') list.sort(function (a, b) { return a.base - b.base; });
    if (STATE.sort === 'price-desc') list.sort(function (a, b) { return b.base - a.base; });
    if (STATE.sort === 'name') list.sort(function (a, b) { return a.name.localeCompare(b.name); });
    return list;
  }
  function syncChips() {
    document.querySelectorAll('[data-filter]').forEach(function (b) {
      var key = b.getAttribute('data-filter');
      var on = (STATE[key] || '') === (b.getAttribute('data-value') || '');
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function updateUrl() {
    var q = new URLSearchParams();
    if (STATE.room) q.set('room', STATE.room);
    if (STATE.style) q.set('style', STATE.style);
    if (STATE.type) q.set('type', STATE.type);
    var s = q.toString();
    try { window.history.replaceState(null, '', window.location.pathname + (s ? '?' + s + '#shop' : '')); } catch (e) { /* file:// may refuse; filters still work */ }
  }

  /* ---------- Cards ---------- */
  function cardHTML(p) {
    var s = p.sizes[0], f = p.finishes[0];
    var id = p.id + '__' + s.k + '__' + f.k;
    var name = p.name + ' · ' + s.l + ', ' + f.l;
    var saved = !!readStore(WISH_KEY)[id];
    return '<article class="pp-card">' +
      '<button class="pp-media" type="button" data-open="' + p.id + '" aria-label="View details: ' + esc(p.name) + '"><img src="' + p.img + '" alt="" loading="lazy"></button>' +
      '<button class="pp-wish' + (saved ? ' is-on' : '') + '" type="button" data-wish-id="' + id + '" data-name="' + esc(name) + '" data-price="' + fmt(p.base) + '" aria-label="Save ' + esc(p.name) + ' to wishlist" aria-pressed="' + (saved ? 'true' : 'false') + '"><i class="' + (saved ? 'fa-solid' : 'fa-regular') + ' fa-heart" aria-hidden="true"></i></button>' +
      '<div class="pp-body">' +
        '<span class="pp-cat">' + TYPES[p.type] + ' · ' + STYLES[p.style] + '</span>' +
        '<h3 class="pp-name"><button type="button" data-open="' + p.id + '">' + esc(p.name) + '</button></h3>' +
        '<p class="pp-short">' + esc(p.short) + '</p>' +
        '<div class="pp-foot"><strong class="pp-price">' + fmt(p.base) + '</strong><span class="pp-opts">' + p.sizes.length + ' sizes · ' + p.finishes.length + ' finishes</span></div>' +
        '<div class="pp-actions">' +
          '<button class="btn btn--dark" type="button" data-open="' + p.id + '">View details</button>' +
          '<button class="btn btn--gold" type="button" data-add-id="' + id + '" data-name="' + esc(name) + '" data-price="' + fmt(p.base) + '">Add to cart</button>' +
        '</div>' +
      '</div></article>';
  }

  function render() {
    var list = visibleList();
    grid.innerHTML = list.map(cardHTML).join('');
    var count = document.getElementById('shopCount');
    if (count) count.textContent = list.length + (list.length === 1 ? ' piece' : ' pieces');
    var empty = document.getElementById('shopEmpty');
    if (empty) empty.hidden = list.length > 0;
    var sel = document.getElementById('shopSort');
    if (sel) sel.value = STATE.sort;
    syncChips();
    updateUrl();
  }

  document.addEventListener('click', function (e) {
    var chip = e.target.closest('[data-filter]');
    if (chip && chip.closest('.pp-filters')) {
      var key = chip.getAttribute('data-filter');
      STATE[key] = chip.getAttribute('data-value') || '';
      render();
    }
  });
  var sortSel = document.getElementById('shopSort');
  if (sortSel) sortSel.addEventListener('change', function () { STATE.sort = sortSel.value; render(); });

  /* ---------- Product sheet ---------- */
  var modal = document.getElementById('productModal');
  var pmClose = modal && modal.querySelector('.pm-close');

  function specRows(p, s) {
    return [
      ['Dimensions', s.dims],
      ['Light', p.light],
      ['Materials', p.materials],
      ['Weight', p.weight],
      ['Lead time', 'Made to order · ships in 3–4 weeks']
    ];
  }

  function renderOptions() {
    var p = cur;
    document.getElementById('pmSizes').innerHTML = p.sizes.map(function (s) {
      return '<button type="button" class="pp-chip" data-size="' + s.k + '" aria-pressed="' + (s.k === sizeK) + '">' + s.l +
        (s.d ? '<small>+ ' + fmt(s.d) + '</small>' : '') + '</button>';
    }).join('');
    document.getElementById('pmFinishes').innerHTML = p.finishes.map(function (f) {
      return '<button type="button" class="pm-swatch" data-finish="' + f.k + '" aria-pressed="' + (f.k === finK) + '" aria-label="' + esc(f.l) + '" title="' + esc(f.l) + '" style="--c:' + f.c + '"><span></span></button>';
    }).join('');
  }

  function updateBuy() {
    var p = cur, s = findSize(p, sizeK), f = findFinish(p, finK);
    var price = p.base + s.d;
    var id = p.id + '__' + s.k + '__' + f.k;
    var name = p.name + ' · ' + s.l + ', ' + f.l;
    document.getElementById('pmPrice').textContent = fmt(price);
    document.getElementById('pmFinishName').textContent = f.l;
    document.getElementById('pmQty').textContent = qty;
    var add = document.getElementById('pmAdd');
    add.setAttribute('data-add-id', id);
    add.setAttribute('data-name', name);
    add.setAttribute('data-price', fmt(price));
    var wish = document.getElementById('pmWish');
    wish.setAttribute('data-wish-id', id);
    wish.setAttribute('data-name', name);
    wish.setAttribute('data-price', fmt(price));
    var saved = !!readStore(WISH_KEY)[id];
    wish.classList.toggle('is-on', saved);
    wish.setAttribute('aria-pressed', saved ? 'true' : 'false');
    wish.querySelector('i').className = saved ? 'fa-solid fa-heart' : 'fa-regular fa-heart';
    document.getElementById('pmSpecs').innerHTML = specRows(p, s).map(function (r) {
      return '<dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd>';
    }).join('');
    document.getElementById('pmHL').innerHTML = p.highlights.map(function (h) {
      return '<li><i class="fa-solid fa-check" aria-hidden="true"></i><span>' + esc(h) + '</span></li>';
    }).join('');
  }

  function openProduct(id, trigger) {
    var p = byId(id);
    if (!p || !modal) return;
    cur = p; sizeK = p.sizes[0].k; finK = p.finishes[0].k; qty = 1;
    lastTrigger = trigger || null;
    document.getElementById('pmCat').textContent = TYPES[p.type] + ' · ' + STYLES[p.style] + ' · ' + ROOMS[p.rooms[0]];
    document.getElementById('pmName').textContent = p.name;
    document.getElementById('pmShort').textContent = p.desc;
    var img = document.getElementById('pmImg');
    img.src = p.img; img.alt = p.name;
    renderOptions();
    updateBuy();
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.documentElement.style.overflow = 'hidden';
    setTimeout(function () { if (pmClose) pmClose.focus(); }, 60);
  }

  function closeProduct() {
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.documentElement.style.overflow = '';
    if (lastTrigger && lastTrigger.focus) lastTrigger.focus();
  }

  document.addEventListener('click', function (e) {
    var open = e.target.closest('[data-open]');
    if (open) { openProduct(open.getAttribute('data-open'), open); return; }
    if (!modal || !modal.classList.contains('is-open')) return;
    if (e.target.closest('[data-pm-close]')) { closeProduct(); return; }
    var size = e.target.closest('[data-size]');
    if (size) { sizeK = size.getAttribute('data-size'); renderOptions(); updateBuy(); return; }
    var fin = e.target.closest('[data-finish]');
    if (fin) { finK = fin.getAttribute('data-finish'); renderOptions(); updateBuy(); return; }
    var q = e.target.closest('[data-qty]');
    if (q) { qty = Math.min(10, Math.max(1, qty + Number(q.getAttribute('data-qty')))); updateBuy(); return; }
  });

  /* Quantity: the shared cart adds one per click, so the sheet clicks once per unit */
  var pmAdd = document.getElementById('pmAdd');
  var adding = false;
  if (pmAdd) {
    pmAdd.addEventListener('click', function () {
      if (adding) return;
      adding = true;
      for (var i = 1; i < qty; i++) pmAdd.click();
      adding = false;
    });
  }

  /* Keyboard: Escape closes; Tab stays inside the sheet while it is open */
  document.addEventListener('keydown', function (e) {
    if (!modal || !modal.classList.contains('is-open')) return;
    if (e.key === 'Escape') { closeProduct(); return; }
    if (e.key !== 'Tab') return;
    var focusables = modal.querySelectorAll('button:not([disabled]), a[href]');
    if (!focusables.length) return;
    var first = focusables[0], last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  /* ---------- Start ---------- */
  var arrivedAtShop = window.location.hash === '#shop';
  readUrl();
  render();
  if (arrivedAtShop) {
    var shop = document.getElementById('shop');
    if (shop) shop.scrollIntoView({ block: 'start' });
  }
})();

/* ==========================================================================
   LIGHTING GUIDE — interactions. Self-contained; respects reduced motion.
   Runs only on pages with <main class="lg-page">.
   ========================================================================== */
(function () {
  'use strict';
  var page = document.querySelector('.lg-page');
  if (!page) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  var canHover = window.matchMedia('(hover: hover) and (min-width: 992px)').matches;
  var motion = !reduce;

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function onceInView(els, fn, threshold) {
    if (!els.length) return;
    if (!('IntersectionObserver' in window)) { els.forEach(fn); return; }
    var io = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { fn(en.target); obs.unobserve(en.target); }
      });
    }, { threshold: threshold || 0.35 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Kelvin → colour (shared by hero dial, kelvin room, slider) ---------- */
  var KSTOPS = [
    [1800, [255, 147, 41]], [2700, [255, 193, 126]], [3500, [255, 221, 180]],
    [4500, [255, 238, 220]], [5500, [244, 248, 255]], [6500, [212, 228, 255]]
  ];
  function kelvinRGB(k) {
    k = clamp(k, 1800, 6500);
    for (var i = 1; i < KSTOPS.length; i++) {
      if (k <= KSTOPS[i][0]) {
        var a = KSTOPS[i - 1], b = KSTOPS[i], t = (k - a[0]) / (b[0] - a[0]);
        return [0, 1, 2].map(function (j) { return Math.round(a[1][j] + (b[1][j] - a[1][j]) * t); });
      }
    }
    return KSTOPS[KSTOPS.length - 1][1];
  }
  function rgb(c, f) { return 'rgb(' + c.map(function (v) { return Math.round(clamp(v * (f || 1), 0, 255)); }).join(',') + ')'; }
  function kelvinInfo(k) {
    if (k < 2200) return ['Candlelight', 'Amber and intimate. Right for reading nooks and dining scenes that should feel like a candle.'];
    if (k < 3000) return ['Warm white', 'The classic living-room glow: golden, cosy, and kind to wood, brass and skin.'];
    if (k < 3800) return ['Soft white', 'Calm and clean without the amber cast. A natural fit for bedrooms and hallways.'];
    if (k < 5000) return ['Neutral white', 'Crisp and bright with no colour cast. Good for kitchens and task areas.'];
    return ['Daylight', 'Cool and energetic, like a clear midday sky. Best kept to workspaces.'];
  }

  /* ---------- Count-up numbers ---------- */
  function fmtNum(v, dec) {
    return v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  }
  function tween(el, to, dec, dur) {
    var from = typeof el._v === 'number' ? el._v : 0;
    el._v = to;
    if (!motion) { el.textContent = fmtNum(to, dec); return; }
    var start = null, d = dur || 1100;
    function step(ts) {
      if (start === null) start = ts;
      var p = clamp((ts - start) / d, 0, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmtNum(from + (to - from) * e, dec);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ---------- 1 · Hero: spotlight follows the pointer; dial sweeps the Kelvin range ---------- */
  var hero = $('.lg-hero');
  var dialOut = $('[data-lg-dial]');
  if (hero && canHover && motion) {
    hero.addEventListener('pointerenter', function () { hero.classList.add('is-hover'); });
    hero.addEventListener('pointerleave', function () { hero.classList.remove('is-hover'); });
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      hero.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
  }
  function paintDial(k) {
    if (!hero) return;
    hero.style.setProperty('--lg-kcolor', rgb(kelvinRGB(k)));
    if (dialOut) dialOut.textContent = Math.round(k);
  }
  if (hero && dialOut) {
    paintDial(2700);
    if (motion) {
      var t0 = null;
      var dialLoop = function (ts) {
        if (t0 === null) t0 = ts;
        var s = (ts - t0) / 1000;
        var k = 1800 + (6500 - 1800) * (0.5 - 0.5 * Math.cos(s * Math.PI * 2 / 10));
        paintDial(Math.round(k / 100) * 100);
        requestAnimationFrame(dialLoop);
      };
      requestAnimationFrame(dialLoop);
    }
  }

  /* ---------- 2 · Intro stats: count up once in view ---------- */
  var stats = $$('.lg-stat');
  stats.forEach(function (s) { $$('[data-lg-count]', s).forEach(function (n) {
    if (motion) n.textContent = fmtNum(0, Number(n.getAttribute('data-dec') || 0));
  }); });
  onceInView(stats, function (stat) {
    stat.classList.add('is-in');
    $$('[data-lg-count]', stat).forEach(function (n) {
      var to = parseFloat(n.getAttribute('data-to')) || 0;
      var dec = Number(n.getAttribute('data-dec') || 0);
      tween(n, to, dec, 1600);
    });
  }, 0.4);

  /* ---------- 3 · Layers: tabs switch which light is lit ---------- */
  var stage = $('[data-lg-stage]');
  var layerTabs = $$('[data-layer-tab]');
  function selectLayer(key, focus) {
    layerTabs.forEach(function (t) {
      var on = t.getAttribute('data-layer-tab') === key;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.setAttribute('tabindex', on ? '0' : '-1');
      if (on && focus) t.focus();
    });
    if (stage) stage.setAttribute('data-layer', key);
    $$('[data-layer-panel]').forEach(function (p) {
      p.classList.toggle('is-active', p.getAttribute('data-layer-panel') === key);
    });
  }
  layerTabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { selectLayer(tab.getAttribute('data-layer-tab'), false); });
    tab.addEventListener('keydown', function (e) {
      var dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!dir) return;
      e.preventDefault();
      var next = layerTabs[(i + dir + layerTabs.length) % layerTabs.length];
      selectLayer(next.getAttribute('data-layer-tab'), true);
    });
  });

  /* ---------- 4 · Kelvin: the slider re-colours the room ---------- */
  var kSection = $('.lg-kelvin');
  var kRange = $('#lgKelvin');
  var kRoom = $('[data-lg-room]');
  var kVal = $('[data-lg-kval]');
  var kName = $('[data-lg-kname]');
  var kDesc = $('[data-lg-kdesc]');
  function setKelvin(k) {
    var c = kelvinRGB(k);
    if (kSection) kSection.style.setProperty('--lg-kcolor', rgb(c));
    if (kRoom) {
      kRoom.style.setProperty('--lg-wall', rgb(c, 0.78));
      kRoom.style.setProperty('--lg-floor', rgb(c, 0.36));
      kRoom.style.setProperty('--lg-glow', rgb(c, 1.04));
    }
    if (kVal) kVal.textContent = Math.round(k);
    var info = kelvinInfo(k);
    if (kName) kName.textContent = info[0];
    if (kDesc) kDesc.textContent = info[1];
  }
  if (kRange) {
    kRange.addEventListener('input', function () { setKelvin(Number(kRange.value)); });
    setKelvin(Number(kRange.value));
  }

  /* ---------- 5 · Lumens calculator (planning estimate) ---------- */
  var LUX = { living: 150, dining: 200, kitchen: 300, bedroom: 100, bath: 300, office: 400 };
  var LABEL = { living: 'Living room', dining: 'Dining room', kitchen: 'Kitchen', bedroom: 'Bedroom', bath: 'Bathroom', office: 'Home office' };
  var roomOpts = $$('[data-lg-room-opt]');
  var area = $('#lgArea');
  var calcOut = { lm: $('[data-lg-lumens]'), bulbs: $('[data-lg-bulbs]'), area: $('[data-lg-areaout]'), label: $('[data-lg-roomlabel]'), lux: $('[data-lg-lux]'), meter: $('[data-lg-meter]') };
  var calcRoom = 'living';
  function calc() {
    var a = Number(area.value);
    var lux = LUX[calcRoom];
    var lm = Math.round((a * lux / 0.6) / 50) * 50;
    var bulbs = Math.max(1, Math.ceil(lm / 800));
    if (calcOut.area) calcOut.area.textContent = a;
    if (calcOut.label) calcOut.label.textContent = LABEL[calcRoom];
    if (calcOut.lux) calcOut.lux.textContent = lux;
    if (calcOut.bulbs) calcOut.bulbs.textContent = bulbs;
    if (calcOut.lm) tween(calcOut.lm, lm, 0, 900);
    if (calcOut.meter) calcOut.meter.style.setProperty('--p', clamp(lm / 8000, 0.04, 1).toFixed(3));
  }
  roomOpts.forEach(function (b) {
    b.addEventListener('click', function () {
      calcRoom = b.getAttribute('data-lg-room-opt');
      roomOpts.forEach(function (o) { o.setAttribute('aria-checked', o === b ? 'true' : 'false'); o.setAttribute('tabindex', o === b ? '0' : '-1'); });
      calc();
    });
    b.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowDown' && e.key !== 'ArrowLeft' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      var i = roomOpts.indexOf(b), dir = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : -1;
      var nx = roomOpts[(i + dir + roomOpts.length) % roomOpts.length];
      nx.focus(); nx.click();
    });
  });
  if (area) { area.addEventListener('input', calc); calc(); }

  /* ---------- 6 · Hanging & scale: live diagram ---------- */
  var hangSvg = $('[data-lg-hang]');
  var tableIn = $('#lgTable');
  var hangIn = $('#lgHang');
  var H = {};
  if (hangSvg) ['table', 'fixture', 'cord', 'band', 'pool', 'dimHang', 'dimHangT', 'dimLen', 'dimLenT'].forEach(function (k) {
    H[k] = hangSvg.querySelector('[data-h="' + k + '"]');
  });
  var HO = { len: $('[data-lg-len]'), w: $('[data-lg-w]'), from: $('[data-lg-fromfloor]'), hang: $('[data-lg-hangout]'), status: $('[data-lg-status]'), statusText: $('[data-lg-status-text]') };
  var CEIL = 270, FLOOR_Y = 416, TOP_Y = 24, TABLE_CM = 75;
  function drawHang() {
    if (!hangSvg || !tableIn || !hangIn) return;
    var L = Number(tableIn.value), h = Number(hangIn.value);
    var s = (FLOOR_Y - TOP_Y) / CEIL;
    var yT = FLOOR_Y - TABLE_CM * s;
    var tw = L * s, cx = 300;
    var fw = (2 / 3) * tw;
    var yB = yT - h * s;             /* bottom of fixture */
    var fh = 20;
    var fTop = yB - fh;
    H.table.setAttribute('x', cx - tw / 2); H.table.setAttribute('width', tw);
    H.table.setAttribute('y', yT); H.table.setAttribute('height', 14);
    H.fixture.setAttribute('x', cx - fw / 2); H.fixture.setAttribute('width', fw);
    H.fixture.setAttribute('y', fTop); H.fixture.setAttribute('height', fh);
    H.cord.setAttribute('y1', TOP_Y); H.cord.setAttribute('y2', fTop);
    H.band.setAttribute('y', yT - 91 * s); H.band.setAttribute('height', 15 * s);
    /* light pool from fixture down to table */
    var poolTop = yB, poolBot = yT + 14;
    var spread = tw / 2 + 40;
    H.pool.setAttribute('points', [
      (cx - fw / 2) + ',' + poolTop, (cx + fw / 2) + ',' + poolTop,
      (cx + spread) + ',' + poolBot, (cx - spread) + ',' + poolBot
    ].join(' '));
    var dx = cx + tw / 2 + 36;
    H.dimHang.setAttribute('x1', dx); H.dimHang.setAttribute('x2', dx);
    H.dimHang.setAttribute('y1', yT); H.dimHang.setAttribute('y2', yB);
    H.dimHangT.setAttribute('x', dx + 10); H.dimHangT.setAttribute('y', (yT + yB) / 2 + 5);
    H.dimHangT.textContent = h + ' cm';
    var dy = FLOOR_Y + 22;
    H.dimLen.setAttribute('x1', cx - tw / 2); H.dimLen.setAttribute('x2', cx + tw / 2);
    H.dimLen.setAttribute('y1', dy); H.dimLen.setAttribute('y2', dy);
    H.dimLenT.setAttribute('x', cx); H.dimLenT.setAttribute('y', dy - 8);
    H.dimLenT.textContent = L + ' cm';

    if (HO.len) HO.len.textContent = L;
    if (HO.w) HO.w.textContent = '≈ ' + Math.round(L * 2 / 3) + ' cm';
    if (HO.from) HO.from.textContent = (TABLE_CM + h) + ' cm';
    if (HO.hang) HO.hang.textContent = h;
    if (HO.status) {
      var ideal = h >= 76 && h <= 91;
      HO.status.classList.toggle('is-ideal', ideal);
      HO.status.classList.toggle('is-off', !ideal);
      HO.status.querySelector('i').className = ideal ? 'fa-solid fa-circle-check' : 'fa-solid fa-triangle-exclamation';
      HO.statusText.textContent = ideal
        ? 'Ideal. 76–91 cm (30–36 in) above the table keeps the light on the surface and sightlines clear.'
        : (h < 76
          ? 'Low. Under 76 cm can block eye contact across the table. Try lifting it.'
          : 'High. Above 91 cm the light drifts away from the table. Lower it toward 76–91 cm.');
    }
  }
  if (tableIn && hangIn) {
    tableIn.addEventListener('input', drawHang);
    hangIn.addEventListener('input', drawHang);
    drawHang();
  }

  /* ---------- 7 · Glass & finish: lamp re-colours ---------- */
  var lampStage = $('[data-lg-lamp]');
  var glassBtns = $$('[data-glass]');
  var finishBtns = $$('[data-finish]');
  var gName = $('[data-lg-glass-name]'), gText = $('[data-lg-glass-text]'), gBest = $('[data-lg-glass-best]');
  var fName = $('[data-lg-finish-name]');
  function setGlass(b) {
    glassBtns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    var chosen = b.getAttribute('data-name');
    $$('[data-glass-img]').forEach(function (im) { im.classList.toggle('is-on', im.getAttribute('data-glass-img') === chosen); });
    if (!lampStage) return;
    lampStage.style.setProperty('--lg-g1', b.getAttribute('data-c1'));
    lampStage.style.setProperty('--lg-g2', b.getAttribute('data-c2'));
    if (gName) gName.textContent = b.getAttribute('data-name');
    if (gText) gText.textContent = b.getAttribute('data-text');
    if (gBest) gBest.textContent = b.getAttribute('data-best');
  }
  function setFinish(b) {
    finishBtns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    if (!lampStage) return;
    lampStage.style.setProperty('--lg-f', b.getAttribute('data-c'));
    if (fName) fName.textContent = b.getAttribute('data-name');
  }
  glassBtns.forEach(function (b) { b.addEventListener('click', function () { setGlass(b); }); });
  finishBtns.forEach(function (b) { b.addEventListener('click', function () { setFinish(b); }); });
  if (glassBtns.length) setGlass(glassBtns[0]);
  if (finishBtns.length) setFinish(finishBtns[0]);

  /* ---------- 8 · Pinned dimmer: scroll scrubs the light level ---------- */
  var dimmer = $('.lg-dimmer');
  var dimSteps = $$('[data-dim-step]');
  var dimPct = $('[data-lg-pct]');
  var STEP_AT = [0.05, 0.3, 0.55, 0.8];
  function setLight(p) {
    if (!dimmer) return;
    p = clamp(p, 0, 1);
    dimmer.style.setProperty('--p', p.toFixed(3));
    if (dimPct) dimPct.textContent = Math.round(p * 100);
    dimSteps.forEach(function (s, i) { s.classList.toggle('is-on', p >= STEP_AT[i]); });
  }
  if (dimmer) {
    /* The pinned stage needs a desktop-width window. Short desktop windows use the compact layout in CSS, so the
       scroll-switched lights work there too. Only very short windows fall back to the static, fully lit layout. */
    var tooSmallToPin = window.innerWidth < 1100 || window.innerHeight < 520;
    if (!motion || tooSmallToPin) {
      dimmer.classList.add('is-static');
      setLight(1);
    } else if (hasGsap) {
      setLight(0);
      window.ScrollTrigger.create({
        trigger: dimmer, start: 'top top', end: 'bottom bottom', scrub: 0.6,
        onUpdate: function (self) { setLight(self.progress); }
      });
    } else {
      var ticking = false;
      var dimScroll = function () {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(function () {
          var r = dimmer.getBoundingClientRect();
          var range = dimmer.offsetHeight - window.innerHeight;
          setLight(range > 0 ? -r.top / range : 1);
          ticking = false;
        });
      };
      window.addEventListener('scroll', dimScroll, { passive: true });
      setLight(0);
      dimScroll();
    }
  }

  /* ---------- 9 · Terms: flip cards (click or keyboard; hover on desktop) ---------- */
  $$('.lg-flip').forEach(function (card) {
    function toggle() {
      var on = !card.classList.contains('is-flipped');
      card.classList.toggle('is-flipped', on);
      card.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    card.addEventListener('click', toggle);
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
    });
  });

  /* ---------- 10 · Finder: three questions, one suggestion ---------- */
  var PICK_IMG = {
    'dining-calm':      'paper-lanterns.webp',
    'dining-bright':    'studio-dining-pendant.jpg',
    'dining-dramatic':  'crystal-chandelier.webp',
    'living-calm':      'living-room-lamp.webp',
    'living-bright':    'spiral-pendant.webp',
    'living-dramatic':  'ornate-chandelier.webp',
    'bedroom-calm':     'edison-bulbs.webp',
    'bedroom-bright':   'drum-shades.webp',
    'bedroom-dramatic': 'sphere-chandelier.webp',
    'entry-calm':       'grand-hall.webp',
    'entry-bright':     'kitchen-island.webp',
    'entry-dramatic':   'staircase-chandelier.webp'
  };
  var PICKS = {
    'dining-calm':      ['Opal Drum Pendant', '€ 485', 'Hand-blown opal gives a soft, even glow for long dinners.', 'fa-circle'],
    'dining-bright':    ['Lumen Drop Pendant', '€ 455', 'Frosted drops over a long table, bright enough for cards and conversation.', 'fa-sun'],
    'dining-dramatic':  ['Aster Crystal Chandelier', '€ 1,640', 'Tiered crystal and warm brass for a room that wants to be noticed.', 'fa-gem'],
    'living-calm':      ['Halo Arc Floor Lamp', '€ 720', 'An arched brass stem that reaches over the sofa with a softened glow.', 'fa-lightbulb'],
    'living-bright':    ['Ember Glass Pendant', '€ 390', 'A single hand-blown amber shade that warms the whole corner.', 'fa-fire'],
    'living-dramatic':  ['Maison Bloom Chandelier', '€ 1,920', 'Eighteen crystal petals in three tiers, designed to anchor the room.', 'fa-gem'],
    'bedroom-calm':     ['Linea Wall Sconce', '€ 265', 'A slim architectural sconce that washes the wall in light either side of the bed.', 'fa-moon'],
    'bedroom-bright':   ['Sable Table Lamp', '€ 310', 'Ivory linen shade on a slender ceramic base for a bright reading corner.', 'fa-book-open'],
    'bedroom-dramatic': ['Mirage Table Light', '€ 265', 'A hand-blown opal globe on a walnut base that changes the mood of any side table.', 'fa-circle'],
    'entry-calm':       ['Cadence Wall Sconce', '€ 280', 'A slim bronze sconce with a linen shade, for a quiet welcome.', 'fa-door-open'],
    'entry-bright':     ['Lumen Drop Pendant', '€ 455', 'Clear, generous light over a hall console.', 'fa-sun'],
    'entry-dramatic':   ['Aurora Cascade Chandelier', '€ 2,340', 'Twenty-four hand-cut crystal drops for a double-height entrance.', 'fa-gem']
  };
  var quiz = $('[data-quiz]');
  if (quiz) {
    var panels = $$('[data-q-panel]', quiz);
    var dots = $$('[data-q-dot]', quiz);
    var backBtn = $('[data-q-back]', quiz);
    var answers = {}, labels = {}, cur = 0, pending = null;
    function showStep(i, moveFocus) {
      cur = i;
      panels.forEach(function (p, k) { p.classList.toggle('is-active', k === i); });
      dots.forEach(function (d, k) {
        d.classList.toggle('is-done', k < i);
        d.classList.toggle('is-current', k === i);
      });
      if (backBtn) backBtn.disabled = i === 0;
      var first = panels[i] && panels[i].querySelector('[data-q-opt]');
      if (moveFocus && first && i < 3) {
        var active = panels[i].querySelector('[data-q-opt][aria-pressed="true"]') || first;
        active.focus({ preventScroll: true });
      }
    }
    function showResult() {
      var key = answers.room + '-' + answers.mood;
      var p = PICKS[key] || PICKS['living-calm'];
      $('[data-r-name]', quiz).textContent = p[0];
      $('[data-r-price]', quiz).textContent = p[1];
      $('[data-r-desc]', quiz).textContent = p[2];
      var pickImg = $('[data-r-img]', quiz);
      if (pickImg) {
        pickImg.setAttribute('src', '../assets/images/' + (PICK_IMG[key] || 'living-room-lamp.webp'));
        pickImg.setAttribute('alt', p[0]);
      }
      $('[data-r-room]', quiz).textContent = labels.room;
      $('[data-r-mood]', quiz).textContent = labels.mood;
      $('[data-r-finish]', quiz).textContent = labels.finish;
      panels.forEach(function (pn, k) { pn.classList.toggle('is-active', k === 3); });
      dots.forEach(function (d) { d.classList.add('is-done'); d.classList.remove('is-current'); });
      if (backBtn) backBtn.disabled = false;
      cur = 3;
    }
    $$('[data-q-opt]', quiz).forEach(function (b) {
      b.addEventListener('click', function () {
        var q = b.getAttribute('data-q');
        answers[q] = b.getAttribute('data-v');
        labels[q] = b.getAttribute('data-label');
        $$('[data-q-opt][data-q="' + q + '"]', quiz).forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        clearTimeout(pending);
        pending = setTimeout(function () {
          if (cur < 2) showStep(cur + 1, true);
          else showResult();
        }, motion ? 380 : 0);
      });
    });
    if (backBtn) backBtn.addEventListener('click', function () { if (cur > 0 && cur < 3) showStep(cur - 1, true); });
    var restart = $('[data-q-restart]', quiz);
    if (restart) restart.addEventListener('click', function () {
      answers = {}; labels = {};
      $$('[data-q-opt]', quiz).forEach(function (o) { o.setAttribute('aria-pressed', 'false'); });
      showStep(0, false);
    });
    showStep(0, false);
  }
})();

/* =========================================================
   HOME FLOW — sticky hero, pinned pendant circle, home 2 modules
   ========================================================= */
(function () {
  var pinQ = window.matchMedia('(hover: hover) and (min-width: 992px) and (prefers-reduced-motion: no-preference)');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hero = document.querySelector('.hero-track');
  var pend = document.querySelector('[data-pendants]');
  if (!hero && !pend) return;
  var ticking = false;

  // Crystals for the fourth pendant (placeholder art; swap for photos later)
  var cg = document.querySelector('[data-crystals]');
  if (cg) {
    var seed = 7;
    var rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    for (var c = 0; c < 18; c++) {
      var x = 130 + rnd() * 140, y = 190 + rnd() * 230, w = 8 + rnd() * 14, h = w * 2.4;
      var p = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
      p.setAttribute('points', [x, y - h / 2, x + w / 2, y, x, y + h / 2, x - w / 2, y].join(' '));
      p.setAttribute('fill', 'rgba(246, 232, 200, ' + (0.35 + rnd() * 0.5).toFixed(2) + ')');
      p.setAttribute('stroke', 'rgba(255, 255, 255, 0.55)');
      p.setAttribute('stroke-width', '1');
      cg.appendChild(p);
    }
  }

  var pinned = function () { return pinQ.matches; };
  var items = [], names = [], dots = [], desc = null, no = null, cur = -1, n = 0;
  var setPd = function () {};

  if (pend) {
    items = [].slice.call(pend.querySelectorAll('[data-pd-item]'));
    names = [].slice.call(pend.querySelectorAll('[data-pd-name]'));
    dots = [].slice.call(pend.querySelectorAll('[data-pd-dot]'));
    desc = pend.querySelector('[data-pd-desc]');
    no = pend.querySelector('[data-pd-no]');
    n = items.length;
    setPd = function (i) {
      if (i === cur) return;
      cur = i;
      items.forEach(function (el, k) { el.classList.toggle('is-on', k === i); });
      names.forEach(function (el, k) { el.classList.toggle('is-on', k === i); });
      dots.forEach(function (d, k) {
        d.classList.toggle('is-on', k === i);
        d.setAttribute('aria-pressed', k === i ? 'true' : 'false');
      });
      if (desc) desc.textContent = dots[i].getAttribute('data-desc');
      if (no) no.textContent = ('0' + (i + 1)).slice(-2);
    };
    dots.forEach(function (d, k) {
      d.addEventListener('click', function () {
        if (pinned()) {
          var top = pend.getBoundingClientRect().top + window.pageYOffset;
          var span = pend.offsetHeight - window.innerHeight;
          window.scrollTo({ top: top + span * ((k + 0.5) / n), behavior: 'smooth' });
        } else {
          setPd(k);
        }
      });
    });
    setPd(0);
  }

  var update = function () {
    ticking = false;
    var y = window.pageYOffset || 0;
    var vh = window.innerHeight || 1;
    if (hero) {
      var hp = pinned() ? Math.min(1, Math.max(0, y / vh)) : 0;
      hero.style.setProperty('--hp', hp.toFixed(3));
    }
    if (pend && pinned()) {
      var rect = pend.getBoundingClientRect();
      var span = pend.offsetHeight - vh;
      var prog = span > 0 ? Math.min(1, Math.max(0, -rect.top / span)) : 0;
      pend.style.setProperty('--p', prog.toFixed(4));
      setPd(Math.min(n - 1, Math.floor(prog * n)));
    }
    if (window.__hmUpdate) window.__hmUpdate();
  };
  var req = function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  window.addEventListener('scroll', req, { passive: true });
  window.addEventListener('resize', req);
  update();
})();

/* ---------- Home 2 modules ---------- */
(function () {
  if (!document.body.classList.contains('home-2')) return;
  var pinQ = window.matchMedia('(hover: hover) and (min-width: 992px) and (prefers-reduced-motion: no-preference)');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;

  // Horizontal reel
  var reel = document.querySelector('[data-reel]');
  if (reel) {
    var track = reel.querySelector('.hm-reel-track');
    var sticky = reel.querySelector('.hm-reel-sticky');
    var bar = reel.querySelector('.hm-reel-bar');
    var rt = false;
    var updReel = function () {
      rt = false;
      var max = Math.max(0, track.scrollWidth - track.clientWidth);
      if (pinQ.matches) {
        var r = reel.getBoundingClientRect();
        var span = reel.offsetHeight - window.innerHeight;
        var p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
        track.style.setProperty('--rx', (-p * max) + 'px');
        bar.style.setProperty('--rprog', p.toFixed(4));
      } else {
        var sw = track.scrollWidth - track.clientWidth;
        var q = sw > 0 ? track.scrollLeft / sw : 0;
        bar.style.setProperty('--rprog', q.toFixed(4));
      }
    };
    var reqReel = function () { if (!rt) { rt = true; requestAnimationFrame(updReel); } };
    window.__hmUpdate = reqReel;
    window.addEventListener('scroll', reqReel, { passive: true });
    window.addEventListener('resize', reqReel);
    track.addEventListener('scroll', reqReel, { passive: true });
    updReel();
  }

  // Sticky story: the active step drives the stage image
  var steps = [].slice.call(document.querySelectorAll('.hm-step'));
  var medias = [].slice.call(document.querySelectorAll('.hm-stage-media .media'));
  var current = -1;
  var setStep = function (i) {
    if (i === current) return;
    current = i;
    steps.forEach(function (s, k) { s.classList.toggle('is-on', k === i); });
    medias.forEach(function (m, k) { m.classList.toggle('is-on', k === i); });
  };
  // The active step is the last one whose top has passed the viewport centre
  var stepTick = false;
  var pickStep = function () {
    stepTick = false;
    var mid = window.innerHeight * 0.5;
    var idx = 0;
    steps.forEach(function (s, k) { if (s.getBoundingClientRect().top <= mid) idx = k; });
    setStep(idx);
  };
  var reqStep = function () { if (!stepTick) { stepTick = true; requestAnimationFrame(pickStep); } };
  if (steps.length) {
    window.addEventListener('scroll', reqStep, { passive: true });
    window.addEventListener('resize', reqStep);
    pickStep();
  }

  // Raw casting / finished: the drag range moves the reveal divider
  var reveal = document.getElementById('hmRev');
  var compare = document.querySelector('.hm-compare');
  if (reveal && compare) {
    var setReveal = function () {
      var pos = Math.max(0, Math.min(100, +reveal.value));
      compare.style.setProperty('--rv', pos + '%');
    };
    reveal.addEventListener('input', function () {
      requestAnimationFrame(setReveal);
    });
    setReveal();
  }

  // Light builder
  var stage = document.querySelector('[data-lb-stage]');
  if (stage) {
    var range = document.getElementById('lbInt');
    var chips = [].slice.call(document.querySelectorAll('[data-lb-finish]'));
    var outT = document.querySelector('[data-lb-temp]');
    var outI = document.querySelector('[data-lb-int]');
    var outF = document.querySelector('[data-lb-fname]');
    var finishes = { brass: { k: 2700, name: 'Brass' }, smoke: { k: 3000, name: 'Smoked glass' }, opal: { k: 3500, name: 'Opal' } };
    var finish = 'brass';
    var paint = function () {
      var v = +range.value;
      stage.style.setProperty('--lb-i', (v / 100).toFixed(2));
      stage.setAttribute('data-finish', finish);
      outI.textContent = v + '%';
      outT.textContent = finishes[finish].k + 'K';
      outF.textContent = finishes[finish].name;
    };
    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        finish = c.getAttribute('data-lb-finish');
        chips.forEach(function (x) { x.setAttribute('aria-pressed', x === c ? 'true' : 'false'); });
        paint();
      });
    });
    range.addEventListener('input', paint);
    paint();
  }

  // Stat counters
  var counters = [].slice.call(document.querySelectorAll('[data-hm-count]'));
  var runCount = function (el) {
    var to = +el.getAttribute('data-hm-count');
    var dec = +(el.getAttribute('data-hm-dec') || 0);
    var fmt = function (v) { return dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US'); };
    if (reduce) { el.textContent = fmt(to); return; }
    var t0 = null, dur = 1600;
    var step = function (ts) {
      if (!t0) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = p < 1 ? fmt(to * e) : fmt(to);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if (hasIO) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { runCount(e.target); cio.unobserve(e.target); }
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { cio.observe(el); });
  } else {
    counters.forEach(runCount);
  }

  // Voices
  var quotes = [].slice.call(document.querySelectorAll('.hm-quote'));
  var vdots = [].slice.call(document.querySelectorAll('.hm-vdot'));
  var vi = 0;
  var showQ = function (i) {
    vi = (i + quotes.length) % quotes.length;
    quotes.forEach(function (q, k) {
      q.classList.toggle('is-on', k === vi);
      q.setAttribute('aria-hidden', k === vi ? 'false' : 'true');
    });
    vdots.forEach(function (d, k) {
      d.classList.toggle('is-on', k === vi);
      d.setAttribute('aria-current', k === vi ? 'true' : 'false');
    });
  };
  var prev = document.querySelector('[data-hm-prev]');
  var next = document.querySelector('[data-hm-next]');
  if (prev) prev.addEventListener('click', function () { showQ(vi - 1); });
  if (next) next.addEventListener('click', function () { showQ(vi + 1); });
  vdots.forEach(function (d, k) { d.addEventListener('click', function () { showQ(k); }); });
  if (quotes.length) showQ(0);
})();
/* ---- Home 1: finish explorer + comparison slider ---- */
(function () {
  var canHover = window.matchMedia('(hover: hover) and (min-width: 992px)').matches;
  var fx = document.querySelector('.fx');
  if (fx) {
    var btns = [].slice.call(fx.querySelectorAll('.fx-btn'));
    var imgs = [].slice.call(fx.querySelectorAll('.fx-img'));
    var nm = fx.querySelector('[data-fx-name]');
    var nt = fx.querySelector('[data-fx-note]');
    var setFx = function (i) {
      btns.forEach(function (b, k) { b.classList.toggle('is-on', k === i); b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
      imgs.forEach(function (m, k) { m.classList.toggle('is-on', k === i); });
      nm.textContent = btns[i].getAttribute('data-name');
      nt.textContent = btns[i].getAttribute('data-note');
    };
    btns.forEach(function (b, k) {
      b.addEventListener('click', function () { setFx(k); });
      if (canHover) b.addEventListener('mouseenter', function () { setFx(k); });
    });
  }
  var cmp = document.querySelector('[data-cmp]');
  if (cmp) {
    var r = cmp.querySelector('.cmp-range');
    var upd = function () { cmp.style.setProperty('--pos', r.value); };
    r.addEventListener('input', upd);
    upd();
  }
})();

/* ---- Page loader safety net: main.js lifts the loader and starts the hero intro once.
   This only removes a loader that is still on screen after 3 seconds, so the hero never
   animates underneath a second, parallel loader fade. ---- */
(function () {
  setTimeout(function () {
    /* Start the page (hero intro, smooth scroll) before removing a loader that is still there */
    if (window.aurelleStartPage) window.aurelleStartPage();
    var l = document.querySelector('.loader');
    if (l) l.remove();
  }, 3000);
})();

/* ---------- Home 2: finish showcase, loupe and quality meters ---------- */
(function () {
  var root = document.getElementById('finish-lab');
  if (!root) return;
  var btns = [].slice.call(root.querySelectorAll('.fx-btn'));
  var imgs = [].slice.call(root.querySelectorAll('.fx-img'));
  var wrap = root.querySelector('[data-loupe]');
  var loupe = root.querySelector('.fx-loupe');
  var life = root.querySelector('[data-spec-life]');
  var tol = root.querySelector('[data-spec-tol]');
  var care = root.querySelector('[data-spec-care]');
  var current = 0;

  var show = function (i) {
    current = i;
    btns.forEach(function (b, k) {
      b.classList.toggle('is-on', k === i);
      b.setAttribute('aria-selected', k === i ? 'true' : 'false');
      b.tabIndex = k === i ? 0 : -1;
    });
    imgs.forEach(function (im, k) { im.classList.toggle('is-on', k === i); });
    life.textContent = btns[i].getAttribute('data-life');
    tol.textContent = btns[i].getAttribute('data-tol');
    care.textContent = btns[i].getAttribute('data-care');
  };
  btns.forEach(function (b, k) {
    b.addEventListener('click', function () { show(k); });
    b.addEventListener('keydown', function (e) {
      var next = null;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = (k + 1) % btns.length;
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = (k - 1 + btns.length) % btns.length;
      if (next !== null) { e.preventDefault(); btns[next].focus(); show(next); }
    });
  });

  // Loupe: magnified view that follows the cursor (desktop with a mouse only)
  if (wrap && loupe && window.matchMedia('(hover: hover) and (min-width: 992px)').matches) {
    var Z = 3, S = 180;
    wrap.addEventListener('pointermove', function (e) {
      var img = imgs[current];
      if (!img.naturalWidth) return;
      var r = wrap.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top;
      // object-fit: cover maths, so the magnified image lines up with what is shown
      var sc = Math.max(r.width / img.naturalWidth, r.height / img.naturalHeight);
      var dw = img.naturalWidth * sc, dh = img.naturalHeight * sc;
      var offX = (r.width - dw) / 2, offY = (r.height - dh) / 2;
      var ix = x - offX, iy = y - offY;
      loupe.style.opacity = '1';
      loupe.style.left = x + 'px';
      loupe.style.top = y + 'px';
      loupe.style.backgroundImage = 'url("' + (img.currentSrc || img.src) + '")';
      loupe.style.backgroundSize = (dw * Z) + 'px ' + (dh * Z) + 'px';
      loupe.style.backgroundPosition = (-(ix * Z - S / 2)) + 'px ' + (-(iy * Z - S / 2)) + 'px';
    });
    wrap.addEventListener('pointerleave', function () { loupe.style.opacity = '0'; });
  }

  // Quality meters fill when they come into view, and their numbers count up
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var countMeter = function (card) {
    card.querySelectorAll('[data-hm-count]').forEach(function (el) {
      var to = +el.getAttribute('data-hm-count');
      if (reduceMotion) { el.textContent = to; return; }
      var t0 = null;
      var step = function (ts) {
        if (!t0) t0 = ts;
        var p = Math.min(1, (ts - t0) / 1400);
        var e = 1 - Math.pow(1 - p, 3);
        el.textContent = p < 1 ? Math.round(to * e) : to;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  };
  var meters = [].slice.call(document.querySelectorAll('.fx-meter'));
  if ('IntersectionObserver' in window) {
    var mo = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); mo.unobserve(e.target); countMeter(e.target); }
      });
    }, { threshold: 0.4 });
    meters.forEach(function (m) { mo.observe(m); });
  } else {
    meters.forEach(function (m) { m.classList.add('is-in'); countMeter(m); });
  }
})();

/* ---------- Contact page: six new sections ---------- */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1 · Find us: tabs switch the studio shown and move the live map to its address
  var vis = document.getElementById('ct-visit');
  if (vis) {
    var locTabs = [].slice.call(vis.querySelectorAll('.ct-tab'));
    var locPanels = [].slice.call(vis.querySelectorAll('[data-loc-panel]'));
    var mapFrame = document.getElementById('ctMapFrame');
    var mapOpen = document.getElementById('ctMapOpen');
    var setLoc = function (i) {
      locTabs.forEach(function (t, k) { t.setAttribute('aria-selected', k === i ? 'true' : 'false'); t.tabIndex = k === i ? 0 : -1; });
      locPanels.forEach(function (p, k) { p.hidden = k !== i; });
      var q = locPanels[i] && locPanels[i].getAttribute('data-q');
      var label = locPanels[i] && locPanels[i].getAttribute('data-label');
      if (q && mapFrame) {
        mapFrame.src = 'https://www.google.com/maps?q=' + encodeURIComponent(q) + '&output=embed';
        mapFrame.title = 'Map of the ' + label;
      }
      if (q && mapOpen) mapOpen.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);
    };
    locTabs.forEach(function (t, k) {
      t.addEventListener('click', function () { setLoc(k); });
      t.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        var next = (k + (e.key === 'ArrowRight' ? 1 : locTabs.length - 1)) % locTabs.length;
        setLoc(next); locTabs[next].focus();
      });
    });
    setLoc(0);
  }

  // 2 · Steps: the rail fills and steps light up as you scroll
  var list = document.querySelector('.ct-stepsl');
  if (list) {
    var wrap = list.closest('.ct-track-wrap');
    var items = [].slice.call(list.querySelectorAll('.ct-step'));
    var ticking = false;
    var upd = function () {
      ticking = false;
      var r = list.getBoundingClientRect();
      var p = Math.max(0, Math.min(1, (window.innerHeight * 0.6 - r.top) / r.height));
      wrap.style.setProperty('--ctp', p.toFixed(3));
      items.forEach(function (li, i) { li.classList.toggle('is-on', p >= i / items.length); });
    };
    var req = function () { if (!ticking) { ticking = true; requestAnimationFrame(upd); } };
    window.addEventListener('scroll', req, { passive: true });
    window.addEventListener('resize', req);
    upd();
  }

  // 3 · Booking: three steps (day, time, confirm); Sundays are closed
  var dayBox = document.querySelector('[data-days]');
  var timesBox = document.querySelector('[data-times]');
  if (dayBox && timesBox) {
    var SLOTS = ['10:00', '11:30', '13:00', '14:30', '16:00', '17:30'];
    var PHOTOS = ['living-room-lamp', 'brass-dome-pendants', 'cage-pendant', 'kitchen-island', 'grand-hall', 'drum-shades', 'spiral-pendant'];
    var steps = [].slice.call(document.querySelectorAll('[data-step]'));
    var panels = [].slice.call(document.querySelectorAll('[data-panel]'));
    var dateTitle = document.querySelector('[data-date-title]');
    var summary = document.querySelector('[data-summary]');
    var bookBtn = document.querySelector('[data-book]');
    var labels = [], dayIdx = -1, timeVal = null;
    var today = new Date();
    for (var d = 1; d <= 7; d++) labels.push(new Date(today.getFullYear(), today.getMonth(), today.getDate() + d));

    // Demo availability: deterministic, so a given day always shows the same gaps
    var toMin = function (t) { return parseInt(t.slice(0, 2), 10) * 60 + parseInt(t.slice(3), 10); };
    var isTaken = function (dt, t) { return (dt.getDate() * 7 + toMin(t)) % 5 === 0; };
    var isClosed = function (dt) { return dt.getDay() === 0; };
    var openCount = function (dt) { return SLOTS.filter(function (t) { return !isTaken(dt, t); }).length; };
    var longDay = function (dt) { return dt.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }); };

    // Day cards, each with its own lighting photo
    labels.forEach(function (dt, k) {
      var closed = isClosed(dt);
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'bk-day';
      b.disabled = closed;
      b.setAttribute('aria-pressed', 'false');
      b.style.setProperty('--photo', "url('../images/" + PHOTOS[k] + ".webp')");
      b.innerHTML = '<span class="bk-day-tick" aria-hidden="true"><i class="fa-solid fa-check"></i></span>' +
        '<span class="bk-day-wd">' + dt.toLocaleDateString('en-GB', { weekday: 'long' }) + '</span>' +
        '<span class="bk-day-num">' + dt.getDate() + '</span>' +
        '<span class="bk-day-meta">' + (closed ? 'Closed' : openCount(dt) + ' times open') + '</span>';
      b.setAttribute('aria-label', longDay(dt) + (closed ? ', closed' : ', ' + openCount(dt) + ' times open'));
      b.addEventListener('click', function () { chooseDay(k); });
      dayBox.appendChild(b);
    });
    var dayBtns = [].slice.call(dayBox.children);

    var reach = function (k) {
      if (k === 0) return true;
      if (k === 1) return dayIdx >= 0;
      return dayIdx >= 0 && timeVal !== null;
    };
    var go = function (i) {
      panels.forEach(function (p) { p.hidden = Number(p.getAttribute('data-panel')) !== i; });
      steps.forEach(function (li, k) {
        li.classList.toggle('is-active', k === i);
        li.classList.toggle('is-done', k < i);
        var btn = li.querySelector('.bk-step-btn');
        btn.disabled = !reach(k);
        btn.setAttribute('aria-current', k === i ? 'step' : 'false');
      });
    };

    var renderTimes = function () {
      var dt = labels[dayIdx];
      timesBox.innerHTML = '';
      SLOTS.forEach(function (t) {
        var taken = isTaken(dt, t);
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'bk-time';
        b.disabled = taken;
        b.innerHTML = '<span class="bk-time-clock">' + t + '</span>' +
          '<span class="bk-time-sub">Studio consultation · 45 minutes</span>' +
          '<span class="bk-time-tag">' + (taken ? 'Booked' : 'Open') + '</span>';
        b.setAttribute('aria-label', t + (taken ? ', booked' : ', open'));
        b.addEventListener('click', function () { chooseTime(t); });
        timesBox.appendChild(b);
      });
    };

    function chooseDay(k) {
      dayIdx = k;
      timeVal = null;
      dayBtns.forEach(function (b, j) { b.setAttribute('aria-pressed', j === k ? 'true' : 'false'); });
      dateTitle.textContent = longDay(labels[k]);
      renderTimes();
      go(1);
    }
    function chooseTime(t) {
      timeVal = t;
      summary.textContent = longDay(labels[dayIdx]) + ' at ' + t;
      go(2);
    }

    steps.forEach(function (li, k) {
      li.querySelector('.bk-step-btn').addEventListener('click', function () { if (reach(k)) go(k); });
    });
    [].forEach.call(document.querySelectorAll('[data-back]'), function (btn) {
      btn.addEventListener('click', function () { go(Number(btn.getAttribute('data-back'))); });
    });

    bookBtn.addEventListener('click', function () {
      if (dayIdx < 0 || !timeVal) return;
      var topic = document.getElementById('c-topic');
      var msg = document.getElementById('c-message');
      var name = document.getElementById('c-name');
      if (topic) topic.value = 'Book a consultation';
      if (msg && !msg.value.trim()) msg.value = 'Requested consultation: ' + summary.textContent;
      document.querySelector('.cf-form').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      if (name) setTimeout(function () { name.focus({ preventScroll: true }); }, 500);
    });
    go(0);
  }

  // 4 · Copy buttons: the label changes to "Copied" (clipboard can be blocked; fail quietly)
  [].forEach.call(document.querySelectorAll('[data-copy]'), function (btn) {
    var lbl = btn.querySelector('.ct-copy-txt') || btn;
    var orig = lbl.textContent;
    btn.addEventListener('click', function () {
      try {
        navigator.clipboard.writeText(btn.getAttribute('data-copy')).then(function () {
          lbl.textContent = 'Copied';
          setTimeout(function () { lbl.textContent = orig; }, 1600);
        }, function () {});
      } catch (e) {}
    });
  });

  // 5 · Questions: only one answer open at a time
  (function () {
    var qs = [].slice.call(document.querySelectorAll('.ct-q'));
    if (!qs.length) return;
    var setOpen = function (q, open) {
      var panel = document.getElementById(q.getAttribute('aria-controls'));
      q.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (panel) panel.hidden = !open;
      q.closest('.ct-qi').classList.toggle('is-open', open);
    };
    qs.forEach(function (q) {
      setOpen(q, q.getAttribute('aria-expanded') === 'true');
      q.addEventListener('click', function () {
        var wasOpen = q.getAttribute('aria-expanded') === 'true';
        qs.forEach(function (other) { setOpen(other, false); });
        if (!wasOpen) setOpen(q, true);
      });
    });
  })();
})();

/* ---------- Contact form: character counter + scroll target ---------- */
(function () {
  var msg = document.getElementById('c-message');
  var out = document.querySelector('.cf-count');
  if (msg && out) {
    var upd = function () { out.textContent = msg.value.length + ' / ' + msg.getAttribute('maxlength'); };
    msg.addEventListener('input', upd);
    upd();
  }
})();

  /* 404: the light switch (bulb, pull-chain or the L key) and the dust motes */
  (function () {
    var page = document.querySelector('.nf');
    if (!page) return;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var zero = document.getElementById('nfZero');
    var knob = document.getElementById('nfKnob');
    var dust = page.querySelector('.nf-dust');

    var setOn = function (on) {
      page.classList.toggle('is-on', on);
      [zero, knob].forEach(function (b) {
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.setAttribute('aria-label', on ? 'Switch the light off' : (b === zero ? 'Switch the light on' : 'Pull the chain to switch the light on'));
      });
      page.classList.remove('is-pulled');
      void page.offsetWidth;
      page.classList.add('is-pulled');
    };
    var toggle = function () { setOn(!page.classList.contains('is-on')); };
    zero.addEventListener('click', toggle);
    knob.addEventListener('click', toggle);
    document.addEventListener('keydown', function (e) {
      if ((e.key === 'l' || e.key === 'L') && !e.target.closest('input,textarea,select') && !e.metaKey && !e.ctrlKey) toggle();
    });

    if (dust && !reduce) {
      for (var i = 0; i < 26; i++) {
        var m = document.createElement('i');
        m.style.setProperty('--x', (Math.random() * 100).toFixed(1));
        m.style.setProperty('--s', (2 + Math.random() * 4).toFixed(1) + 'px');
        m.style.setProperty('--d', (-Math.random() * 14).toFixed(1) + 's');
        m.style.setProperty('--t', (10 + Math.random() * 10).toFixed(1) + 's');
        m.style.setProperty('--dx', ((Math.random() - 0.5) * 120).toFixed(0));
        dust.appendChild(m);
      }
    }

    if (!reduce && window.matchMedia('(hover: hover)').matches) {
      page.addEventListener('pointermove', function (e) {
        var r = page.getBoundingClientRect();
        page.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        page.style.setProperty('--my', (e.clientY - r.top) + 'px');
      }, { passive: true });
    }
  })();

/* ---------- Home hero: rotating copy (auto-advance, pauses on hover/focus, reduced-motion aware) ---------- */
(function () {
  var box = document.querySelector('[data-hm]');
  if (!box) return;
  var copy = box.parentNode;
  var slides = [].slice.call(box.querySelectorAll('[data-hm-slide]'));
  var dots = [].slice.call(document.querySelectorAll('[data-hm-dot]'));
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var n = slides.length, cur = 0, timer = null, hovering = false, focused = false;
  var DELAY = 6500;

  function show(i) {
    cur = (i + n) % n;
    slides.forEach(function (s, k) {
      var on = k === cur;
      s.classList.toggle('is-on', on);
      s.setAttribute('aria-hidden', on ? 'false' : 'true');
      if (on) s.removeAttribute('inert'); else s.setAttribute('inert', '');
    });
    dots.forEach(function (d, k) {
      d.classList.toggle('is-on', k === cur);
      d.setAttribute('aria-pressed', k === cur ? 'true' : 'false');
    });
  }
  function stop() { if (timer) { clearInterval(timer); timer = null; } }
  function play() {
    stop();
    if (reduce.matches || hovering || focused) return;
    timer = setInterval(function () { show(cur + 1); }, DELAY);
  }

  dots.forEach(function (d, k) {
    d.addEventListener('click', function () { show(k); play(); });
  });
  if (copy) {
    copy.addEventListener('pointerenter', function () { hovering = true; play(); });
    copy.addEventListener('pointerleave', function () { hovering = false; play(); });
    copy.addEventListener('focusin', function () { focused = true; play(); });
    copy.addEventListener('focusout', function () { focused = false; play(); });
  }
  show(0);
  play();
})();

/* ---------- Home 2: finish chips swap the finish photo, its name and its note ---------- */
(function () {
  var chips = [].slice.call(document.querySelectorAll('.hm-sw'));
  if (!chips.length) return;
  var img = document.querySelector('.hm-finish-img');
  var nm = document.querySelector('[data-fname]');
  var nt = document.querySelector('[data-fnote]');
  var show = function (chip) {
    chips.forEach(function (c) {
      var on = c === chip;
      c.classList.toggle('is-on', on);
      c.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (img) { img.setAttribute('src', chip.getAttribute('data-src')); img.setAttribute('alt', chip.getAttribute('data-name') + ', close view'); }
    if (nm) nm.textContent = chip.getAttribute('data-name');
    if (nt) nt.textContent = chip.getAttribute('data-note');
  };
  chips.forEach(function (c) { c.addEventListener('click', function () { show(c); }); });
})();
