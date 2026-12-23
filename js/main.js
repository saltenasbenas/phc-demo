/* PHC demo: all scripts in one file so the page also works when opened by double-click (file://). */
(() => {
'use strict';
  // ---- header.js ----
// Sticky header shadow, desktop dropdowns and the mobile menu dialog.

function initHeader() {
  const header = document.querySelector('[data-header]');
  if (!header) return;
  let ticking = false;
  let lastY = window.scrollY;
  // Headroom: hide the header while scrolling down, bring it back on any scroll up.
  // It stays put while a menu is open, the pointer is on it, or focus is inside it.
  const update = () => {
    const y = Math.max(window.scrollY, 0);
    const delta = y - lastY;
    header.classList.toggle('is-scrolled', y > 8);
    const busy = header.matches(':hover, :focus-within') || header.querySelector('.is-open');
    if (y < header.offsetHeight * 2 || busy) {
      header.classList.remove('is-hidden');
    } else if (delta > 6) {
      header.classList.add('is-hidden');
    } else if (delta < -6) {
      header.classList.remove('is-hidden');
    }
    if (Math.abs(delta) > 6) lastY = y;
    ticking = false;
  };
  header.addEventListener('focusin', () => header.classList.remove('is-hidden'));
  window.addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(update); ticking = true; }
  }, { passive: true });
  update();
}

function initDropdowns() {
  const items = [...document.querySelectorAll('[data-dropdown]')];
  const close = (item) => {
    item.classList.remove('is-open');
    item.querySelector('button').setAttribute('aria-expanded', 'false');
  };
  items.forEach((item) => {
    const btn = item.querySelector('button');
    btn.addEventListener('click', () => {
      const open = !item.classList.contains('is-open');
      items.forEach(close);
      if (open) { item.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); }
    });
    item.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && item.classList.contains('is-open')) { close(item); btn.focus(); }
    });
    item.addEventListener('focusout', (e) => { if (!item.contains(e.relatedTarget)) close(item); });
  });
  document.addEventListener('click', (e) => { items.forEach((item) => { if (!item.contains(e.target)) close(item); }); });
}

function initMobileMenu() {
  const dialog = document.querySelector('[data-menu]');
  const opener = document.querySelector('[data-menu-open]');
  if (!dialog || !opener || typeof dialog.showModal !== 'function') return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  const burger = dialog.querySelector('.burger');
  let timer;

  const open = () => {
    clearTimeout(timer);
    dialog.showModal();
    document.documentElement.style.overflow = 'hidden';
    opener.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      dialog.classList.add('is-open');
      burger && burger.classList.add('is-cross');
    }));
  };
  const close = () => {
    if (!dialog.open || !dialog.classList.contains('is-open')) return;
    dialog.classList.remove('is-open');
    burger && burger.classList.remove('is-cross');
    opener.setAttribute('aria-expanded', 'false');
    const done = () => {
      dialog.querySelectorAll('.mobile-menu__group.is-expanded').forEach((g) => { g.classList.remove('is-expanded'); g.querySelector('[data-mm-toggle]').setAttribute('aria-expanded', 'false'); });
      dialog.close(); document.documentElement.style.overflow = ''; opener.focus({ preventScroll: true }); };
    if (reduce.matches) done(); else timer = setTimeout(done, 560);
  };

  dialog.querySelectorAll('[data-mm-toggle]').forEach((btn) => btn.addEventListener('click', () => {
    const group = btn.closest('.mobile-menu__group');
    const on = !group.classList.contains('is-expanded');
    dialog.querySelectorAll('.mobile-menu__group.is-expanded').forEach((g) => {
      if (g !== group) { g.classList.remove('is-expanded'); g.querySelector('[data-mm-toggle]').setAttribute('aria-expanded', 'false'); }
    });
    group.classList.toggle('is-expanded', on);
    btn.setAttribute('aria-expanded', String(on));
  }));

  opener.addEventListener('click', open);
  dialog.querySelector('[data-menu-close]').addEventListener('click', close);
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); close(); });          // Escape
  dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); });    // backdrop
  dialog.querySelectorAll('a').forEach((a) => a.addEventListener('click', close));
  window.matchMedia('(min-width: 1200px)').addEventListener('change', (e) => { if (e.matches && dialog.open) close(); });
}

// Logo: CSS plays the intro on load; once the last star lands, hover may replay a twinkle.
function initLogo() {
  const logo = document.querySelector('.site-header__logo');
  if (!logo || !logo.querySelector('.logo')) return;
  const ready = () => logo.classList.add('is-ready');
  const last = logo.querySelector('.logo__spark--3');
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !last) { ready(); return; }
  last.addEventListener('animationend', ready, { once: true });
  setTimeout(ready, 2600); // fallback if the animation never runs
}

