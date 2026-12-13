// Small DOM helpers shared by the widgets: sliders, chips, readouts, throttling.

let uid = 0;
export const nextId = (p = 'u') => `${p}${++uid}`;

export function el(tag, attrs = {}, children = []) {
  const e = document.createElement(tag);
  for (const k in attrs) {
    if (attrs[k] == null) continue;
    if (k === 'text') e.textContent = attrs[k];
    else if (k === 'html') e.innerHTML = attrs[k];
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), attrs[k]);
    else e.setAttribute(k, attrs[k]);
  }
  for (const c of [].concat(children)) if (c != null) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  return e;
}

// Run fn at most once per animation frame.
export function rafThrottle(fn) {
  let queued = false;
  return (...args) => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; fn(...args); });
  };
}

export const reducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Labelled range slider with live value and units.
 * {label, min, max, step, value, unit, fmt, cls: 'photon'|'qubit', log: bool}
 * For log sliders min/max/value are real values; the input runs on log10.
 */
export function slider(parent, o) {
  const id = nextId('rng-');
  const wrap = el('div', { class: `slider ${o.cls || ''}` });
  const label = el('label', { for: id, html: o.label });
  const out = el('output', { for: id, 'aria-live': 'off' });
  const toInput = (v) => o.log ? Math.log10(v) : v;
  const fromInput = (u) => o.log ? Math.pow(10, u) : u;
  const input = el('input', {
    type: 'range', id,
    min: toInput(o.min), max: toInput(o.max),
    step: o.log ? 'any' : o.step,
    value: toInput(o.value),
  });
  if (o.list) {
    const lid = nextId('dl');
    const dl = el('datalist', { id: lid });
    for (const v of o.list) dl.appendChild(el('option', { value: toInput(v) }));
    input.setAttribute('list', lid);
    wrap.appendChild(dl);
  }
  wrap.append(label, out, input);
  parent.appendChild(wrap);
  const f = o.fmt || ((v) => String(v));
  const s = {
    input, wrap,
    get: () => fromInput(parseFloat(input.value)),
    set: (v) => { input.value = toInput(v); show(); },
    reset: () => s.set(o.value),
    default: o.value,
  };
  function show() {
    const v = s.get();
    const txt = `${f(v)}${o.unit ? ' ' + o.unit : ''}`;
    out.textContent = txt;
    input.setAttribute('aria-valuetext', txt);
  }
  show();
  input.addEventListener('input', show);
  s.onInput = (fn) => input.addEventListener('input', rafThrottle(fn));
  return s;
}

export function chips(parent, list, { label } = {}) {
  const box = el('div', { class: 'chips', role: 'group', 'aria-label': label || 'Presets' });
  const btns = list.map((c) => {
    const b = el('button', { type: 'button', class: 'chip', 'aria-pressed': 'false', text: c.label });
    b.addEventListener('click', () => {
      btns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      c.onClick();
    });
    box.appendChild(b);
    return b;
  });
  parent.appendChild(box);
  return { box, btns, clear: () => btns.forEach((x) => x.setAttribute('aria-pressed', 'false')), press: (i) => btns.forEach((x, j) => x.setAttribute('aria-pressed', String(i === j))) };
}

// Segmented toggle: options [{label, value}], returns {get, set, onChange}
export function segmented(parent, options, { label, value } = {}) {
  const box = el('div', { class: 'seg', role: 'group', 'aria-label': label || '' });
  let cur = value ?? options[0].value;
  const handlers = [];
  const btns = options.map((o) => {
    const b = el('button', { type: 'button', 'aria-pressed': String(o.value === cur), html: o.label });
    b.addEventListener('click', () => { api.set(o.value); handlers.forEach((h) => h(cur)); });
    box.appendChild(b);
    return b;
  });
  const api = {
    box,
    get: () => cur,
    set: (v) => { cur = v; btns.forEach((b, i) => b.setAttribute('aria-pressed', String(options[i].value === v))); },
    onChange: (h) => handlers.push(h),
  };
  parent.appendChild(box);
  return api;
}

export function readouts(parent, items) {
  const box = el('div', { class: 'readouts', 'aria-live': 'polite' });
  const map = {};
  for (const it of items) {
    const b = el('b', { text: '—' });
    const d = el('div', {}, [el('span', { html: it.label }), b]);
    box.appendChild(d);
    map[it.key] = b;
  }
  parent.appendChild(box);
  return { box, set: (k, v) => { map[k].textContent = v; } };
}

export function button(parent, label, onClick, cls = '') {
  const b = el('button', { type: 'button', class: `btn ${cls}`, html: label });
  b.addEventListener('click', onClick);
  parent.appendChild(b);
  return b;
}

export function header(root, title, modelCaption) {
  root.appendChild(el('h4', { html: title }));
  root.appendChild(el('p', { class: 'model', html: modelCaption }));
}

// Pause work when the element is off-screen.
export function onVisibility(elm, cb) {
  if (!('IntersectionObserver' in window)) { cb(true); return; }
  const io = new IntersectionObserver((es) => es.forEach((e) => cb(e.isIntersecting)), { threshold: 0.05 });
  io.observe(elm);
}

export const deg = (r) => r * 180 / Math.PI;
export const minus = (s) => String(s).replace(/-/g, '−');
