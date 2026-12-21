# Orgenetics — Homepage Redesign (Phase 1)

A premium, nature-inspired redesign of the [Orgenetics](https://www.orgenetics.com/) homepage. Built with semantic HTML5, custom CSS (mobile-first) and vanilla JavaScript (ES6+), with GSAP + ScrollTrigger for motion. No frameworks.

Scope: **homepage only**. Links to inner pages point to the existing orgenetics.com site until those pages are redesigned.

## Pages

- `index.html` — the Phase 1 homepage (production direction).
- `index2.html` — **immersive banner concept**: full-screen layered scene (`assets/css/index2.css`, `assets/js/index2.js`) with a letter-by-letter title, pointer parallax and a full-screen carousel menu opened from the circular MENU button. Marked `noindex`; it does not modify `index.html`.

## Run locally

No build step. Serve the folder over HTTP (opening `index.html` directly also works, but a server matches production):

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Structure

```
index.html
assets/
  css/
    fonts.css        self-hosted @font-face (Manrope, Inter)
    style.css        tokens, base, components, sections, motion start-states
    responsive.css   mobile-first min-width overrides (576 / 768 / 992 / 1200 / 1440)
  js/
    main.js          navigation, mega menu, mobile drawer, video modal, fallbacks
    animations.js    all GSAP / ScrollTrigger motion (loader, hero, reveals, parallax)
    vendor/          gsap.min.js, ScrollTrigger.min.js (local, no CDN)
  fonts/             Manrope + Inter variable woff2 (latin)
  images/
    hero/ ingredients/ products/ sustainability/ icons/
```

## Design system

Everything is driven by CSS custom properties in `:root` (`assets/css/style.css`): colours, type scale (`clamp()`), spacing, radii, shadows and easing. Brand palette:

| Token | Value | Use |
|---|---|---|
| `--c-forest` | `#173D32` | Headings, dark sections |
| `--c-green` | `#477C48` | Accents, hovers |
| `--c-fresh` | `#83A96B` | Secondary accents |
| `--c-sage` | `#DCE7D7` | Soft surfaces |
| `--c-cream` / `--c-white` | `#F7F5ED` / `#FCFCF8` | Backgrounds |
| `--c-lime` | `#BCD025` | CTA accent (from the Orgenetics logo) |

Reusable components (BEM): `.btn` (`--primary`, `--ghost`, `--lime`, `--lg`), `.link-arrow`, `.eyebrow`, `.display`, `.fam` (family card), `.tile` (application tile), `.cert`, `.spot`, `.sc__block`. New inner pages can reuse the tokens, header/footer and these components as-is.

## Motion architecture

- **Content is visible by default.** Hidden start-states only apply when JS is on, GSAP loaded, **and** `prefers-reduced-motion: no-preference` (see "Motion states" at the bottom of `style.css`). If GSAP fails to load, `main.js` adds `.no-gsap` and everything shows.
- Reveal helpers are driven by data attributes: `data-anim="up|mask"`, `data-split` (word reveal) / `data-split="letters"` (letter reveal), `data-parallax`, `data-parallax-img`, `data-count`, `data-magnetic`.
- Each reveal ends by adding `.is-done` and clearing inline styles, so CSS hover transforms keep working.
- Buttons never transition `transform` in CSS (GSAP owns it), which avoids load-time jitter.
- Page loader (logo, progress ring and live % tied to real asset loading) locks scroll until it exits; it has a 5s failsafe.
- Illustrations in `images/sustainability/` and `images/icons/` are hand-built SVGs with CSS animations embedded, so they animate even as plain `<img>` and stop for reduced-motion users.

## Accessibility, SEO, performance

- Skip link, visible double-ring focus, keyboard-accessible mega menu (Esc to close), accessible mobile drawer, descriptive alt text, `aria-label` on split headings.
- Third-party links open in a new tab with `rel="noopener noreferrer"` and a screen-reader note.
- Unique title/description, Open Graph tags, Organization JSON-LD (only verified company details).
- WebP images, lazy loading, explicit image dimensions, self-hosted fonts and GSAP, YouTube loaded only when the video modal opens.

## Content sources and known gaps

- All copy, links, address, phone and trademark lines come from the existing site. Counters use only verifiable figures (12 areas of functionality, 7 certification marks).
- **Applications tiles** use product cutouts as decoration (the original site has no photos for those categories). Replace with licensed photography when available.
- **Certification badges** are low-resolution (155px) originals, upscaled with smoothing. Request high-resolution files from the client.
- `og:image` must be an absolute URL on deploy.
- Footer copyright line (`© <year> Orgenetics, Inc.`) is new; the original site has none. Confirm with the client.

## Tested

Chrome (headless, DevTools protocol): no horizontal overflow at 1920, 1440, 1366, 1200, 1024, 991, 767, 575, 390, 360px; mega menu, mobile drawer, video modal, reduced-motion and no-GSAP fallbacks verified. Lighthouse and automated WCAG/HTML validation have not been run yet.

---

Orgenetics® and the product family names are trademarks of Orgenetics, Inc.
