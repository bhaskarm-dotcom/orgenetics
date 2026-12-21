/* Orgenetics — GSAP / ScrollTrigger motion layer.
   Content is visible by default. CSS hides start-states only when JS is on and
   motion is allowed (see "Motion states" in style.css); every reveal here ends by
   adding .is-done and clearing inline styles so hover transforms keep working. */
(() => {
  'use strict';
  const root = document.documentElement;
  const bail = () => root.classList.add('no-gsap');

  if (!window.gsap || !window.ScrollTrigger) return bail();
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; // CSS keeps everything visible

  const { gsap, ScrollTrigger } = window;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  try { init(); } catch (err) { console.error('[animations] falling back to static content', err); bail(); }

  /* ---------- helpers ---------- */
  function done(els) {
    gsap.utils.toArray(els).forEach((el) => {
      el.classList.add('is-done');
      gsap.set(el, { clearProps: 'opacity,transform,clipPath,visibility' });
    });
  }

  // Wrap every word in a masked span, preserving inline markup (<em>, <span>).
  function splitWords(el) {
    const words = [];
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(' '); return; }
            const w = document.createElement('span'); w.className = 'word';
            const i = document.createElement('span'); i.className = 'word__in'; i.textContent = part;
            w.append(i); frag.append(w); words.push(i);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1) walk(child);
      });
    };
    walk(el);
    return words;
  }

  /* Loader: logo + ring + live % tied to real asset loading (hero images, fonts), min ~1.6s */
  function runLoader(loader, onDone) {
    const bar = $('[data-loader-bar]', loader), pct = $('[data-loader-pct]', loader);
    const C = 2 * Math.PI * 26;
    const assets = $$('.hero__plant, .header__logo img');
    const total = assets.length + 1;
    const s = { time: 0, load: 0 };
    let loaded = 0, finished = false;

    const hit = () => { loaded++; gsap.to(s, { load: loaded / total, duration: 0.5, ease: 'power1.out', overwrite: 'auto' }); };
    assets.forEach((img) => (img.complete ? hit() : ['load', 'error'].forEach((ev) => img.addEventListener(ev, hit, { once: true }))));
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(hit);

    const finish = () => { if (finished) return; finished = true; gsap.ticker.remove(render); bar.style.strokeDashoffset = 0; pct.textContent = '100%'; gsap.delayedCall(0.25, onDone); };
    const render = () => {
      const p = Math.min(s.time, s.load);
      bar.style.strokeDashoffset = C * (1 - p);
      pct.textContent = Math.round(p * 100) + '%';
      if (p >= 0.999) finish();
    };
    gsap.to(s, { time: 1, duration: 1.6, ease: 'power1.inOut', overwrite: false });
    gsap.ticker.add(render);
    gsap.delayedCall(5, finish); // never trap the visitor behind a slow asset
  }

  // Letter-by-letter variant (words stay unbroken; each letter is its own span).
  function splitLetters(el) {
    const chars = [];
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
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
    };
    walk(el);
    return chars;
  }

  function init() {
    gsap.registerPlugin(ScrollTrigger);
    root.classList.add('anim-ready');

    /* ---------- split headings (hero is timed separately) ---------- */
    const splits = $$('[data-split]').map((el) => {
      const letters = el.dataset.split === 'letters';
      const words = letters ? splitLetters(el) : splitWords(el);
      if (letters) gsap.set(words, { opacity: 0, y: 14, scale: 0.9, filter: 'blur(8px)' });
      else gsap.set(words, { yPercent: 112 });
      el.classList.add('is-split');
      return { el, words, letters, hero: el.dataset.split === 'hero' };
    });

    /* ---------- page load: curtain → header → hero ---------- */
    const loader = $('.loader');
    const hero = splits.find((s) => s.hero);
    const intro = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });

    gsap.set('.hero__plant', { opacity: 0, scale: 0.7, y: 60 });
    gsap.set('.hero__badge', { scale: 0 });

    intro
      .to('.loader__center, .loader__caption', { opacity: 0, y: -16, duration: 0.45, ease: 'power2.in' })
      .to(loader, { yPercent: -100, duration: 0.9, ease: 'power4.inOut', onComplete: () => loader.remove() }, '-=0.1')
      .from('.header__logo, .burger, .nav__list > li, .nav__cta', { y: -18, opacity: 0, duration: 0.7, stagger: 0.05, clearProps: 'all' }, '-=0.35')
      .to(hero.words, { yPercent: 0, duration: 1.1, ease: 'power4.out', stagger: 0.055 }, '<0.05')
      .fromTo('.hero__arch', { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1.3, ease: 'power4.inOut', onComplete() { done(this.targets()); } }, '<0.1')
      .to('.hero__plant', { opacity: 1, scale: 1, y: 0, duration: 1.2, ease: 'back.out(1.3)', stagger: 0.1, onComplete: startFloat }, '<0.45')
      .to('.hero__badge', { scale: 1, duration: 0.8, ease: 'back.out(2)' }, '-=0.5')
      .fromTo('[data-hero-item]', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.1, onComplete() { done(this.targets()); } }, '-=1.2');

    window.scrollTo(0, 0); // always start at the top, even after a refresh mid-page
    runLoader(loader, () => intro.play());

    function startFloat() {
      $$('.hero__plant').forEach((el, i) => {
        el.classList.add('is-done');
        gsap.to(el, { y: i % 2 ? 12 : -12, rotation: gsap.utils.random(-3.5, 3.5), duration: gsap.utils.random(3.6, 5.2), ease: 'sine.inOut', yoyo: true, repeat: -1 });
      });
    }

    /* ---------- scroll reveals ---------- */
    splits.filter((s) => !s.hero).forEach(({ el, words, letters }) => {
      ScrollTrigger.create({
        trigger: el, start: 'top 86%', once: true,
        onEnter: () => (letters
          // scattered letter fade-in, like the Rainforest reference
          ? gsap.to(words, { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: 0.6, ease: 'power2.out', stagger: { amount: 0.6, from: 'random' }, onComplete() { gsap.set(words, { clearProps: 'filter,transform' }); } })
          : gsap.to(words, { yPercent: 0, duration: 1, ease: 'power4.out', stagger: 0.05 })),
      });
    });

    ScrollTrigger.batch('[data-anim="up"]', {
      start: 'top 90%', once: true,
      onEnter: (batch) => gsap.fromTo(batch, { opacity: 0, y: 32 }, {
        opacity: 1, y: 0, duration: 0.95, ease: 'power3.out', stagger: 0.1, overwrite: true,
        onComplete() { done(batch); },
      }),
    });

    $$('[data-anim="mask"]').forEach((el) => {
      const img = $('.mask__img', el);
      ScrollTrigger.create({
        trigger: el, start: 'top 85%', once: true,
        onEnter: () => {
          gsap.fromTo(el, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 1.3, ease: 'power4.inOut', onComplete: () => done(el) });
          if (img) gsap.fromTo(img, { scale: 1.45 }, { scale: img.hasAttribute('data-parallax-img') ? 1.15 : 1, duration: 1.9, ease: 'power3.out' });
        },
      });
    });

    /* supply-chain journey line scrubs with scroll, dots light up as it passes */
    const journey = $('[data-journey]');
    if (journey) {
      const steps = $$('.journey__step', journey);
      const marks = [0.01, 0.34, 0.67];
      gsap.to('[data-journey-fill]', {
        scaleX: 1, ease: 'none',
        scrollTrigger: {
          trigger: journey, start: 'top 80%', end: 'bottom 55%', scrub: 0.4,
          onUpdate: (self) => steps.forEach((s, i) => s.classList.toggle('is-on', self.progress >= marks[i])),
        },
      });
    }

    /* counters (verified figures only — see data-count in index.html) */
    $$('[data-count]').forEach((el) => {
      const target = +el.dataset.count, state = { v: 0 };
      el.textContent = '0';
      ScrollTrigger.create({
        trigger: el, start: 'top 92%', once: true,
        onEnter: () => gsap.to(state, { v: target, duration: 1.6, ease: 'power2.out', onUpdate: () => { el.textContent = Math.round(state.v); } }),
      });
    });

    /* ---------- desktop-only depth: parallax + pointer ---------- */
    const mm = gsap.matchMedia();

    mm.add('(min-width: 768px)', () => {
      gsap.to('.hero__stage', { yPercent: -7, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to('.hero__copy', { yPercent: 10, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

      $$('[data-parallax-img]').forEach((img) => {
        gsap.fromTo(img, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
      });

      $$('[data-parallax]').forEach((el) => {
        gsap.to(el, { y: +el.dataset.parallax, rotation: +el.dataset.parallax / 12, ease: 'none', scrollTrigger: { trigger: el.closest('section'), start: 'top bottom', end: 'bottom top', scrub: true } });
      });
    });

    mm.add('(min-width: 992px) and (hover: hover)', () => {
      const stage = $('[data-hero-stage]');
      const plants = $$('.hero__plant').map((el) => ({
        depth: +el.dataset.depth || 1,
        x: gsap.quickTo(el, 'xPercent', { duration: 1.1, ease: 'power3' }),
        y: gsap.quickTo(el, 'yPercent', { duration: 1.1, ease: 'power3' }),
      }));
      const move = (e) => {
        const r = stage.getBoundingClientRect();
        const nx = (e.clientX - (r.left + r.width / 2)) / r.width;
        const ny = (e.clientY - (r.top + r.height / 2)) / r.height;
        plants.forEach((p) => { p.x(nx * p.depth * -9); p.y(ny * p.depth * -9); });
      };
      const hero = $('[data-hero]');
      hero.addEventListener('pointermove', move);

      // Subtle magnetic pull on primary buttons
      const cleanups = $$('[data-magnetic]').map((btn) => {
        const qx = gsap.quickTo(btn, 'x', { duration: 0.6, ease: 'power3' });
        const qy = gsap.quickTo(btn, 'y', { duration: 0.6, ease: 'power3' });
        const onMove = (e) => { const r = btn.getBoundingClientRect(); qx((e.clientX - r.left - r.width / 2) * 0.22); qy((e.clientY - r.top - r.height / 2) * 0.3); };
        const onLeave = () => { qx(0); qy(0); };
        btn.addEventListener('pointermove', onMove); btn.addEventListener('pointerleave', onLeave);
        return () => { btn.removeEventListener('pointermove', onMove); btn.removeEventListener('pointerleave', onLeave); };
      });
      return () => { hero.removeEventListener('pointermove', move); cleanups.forEach((fn) => fn()); };
    });

    window.addEventListener('load', () => ScrollTrigger.refresh());
  }
})();
