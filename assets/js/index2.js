/* Orgenetics — index2 (immersive banner concept): menu + GSAP intro/parallax */
(() => {
  'use strict';
  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ---------- menu (works without GSAP): vertical carousel, zoom-out banner ---------- */
  const btn = $('[data-bn-menu-btn]'), menu = $('[data-bn-menu]'), label = $('[data-bn-menu-label]');
  const viewport = $('[data-bn-viewport]'), list = $('[data-bn-list]');
  const items = $$('.bn-menu__item', list);
  let active = 0;

  // scroll=false (hover/click/focus) only highlights; the list never moves under the pointer.
  const setActive = (n, scroll = false) => {
    active = Math.max(0, Math.min(items.length - 1, n));
    items.forEach((it, i) => it.setAttribute('data-d', Math.abs(i - active)));
    const vh = viewport.clientHeight, lh = list.offsetHeight;
    if (lh <= vh) { list.style.transform = `translateY(${(vh - lh) / 2}px)`; return; }   // everything fits: centre once, never scroll
    if (!scroll) return;
    const it = items[active];
    list.style.transform = `translateY(${Math.min(0, Math.max(vh - lh, vh / 2 - (it.offsetTop + it.offsetHeight / 2)))}px)`;
  };
  const setMenu = (open) => {
    btn.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('is-open', open);
    document.body.classList.toggle('is-menu', open);
    document.body.classList.toggle('is-locked', open);
    label.textContent = open ? 'Close menu' : 'Menu';
    if (open) { setActive(0, true); $('a', items[0]).focus({ preventScroll: true }); }
  };
  btn.addEventListener('click', () => setMenu(btn.getAttribute('aria-expanded') !== 'true'));

  items.forEach((it, i) => {
    it.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') setActive(i, false); });
    $('a', it).addEventListener('focus', () => setActive(i, false));
  });
  let lock = 0;
  const step = (dir) => {
    const now = Date.now(); if (now - lock < 420) return; lock = now;
    const n = Math.max(0, Math.min(items.length - 1, active + dir));
    setActive(n, true); $('a', items[n]).focus({ preventScroll: true });
  };
  menu.addEventListener('wheel', (e) => { e.preventDefault(); if (Math.abs(e.deltaY) > 8) step(e.deltaY > 0 ? 1 : -1); }, { passive: false });
  let ty = 0;
  menu.addEventListener('touchstart', (e) => { ty = e.touches[0].clientY; }, { passive: true });
  menu.addEventListener('touchend', (e) => { const dy = ty - e.changedTouches[0].clientY; if (Math.abs(dy) > 50) step(dy > 0 ? 1 : -1); });
  document.addEventListener('keydown', (e) => {
    if (!menu.classList.contains('is-open')) return;
    if (e.key === 'Escape') { setMenu(false); btn.focus(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); step(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); step(-1); }
  });
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  window.addEventListener('resize', () => { if (menu.classList.contains('is-open')) setActive(active, true); });
  setActive(0, true);

  /* ---------- families rail: arrows + progress (works without GSAP) ---------- */
  const rail = $('[data-rail]');
  if (rail) {
    const bar = $('[data-rail-bar]'), step = () => Math.max(260, rail.clientWidth * 0.6);
    $('[data-rail-prev]').addEventListener('click', () => rail.scrollBy({ left: -step(), behavior: 'smooth' }));
    $('[data-rail-next]').addEventListener('click', () => rail.scrollBy({ left: step(), behavior: 'smooth' }));
    const upd = () => {
      const max = rail.scrollWidth - rail.clientWidth, frac = rail.clientWidth / rail.scrollWidth;
      bar.style.width = (frac * 100) + '%';
      bar.style.transform = `translateX(${max > 0 ? (rail.scrollLeft / max) * (1 / frac - 1) * 100 : 0}%)`;
    };
    rail.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd); upd();
  }
  const yr = $('[data-year]'); if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- animation guards ---------- */
  const fail = () => root.classList.add('no-gsap');
  setTimeout(() => { if (!root.classList.contains('anim-ready')) fail(); }, 4000);
  if (!window.gsap || !window.ScrollTrigger) return fail();
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const { gsap } = window;

  const done = (els) => gsap.utils.toArray(els).forEach((el) => { el.classList.add('is-done'); gsap.set(el, { clearProps: 'opacity,transform,visibility,clipPath' }); });

  function splitLetters(el) {
    const chars = [];
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    const walk = (node) => [...node.childNodes].forEach((child) => {
      if (child.nodeType === 3) {
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(' '); return; }
          const w = document.createElement('span'); w.className = 'lw'; w.setAttribute('aria-hidden', 'true');
          [...part].forEach((c) => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; w.append(s); chars.push(s); });
          frag.append(w);
        });
        child.replaceWith(frag);
      } else if (child.nodeType === 1) walk(child);
    });
    walk(el);
    return chars;
  }

  /* loader: live % from real asset loading, ~1.4s minimum, 5s failsafe */
  function runLoader(loader, onDone) {
    const bar = $('[data-loader-bar]', loader), pct = $('[data-loader-pct]', loader), C = 2 * Math.PI * 26;
    const assets = $$('.bn-photo__img, .bn-cut, .bn-logo img'), total = assets.length + 1, s = { time: 0, load: 0 };
    let loaded = 0, finished = false;
    const hit = () => { loaded++; gsap.to(s, { load: loaded / total, duration: 0.5, ease: 'power1.out', overwrite: 'auto' }); };
    assets.forEach((img) => (img.complete ? hit() : ['load', 'error'].forEach((ev) => img.addEventListener(ev, hit, { once: true }))));
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(hit);
    const finish = () => { if (finished) return; finished = true; gsap.ticker.remove(render); bar.style.strokeDashoffset = 0; pct.textContent = '100%'; gsap.delayedCall(0.25, onDone); };
    const render = () => { const p = Math.min(s.time, s.load); bar.style.strokeDashoffset = C * (1 - p); pct.textContent = Math.round(p * 100) + '%'; if (p >= 0.999) finish(); };
    gsap.to(s, { time: 1, duration: 1.4, ease: 'power1.inOut', overwrite: false });
    gsap.ticker.add(render);
    gsap.delayedCall(5, finish);
  }

  try {
    root.classList.add('anim-ready');
    const loader = $('[data-loader]'), hero = $('#banner'), scene = $('.bn-scene', hero);
    const title = $('[data-split="letters"]', hero), heroLetters = splitLetters(title), heroCuts = $$('.bn-cut', hero);
    gsap.set(heroLetters, { opacity: 0, y: 16, scale: 0.9, filter: 'blur(9px)' });
    title.classList.add('is-split');
    gsap.set(heroCuts, { opacity: 0, y: 80 });

    const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });
    tl.to('.loader__center, .loader__caption', { opacity: 0, y: -16, duration: 0.45, ease: 'power2.in' })
      .to(loader, { yPercent: -100, duration: 0.9, ease: 'power4.inOut', onComplete: () => loader.remove() }, '-=0.1')
      .fromTo(scene, { opacity: 0, scale: 1.12 }, { opacity: 1, scale: 1, duration: 2.2, ease: 'power2.out', onComplete: () => done(scene) }, '<0.1')
      .to(heroCuts, { opacity: 1, y: 0, duration: 1.6, stagger: 0.14, onComplete: startIdle }, '<0.3')
      .to(heroLetters, { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: 0.7, ease: 'power2.out', stagger: { amount: 1, from: 'random' }, onComplete: () => gsap.set(heroLetters, { clearProps: 'filter,transform' }) }, '-=1.4')
      .fromTo($$('[data-bn="up"]', hero), { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.14, onComplete() { done(this.targets()); } }, '-=0.5')
      .fromTo('[data-bn="chrome"]', { opacity: 0 }, { opacity: 1, duration: 0.9, stagger: 0.1, onComplete() { done(this.targets()); } }, '-=0.7');
    runLoader(loader, () => tl.play());

    function startIdle() {
      $$('.bn-cut').forEach((el, i) => gsap.to(el, { y: i % 2 ? 12 : -12, duration: gsap.utils.random(3.8, 5.4), ease: 'sine.inOut', yoyo: true, repeat: -1 }));
    }

    /* pointer parallax: nearer layers move more (real pointers only) */
    if (window.matchMedia('(hover: hover) and (min-width: 768px)').matches) {
      const movers = $$('.bn-layer[data-depth], .bn-photo__img[data-depth], .bn-cut[data-depth]').map((el) => ({
        k: +el.dataset.depth,
        x: gsap.quickTo(el, 'xPercent', { duration: 1.4, ease: 'power3' }),
        y: gsap.quickTo(el, 'yPercent', { duration: 1.4, ease: 'power3' }),
      }));
      window.addEventListener('pointermove', (e) => {
        const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
        movers.forEach((m) => { m.x(nx * m.k * -2.2); m.y(ny * m.k * -1.4); });
      }, { passive: true });
    }
    sections();
  } catch (err) { console.error('[index2] falling back to static', err); fail(); }

  /* ---------- sections 2 + 3: scroll-driven reveals ---------- */
  function sections() {
    const { ScrollTrigger } = window;
    gsap.registerPlugin(ScrollTrigger);

    // section titles: scattered letter reveal when they scroll into view
    $$('[data-split="sec"]').forEach((t) => {
      const l = splitLetters(t);
      gsap.set(l, { opacity: 0, y: 16, scale: 0.9, filter: 'blur(9px)' });
      t.classList.add('is-split');
      ScrollTrigger.create({
        trigger: t, start: 'top 86%', once: true,
        onEnter: () => gsap.to(l, { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: 0.7, ease: 'power2.out', stagger: { amount: 0.9, from: 'random' }, onComplete: () => gsap.set(l, { clearProps: 'filter,transform' }) }),
      });
    });

    ScrollTrigger.batch('[data-reveal]', {
      start: 'top 90%', once: true,
      onEnter: (batch) => gsap.fromTo(batch, { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.12, overwrite: true, onComplete() { done(batch); } }),
    });

    $$('[data-mask]').forEach((el) => ScrollTrigger.create({
      trigger: el, start: 'top 85%', once: true,
      onEnter: () => gsap.fromTo(el, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 1.3, ease: 'power4.inOut', onComplete: () => done(el) }),
    }));

    // depth: background and panel images drift slower than the page
    $$('.sec__bgimg').forEach((img) => gsap.fromTo(img, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: img.closest('.sec'), start: 'top bottom', end: 'bottom top', scrub: true } }));
    $$('.chap__img').forEach((img) => gsap.fromTo(img, { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: img.closest('.chap'), start: 'top bottom', end: 'bottom top', scrub: true } }));

    // chapter artwork wipes in like a curtain (left chapter from the left, right chapter from the right) while the image settles
    $$('[data-wipe]').forEach((el) => {
      const from = el.dataset.wipe === 'l' ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)', img = $('.chap__img', el);
      ScrollTrigger.create({
        trigger: el, start: 'top 72%', once: true,
        onEnter: () => {
          gsap.fromTo(el, { clipPath: from }, { clipPath: 'inset(0 0% 0 0%)', duration: 1.5, ease: 'power4.inOut', onComplete: () => done(el) });
          gsap.fromTo(img, { scale: 1.18 }, { scale: 1, duration: 2.2, ease: 'power3.out' });
        },
      });
    });

    // verified figures only (12 areas of functionality, 7 certification marks)
    $$('[data-count]').forEach((el) => {
      const target = +el.dataset.count, st = { v: 0 };
      el.textContent = '0';
      ScrollTrigger.create({ trigger: el, start: 'top 92%', once: true, onEnter: () => gsap.to(st, { v: target, duration: 1.6, ease: 'power2.out', onUpdate: () => { el.textContent = Math.round(st.v); } }) });
    });

    // seed-to-warehouse line fills as you scroll; dots light up as it passes
    const journey = $('[data-journey]');
    if (journey) {
      const steps = $$('.sec-journey__step', journey), marks = [0.01, 0.34, 0.67];
      gsap.to('[data-journey-fill]', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: journey, start: 'top 80%', end: 'bottom 50%', scrub: 0.4, onUpdate: (self) => steps.forEach((s, i) => s.classList.toggle('is-on', self.progress >= marks[i])) } });
    }
    window.addEventListener('load', () => ScrollTrigger.refresh());
  }
})();
