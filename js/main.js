// Page shell: maths rendering, collapse/expand, deep links, sticky mini-nav,
// lazy widget initialisation and the 3D-model slot.

const WIDGETS = {
  w1: 'w1-timeline.js', w2: 'w2-transmon.js', w3: 'w3-sweetspot.js', w4: 'w4-spectrum.js',
  w5: 'w5-dispersive.js', w6: 'w6-decoherence.js', w7: 'w7-regime.js', w8: 'w8-results.js', w9: 'w9-bloch.js',
  schem: 'schematic.js',
};
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- KaTeX ----------
const KATEX_OPTS = {
  delimiters: [
    { left: '\\[', right: '\\]', display: true },
    { left: '\\(', right: '\\)', display: false },
  ],
  ignoredClasses: ['more', 'no-math'],
  throwOnError: false,
  strict: 'ignore',
};
function renderMath(el, opts = KATEX_OPTS) {
  if (window.renderMathInElement) {
    window.renderMathInElement(el, opts);
    // wrap display maths so long equations scroll instead of overflowing
    el.querySelectorAll('.katex-display').forEach((d) => {
      if (!d.parentElement.classList.contains('eq')) {
        const w = document.createElement('div'); w.className = 'eq';
        d.replaceWith(w); w.appendChild(d);
      }
    });
  }
}

// ---------- Widgets ----------
async function mountNode(node) {
  if (node.hasAttribute('data-ready')) return;
  node.setAttribute('data-ready', '1');
  const file = WIDGETS[node.dataset.widget];
  if (!file) return;
  try {
    const mod = await import(`./widgets/${file}`);
    mod.mount(node);
    renderMath(node, { ...KATEX_OPTS, ignoredClasses: ['no-math'] });
    window.dispatchEvent(new Event('twin:widget'));
  } catch (err) {
    node.textContent = 'This widget failed to load.';
    console.error(err); // eslint-disable-line no-console
  }
}
async function initWidgets(scope) {
  for (const node of scope.querySelectorAll('[data-widget]:not([data-ready])')) await mountNode(node);
}

// Widgets shown on the page (not behind "Learn more") start when they come near
// the viewport, so the page loads fast and off-screen animations cost nothing.
function lazyWidgets() {
  const nodes = [...document.querySelectorAll('[data-widget]:not([data-ready])')]
    .filter((n) => !n.closest('.more'));
  if (!('IntersectionObserver' in window)) { nodes.forEach(mountNode); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      mountNode(e.target);
    });
  }, { rootMargin: '600px 0px' });
  nodes.forEach((n) => io.observe(n));
}
// ---------- Collapse / expand ----------
function blockOf(el) { return el && el.closest('.block'); }
function setOpen(block, open, { updateHash = true } = {}) {
  const btn = block.querySelector(':scope > .more-btn');
  const more = btn && document.getElementById(btn.getAttribute('aria-controls'));
  if (!btn || !more) return;
  const was = btn.getAttribute('aria-expanded') === 'true';
  if (was === open) return;
  btn.setAttribute('aria-expanded', String(open));
  btn.querySelector('.lbl').textContent = open ? 'Show less' : 'Learn more';
  more.hidden = !open;
  block.classList.toggle('is-open', open);
  if (open && !more.dataset.rendered) {
    more.dataset.rendered = '1';
    renderMath(more, { ...KATEX_OPTS, ignoredClasses: ['no-math'] });
    initWidgets(more);
  }
  if (open && updateHash && block.id) history.replaceState(null, '', '#' + block.id);
}

document.querySelectorAll('.block > .more-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const block = btn.closest('.block');
    setOpen(block, btn.getAttribute('aria-expanded') !== 'true');
  });
});

// ---------- Deep links ----------
// While the page is still loading (fonts, maths, images), layout keeps moving,
// so a deep link on first load scrolls instantly and re-aligns once things
// settle, unless the reader has started scrolling by themself.
let userMoved = false;
['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((t) =>
  window.addEventListener(t, () => { userMoved = true; }, { passive: true, once: true }));
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