// Services mega menu: the hovered or focused service swaps the photo on the right.
function initMegaMenu() {
  const root = document.querySelector('[data-mega-root]');
  if (!root) return;
  const links = [...root.querySelectorAll('[data-mega]')];
  const figs = [...root.querySelectorAll('[data-mega-fig]')];
  const show = (i) => {
    links.forEach((l, n) => l.classList.toggle('is-active', n === i));
    figs.forEach((f, n) => f.classList.toggle('is-active', n === i));
  };
  links.forEach((link, i) => {
    link.addEventListener('pointerenter', () => show(i));
    link.addEventListener('focus', () => show(i));
  });
}

  // ---- reveal.js ----
// Hero load sequence and scroll reveals.

function initHero() {
  const hero = document.querySelector('.hero');
  if (!hero) return;
  hero.querySelectorAll('[data-hero-step]').forEach((el, i) => el.style.setProperty('--i', i));
  const img = hero.querySelector('.hero__img');
  const go = () => requestAnimationFrame(() => hero.classList.add('is-loaded'));
  if (!img || img.complete) go();
  else {
    img.addEventListener('load', go, { once: true });
    img.addEventListener('error', go, { once: true });
    setTimeout(go, 1200); // never hold the page back for a slow photo
  }
}

function initReveal() {
  const targets = document.querySelectorAll('[data-reveal], [data-note], .section-title, .giving__kicker, .team__badge, .gift-card__ribbon');
  if (!('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-in'));
    return;
  }

  // Stagger siblings that reveal together (cards in a row, list items)
  const groups = new Map();
  document.querySelectorAll('[data-reveal]').forEach((el) => {
    const parent = el.parentElement;
    if (!groups.has(parent)) groups.set(parent, []);
    groups.get(parent).push(el);
  });
  groups.forEach((list) => list.forEach((el, i) => el.style.setProperty('--d', `${Math.min(i, 5) * 90}ms`)));

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });

  targets.forEach((el) => io.observe(el));
}

// The yellow rule under a heading matches the widest line of text, not the box (wrapped headings keep a wide box).
function initRuleWidths() {
  const titles = document.querySelectorAll('.section-title');
  const measure = () => titles.forEach((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const left = el.getBoundingClientRect().left;
    let right = 0;
    for (const r of range.getClientRects()) right = Math.max(right, r.right - left);
    if (right) el.style.setProperty('--rule-w', `${Math.ceil(right)}px`);
  });
  measure();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  let t;
  window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(measure, 120); });
}

// Visit note: split the handwritten quote into letters so CSS can type it out after the checks tick.
// Screen readers read the full quote from a hidden copy.
function initVisitNote() {
  const quote = document.querySelector('[data-note] .visit-note__quote');
  if (!quote || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const text = quote.textContent;
  const letters = [...text].map((ch, i) => `<span class="ch" style="--c:${i}">${ch === ' ' ? ' ' : ch}</span>`).join('');
  quote.innerHTML = `<span class="visually-hidden">${text}</span><span aria-hidden="true">${letters}</span>`;
  quote.closest('[data-note]').style.setProperty('--chars', text.length);
}

  // ---- price-check.js ----
// Price check: average prices from the live price table (Seattle bookings).
// Rows: home size. Columns: every two weeks, monthly, deep clean, move in or out.
const PRICES = [
  [160, 163, 289, 324],
  [163, 170, 345, 479],
  [182, 188, 491, 705],
  [207, 220, 628, 846],
];

function initPriceCheck() {
  const form = document.querySelector('[data-price-check]');
  if (!form) return;
  const size = form.elements.size;
  const kind = form.elements.kind;
  const out = form.querySelector('[data-price]');
  const label = form.querySelector('[data-price-label]');
  let current = String(PRICES[0][0]);

  // Odometer: one strip of 0-9 per digit; each strip slides to its digit (CSS transition, staggered).
  // Screen readers get the plain price from a visually hidden span.
  const strip = '<span class="odo__strip">' + [...'0123456789'].map((d) => `<span>${d}</span>`).join('') + '</span>';
  const build = (digits) => {
    out.innerHTML = `<span class="visually-hidden">$${digits}</span><span class="odo" aria-hidden="true"><span class="odo__cur">$</span>`
      + [...digits].map((_, i) => `<span class="odo__cell" style="--i:${i}">${strip}</span>`).join('') + '</span>';
  };
  const set = (digits) => {
    out.querySelector('.visually-hidden').textContent = `$${digits}`;
    out.querySelectorAll('.odo__strip').forEach((el, i) => el.style.setProperty('--n', digits[i]));
  };

  const update = () => {
    const target = String(PRICES[Number(size.value)][Number(kind.value)]);
    label.textContent = Number(kind.value) >= 2 ? 'Average for this clean' : 'Average per visit';
    if (target.length !== current.length) { build(target); }
    set(target);
    current = target;
    out.classList.remove('is-bump');
    void out.offsetWidth; // restart the colour flash
    out.classList.add('is-bump');
  };

  size.addEventListener('change', update);
  kind.addEventListener('change', update);
  build(current);
  set(current);
}

  // ---- slider.js ----
// Scroll-snap sliders with previous/next buttons, edge states and an optional progress bar.
// Native scrolling does the work, so touch swipe and trackpads behave as users expect.

function initSliders() {
  document.querySelectorAll('[data-slider]').forEach((root) => {
    const track = root.querySelector('[data-slider-track]');
    const prev = root.querySelector('[data-slider-prev]');
    const next = root.querySelector('[data-slider-next]');
    const bar = root.querySelector('[data-slider-bar]');
    if (!track) return;

    const step = () => {
      const slide = track.querySelector('.slider__slide');
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      const per = slide ? slide.getBoundingClientRect().width + gap : track.clientWidth;
      return Math.max(per, Math.floor(track.clientWidth / per) * per);
    };

    const update = () => {
      const max = track.scrollWidth - track.clientWidth - 2;
      if (prev) prev.disabled = track.scrollLeft <= 2;
      if (next) next.disabled = track.scrollLeft >= max;
      if (bar && track.scrollWidth > 0) {
        bar.style.width = `${(track.clientWidth / track.scrollWidth) * 100}%`;
        bar.style.left = `${(track.scrollLeft / track.scrollWidth) * 100}%`;
      }
    };

    prev?.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
    next?.addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
    track.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
    track.addEventListener('keydown', (e) => {
      if (e.target !== track) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); next?.click(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); prev?.click(); }
    });
    new ResizeObserver(update).observe(track);
    update();
  });
}

  // ---- accordion.js ----
