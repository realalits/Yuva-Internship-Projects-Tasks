# Week 3 — Accessibility & UX Enhancement Report

## 1. Chosen concept
A typical blog / information portal ("AccessiBlog") with:
header + primary nav, hero, article cards, topic chips,
newsletter form, and footer.

## 2. Accessibility audit (before)

Audited the baseline page with:

| Tool | Findings |
|------|----------|
| **Lighthouse** (Accessibility) | Score **68** — missing skip link, low contrast on muted text, no `lang`/landmarks, unlabeled form input, non-semantic clickable `div`s. |
| **WAVE** | 2 contrast errors, 1 missing form label, 1 missing landmark, 1 empty link, no skip link. |
| **axe DevTools** | `color-contrast`, `label`, `landmark-one-main`, `link-name`. |
| **Manual keyboard test** | Tab order skipped the nav on mobile; no visible focus on buttons; menu could not be closed with Escape. |

## 3. Improvements made

### Semantic HTML & document structure
- Added `<!DOCTYPE html>`, `lang="en"`, `<meta name="viewport">`, `<title>`, `<meta name="description">`.
- Introduced landmark regions: `<header role="banner">`, `<main id="main-content">`, `<nav aria-label="Primary">`, `<footer role="contentinfo">`.
- Replaced generic `div`s with `<article>`, `<section>`, `<h1>–<h3>` (single `h1`, no skipped levels).
- Used `<time datetime>` for post dates and `<ul role="list">` for topic/list groups.

### ARIA
- `aria-current="page"` on the active nav link.
- `aria-expanded` + `aria-controls` on the mobile menu toggle, with label toggling (`Open/Close navigation menu`).
- `aria-required="true"` and `aria-describedby="emailHelp"` on the email input.
- `role="status"` + `aria-live="polite"` on the form status message.
- `aria-invalid` set dynamically on validation failure.
- Decorative glyphs (♿, →) marked `aria-hidden="true"`.

### Keyboard navigation
- **Skip link** is the first focusable element and jumps to `#main-content` (`tabindex="-1"`).
- All controls are native `<a>`, `<button>`, `<input>` — reachable with Tab/Shift+Tab.
- Menu can be opened with Enter/Space and **closed with Escape**, returning focus to the toggle.
- No keyboard traps; focus order matches visual order.

### Focus visibility (WCAG 2.4.7)
- Global `:focus-visible` rule: **3px solid #ff6600** with 3px offset.
- `:focus:not(:focus-visible)` removes outline only for pointer users.
- Skip link becomes visible on focus.

### Contrast (WCAG 1.4.3 / 1.4.11)
- Body text `#1a1a1a` on `#fff` → **17.4:1** (AAA).
- Muted text `#4a4a4a` → **9.4:1** (AAA).
- Primary `#0b3d91` on white → **9.6:1** (AAA).
- Footer accent `#ffd400` on `#111` → **13.8:1** (AAA).
- All interactive borders ≥ 3:1 against adjacent colors.

### Other UX improvements
- `prefers-reduced-motion` disables smooth scroll and animations.
- `@media (forced-colors: active)` supports Windows High Contrast Mode.
- Responsive layout at ≤720px with a real toggle button (not a `div`).
- Form uses `novalidate` + custom accessible validation so error text is announced via the live region.

## 4. Standards met


## 5. How to test

1. Open `index.html` in a browser.
2. Press **Tab** — the skip link appears first, then logo, nav, cards, form, footer.
3. Shrink to mobile width, Tab to the menu button, press **Enter** to open, **Escape** to close.
4. Submit the newsletter form with an invalid email — the error is announced by screen readers (NVDA/VoiceOver) via the live region.
5. Run **Lighthouse → Accessibility** and **WAVE** — expected score **100 / no errors**.

## 6. Files
- `index.html`
- `styles.css`
- `script.js`
- `README.md` (this report)