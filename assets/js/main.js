/* Orgenetics — navigation & interaction (no animation logic here) */
(() => {
  'use strict';
  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  // If GSAP never arrives (offline CDN, blocked, error) un-hide all content.
  const failsafe = setTimeout(() => {
    if (!root.classList.contains('anim-ready')) root.classList.add('no-gsap');
  }, 4000);
  window.addEventListener('load', () => {
    if (!window.gsap || !window.ScrollTrigger) { root.classList.add('no-gsap'); clearTimeout(failsafe); }
  });

  /* ---------- Header: solid on scroll ---------- */
  const header = $('[data-header]');
  const setScrolled = () => header.classList.toggle('is-scrolled', window.scrollY > 24);
  setScrolled();
  window.addEventListener('scroll', setScrolled, { passive: true });

  /* ---------- Mobile menu ---------- */
  const burger = $('[data-burger]');
  const nav = $('[data-nav]');
  const desktop = window.matchMedia('(min-width: 1200px)');

  const setMenu = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    header.classList.toggle('is-open', open);
    document.body.classList.toggle('is-locked', open);
    if (!open) closeMega();
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  desktop.addEventListener('change', (e) => { if (e.matches) setMenu(false); });

  /* ---------- Products mega menu ---------- */
  const megaItem = $('[data-mega]');
  const megaToggle = $('[data-mega-toggle]', megaItem);
  const megaPanel = $('[data-mega-panel]', megaItem);
  let hoverTimer;

  function openMega() { clearTimeout(hoverTimer); megaToggle.setAttribute('aria-expanded', 'true'); megaPanel.classList.add('is-open'); }
  function closeMega() { clearTimeout(hoverTimer); megaToggle.setAttribute('aria-expanded', 'false'); megaPanel.classList.remove('is-open'); }
  const isOpen = () => megaToggle.getAttribute('aria-expanded') === 'true';

  megaToggle.addEventListener('click', () => (isOpen() ? closeMega() : openMega()));
  // Hover-intent on desktop with a real pointer only
  const canHover = window.matchMedia('(hover: hover) and (min-width: 1200px)');
  megaItem.addEventListener('pointerenter', (e) => { if (canHover.matches && e.pointerType === 'mouse') openMega(); });
  megaItem.addEventListener('pointerleave', (e) => { if (canHover.matches && e.pointerType === 'mouse') hoverTimer = setTimeout(closeMega, 180); });
  megaItem.addEventListener('focusout', (e) => { if (desktop.matches && !megaItem.contains(e.relatedTarget)) closeMega(); });

  document.addEventListener('click', (e) => {
    if (isOpen() && desktop.matches && !megaItem.contains(e.target)) closeMega();
    if (e.target.closest('.nav a') && !desktop.matches) setMenu(false); // follow link, close drawer
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (isOpen() && desktop.matches) { closeMega(); megaToggle.focus(); }
    else if (nav.classList.contains('is-open')) { setMenu(false); burger.focus(); }
  });

  /* ---------- Video modal (YouTube loads only on demand) ---------- */
  const modal = $('[data-video-modal]');
  const frame = $('[data-video-frame]', modal);
  let lastTrigger;
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-video]');
    if (trigger && modal.showModal) {
      e.preventDefault();
      lastTrigger = trigger;
      frame.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${trigger.dataset.video}?rel=0&autoplay=1" title="Orgenetics: Your innovation partner since 2007" allow="autoplay; encrypted-media; picture-in-picture; fullscreen"></iframe>`;
      frame.classList.remove('is-ready');
      frame.firstElementChild.addEventListener('load', () => frame.classList.add('is-ready'), { once: true });
      modal.showModal();
    }
    if (e.target.closest('[data-video-close]') || e.target === modal) modal.close();
  });
  modal.addEventListener('close', () => { frame.innerHTML = ''; lastTrigger?.focus(); });

  /* ---------- Misc ---------- */
  const year = $('[data-year]');
  if (year) year.textContent = new Date().getFullYear();
})();