// FAQ accordion. Height animates with grid-template-rows, so no measuring is needed.

function initAccordion() {
  document.querySelectorAll('[data-accordion]').forEach((root) => {
    root.querySelectorAll('.accordion__trigger').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = btn.closest('.accordion__item');
        const open = !item.classList.contains('is-open');
        item.classList.toggle('is-open', open);
        btn.setAttribute('aria-expanded', String(open));
      });
    });
  });
}

  // ---- compare.js ----
// Before and after compare. A transparent range input sits on top, so mouse, touch and keyboard all work.

function initCompare() {
  document.querySelectorAll('[data-compare]').forEach((root) => {
    const frame = root.querySelector('.compare__frame');
    const range = root.querySelector('.compare__range');
    if (!frame || !range) return;
    const set = () => frame.style.setProperty('--pos', `${range.value}%`);
    range.addEventListener('input', set);
    range.addEventListener('pointerdown', () => frame.classList.add('is-dragging'));
    window.addEventListener('pointerup', () => frame.classList.remove('is-dragging'));
    set();

    // A one-time hint sweep the first time the slider scrolls into view
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const keys = [50, 30, 70, 50];
      let k = 0;
      const tick = () => {
        if (frame.classList.contains('is-dragging') || document.activeElement === range) return;
        range.value = keys[k];
        frame.classList.add('is-hinting');
        frame.style.setProperty('--pos', `${keys[k]}%`);
        k += 1;
        if (k < keys.length) setTimeout(tick, 520);
        else setTimeout(() => frame.classList.remove('is-hinting'), 520);
      };
      setTimeout(tick, 700);
    }, { threshold: 0.6 });
    io.observe(frame);
  });
}

  // ---- tilt.js ----
// Gift card tilts toward the pointer (desktop only, off with reduced motion).

function initTilt() {
  const stage = document.querySelector('[data-tilt]');
  if (!stage) return;
  const card = stage.querySelector('.gift-card');
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!card || !fine.matches || reduce.matches) return;

  stage.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    card.style.setProperty('--ry', `${x * 14}deg`);
    card.style.setProperty('--rx', `${-y * 14}deg`);
    card.style.setProperty('--gx', `${(x + 0.5) * 100}%`);
    card.style.setProperty('--gy', `${(y + 0.5) * 100}%`);
  });
  stage.addEventListener('pointerleave', () => {
    ['--rx', '--ry', '--gx', '--gy'].forEach((p) => card.style.removeProperty(p));
  });
}

  // ---- sticky-cta.js ----
// Phone-only bar with Get a quote and Call. Shows after the hero, hides once the footer is reached.

function initStickyCta() {
  const bar = document.querySelector('[data-sticky-cta]');
  const hero = document.querySelector('.hero');
  const footer = document.querySelector('.site-footer');
  if (!bar || !hero || !('IntersectionObserver' in window)) return;
  let pastHero = false;
  let footerOn = false;
  const sync = () => bar.classList.toggle('is-visible', pastHero && !footerOn);

  new IntersectionObserver(([e]) => { pastHero = !e.isIntersecting; sync(); }, { threshold: 0 }).observe(hero);
  if (footer) new IntersectionObserver(([e]) => { footerOn = e.isIntersecting || e.boundingClientRect.top < 0; sync(); }, { threshold: 0 }).observe(footer);
}


const ready = (fn) => (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fn) : fn());

ready(() => {
  initHero();
  initHeader();
  initDropdowns();
  initLogo();
  initMegaMenu();
  initMobileMenu();
  initRuleWidths();
  initVisitNote();
  initReveal();
  initPriceCheck();
  initSliders();
  initAccordion();
  initCompare();
  initTilt();
  initStickyCta();
});

})();