function openTarget(id, { scroll = true, initial = false } = {}) {
  const el = id && document.getElementById(id);
  if (!el) return false;
  // a target inside a "Learn more" area: open every enclosing block
  let b = el.closest('.more') ? blockOf(el) : null;
  while (b) { setOpen(b, true, { updateHash: false }); b = blockOf(b.parentElement); }
  if (scroll && initial) {
    const align = () => { if (!userMoved) el.scrollIntoView({ behavior: 'auto', block: 'start' }); };
    requestAnimationFrame(align);
    if (document.readyState !== 'complete') window.addEventListener('load', align, { once: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(align);
    setTimeout(align, 600);
    setTimeout(align, 1500);
    // widgets above the target may mount (and grow) a little later
    window.addEventListener('twin:widget', align);
    setTimeout(() => window.removeEventListener('twin:widget', align), 6000);
  } else if (scroll) {
    requestAnimationFrame(() => el.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }));
  }
  return true;
}
function fromHash(initial = false) {
  const id = decodeURIComponent(location.hash.slice(1));
  if (id) openTarget(id, { initial: initial === true });
}
window.addEventListener('hashchange', () => fromHash());
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const id = a.getAttribute('href').slice(1);
  if (!document.getElementById(id)) return;
  e.preventDefault();
  history.replaceState(null, '', '#' + id);
  openTarget(id);
});

// ---------- Sticky mini-nav ----------
const nav = document.getElementById('mininav');
const map = document.getElementById('map');
if (nav && map && 'IntersectionObserver' in window) {
  new IntersectionObserver(([e]) => {
    const above = e.boundingClientRect.bottom < 0;
    const on = !e.isIntersecting && above;
    nav.classList.toggle('on', on);
    nav.inert = !on;
  }).observe(map);
  const links = [...nav.querySelectorAll('a[data-sec]')];
  const secs = links.map((l) => document.getElementById(l.dataset.sec));
  const mark = () => {
    const y = 80;
    let cur = secs[0];
    for (const s of secs) if (s.getBoundingClientRect().top <= y) cur = s;
    links.forEach((l) => l.setAttribute('aria-current', String(l.dataset.sec === cur.id)));
  };
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => { ticking = false; mark(); });
  }, { passive: true });
  mark();
}

// ---------- 3D model slot (section 10 of the spec) ----------
let modelFrame = null;
async function setup3d() {
  const slot = document.getElementById('slot3d');
  if (!slot) return;
  const frame = slot.querySelector('.frame');
  const ph = slot.querySelector('.placeholder');
  // placeholder: the poster's chip schematic from section 2
  const chip = document.getElementById('schem-chip');
  if (chip && ph && !ph.querySelector('svg')) {
    const c = chip.cloneNode(true); c.removeAttribute('id');
    c.setAttribute('aria-hidden', 'true');
    ph.insertBefore(c, ph.firstChild);
  }
  let ok = false;
  try {
    const r = await fetch('3d/index.html', { method: 'HEAD', cache: 'no-store' });
    ok = r.ok && (r.headers.get('content-type') || 'text/html').includes('html');
  } catch (_) { ok = false; }
  if (!ok) return;
  const ifr = document.createElement('iframe');
  ifr.src = '3d/index.html';
  ifr.loading = 'lazy';
  ifr.title = 'Interactive 3D model of the Wallraff 2004 chip';
  ifr.setAttribute('allow', 'fullscreen');
  frame.appendChild(ifr);
  if (ph) ph.hidden = true;
  const full = document.getElementById('slot3d-full');
  if (full) full.hidden = false;
  modelFrame = ifr;
}
// Forward-compatible hook: caption letters ask the model to fly to a part.
document.querySelectorAll('[data-focus]').forEach((b) => {
  b.addEventListener('click', () => {
    if (modelFrame && modelFrame.contentWindow) {
      modelFrame.contentWindow.postMessage({ type: 'twin:focus', target: b.dataset.focus }, '*');
    }
  });
});

// ---------- Boot ----------
function boot() {
  renderMath(document.body);
  lazyWidgets();
  setup3d();
  if (location.hash) fromHash(true);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
