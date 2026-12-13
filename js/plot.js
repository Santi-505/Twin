// Tiny SVG plotting helpers: axes, ticks, lines, bands, markers, labels.
// Styling comes from CSS classes defined in site.css (tokens only).

const NS = 'http://www.w3.org/2000/svg';
let uid = 0;

export function svgEl(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}

// "Nice" linear ticks
export function niceTicks(a, b, n = 5) {
  const span = b - a;
  if (!(span > 0)) return [a];
  const step0 = span / n;
  const mag = Math.pow(10, Math.floor(Math.log10(step0)));
  const r = step0 / mag;
  const step = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag;
  const out = [];
  for (let v = Math.ceil(a / step - 1e-9) * step; v <= b + step * 1e-9; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  return out;
}
export function logTicks(a, b) {
  const out = [];
  for (let p = Math.floor(Math.log10(a)); p <= Math.ceil(Math.log10(b)); p++) {
    const v = Math.pow(10, p);
    if (v >= a * 0.999 && v <= b * 1.001) out.push(v);
  }
  return out;
}
// Write a label into an SVG <text>, turning x_y or x_{yz} into subscripts.
export function setSubText(textEl, str) {
  textEl.textContent = '';
  const parts = String(str).split(/_(\{[^}]*\}|[A-Za-z0-9]+)/);
  parts.forEach((part, i) => {
    if (!part) return;
    const t = document.createElementNS(NS, 'tspan');
    if (i % 2 === 1) {
      t.textContent = part.replace(/^\{|\}$/g, '');
      t.setAttribute('dy', '0.3em'); t.setAttribute('font-size', '0.78em');
    } else {
      t.textContent = part;
      if (i > 0) t.setAttribute('dy', '-0.3em');
    }
    textEl.appendChild(t);
  });
}

export function tickLabel(v) {
  if (v === 0) return '0';
  const a = Math.abs(v);
  let s;
  if (a >= 1e4 || a < 1e-3) s = v.toExponential(0);
  else s = String(Number(v.toPrecision(6)));
  return s.replace('-', '−');
}

/**
 * Create a plot.
 * opts: {width, height, margin:{l,r,t,b}, x:[a,b], y:[a,b], xlog, ylog,
 *        xlabel, ylabel, title, aria, xticks, yticks, xtickfmt, ytickfmt}
 */
export function makePlot(container, opts) {
  const W = opts.width || 340, H = opts.height || 220;
  const m = Object.assign({ l: 46, r: 12, t: opts.title ? 22 : 10, b: 38 }, opts.margin || {});
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'plot', role: 'img', 'aria-label': opts.aria || '' });
  container.appendChild(svg);
  const id = 'clip' + (++uid);
  const defs = svgEl('defs', {}, svg);
  const cp = svgEl('clipPath', { id }, defs);
  svgEl('rect', { x: m.l, y: m.t, width: W - m.l - m.r, height: H - m.t - m.b }, cp);
  const gFrame = svgEl('g', {}, svg);
  const gGrid = svgEl('g', {}, svg);
  const gBack = svgEl('g', { 'clip-path': `url(#${id})` }, svg);
  const gData = svgEl('g', { 'clip-path': `url(#${id})` }, svg);
  const gAxes = svgEl('g', {}, svg);
  const gOver = svgEl('g', {}, svg);
  const p = { svg, W, H, m, gData, gBack, gOver, gGrid, opts, x0: m.l, x1: W - m.r, y0: H - m.b, y1: m.t };

  p.setDomain = (x, y) => {
    if (x) p.x = x.slice();
    if (y) p.y = y.slice();
    const tx = opts.xlog ? (v) => Math.log10(v) : (v) => v;
    const ty = opts.ylog ? (v) => Math.log10(v) : (v) => v;
    const [xa, xb] = p.x.map(tx), [ya, yb] = p.y.map(ty);
    p.sx = (v) => m.l + (tx(v) - xa) / (xb - xa) * (W - m.l - m.r);
    p.sy = (v) => H - m.b - (ty(v) - ya) / (yb - ya) * (H - m.t - m.b);
    p.ix = (px) => { const u = xa + (px - m.l) / (W - m.l - m.r) * (xb - xa); return opts.xlog ? Math.pow(10, u) : u; };
    p.iy = (py) => { const u = ya + (H - m.b - py) / (H - m.t - m.b) * (yb - ya); return opts.ylog ? Math.pow(10, u) : u; };
    drawAxes();
  };

  function drawAxes() {
    gGrid.textContent = ''; gAxes.textContent = ''; gFrame.textContent = '';
    svgEl('rect', { x: m.l, y: m.t, width: W - m.l - m.r, height: H - m.t - m.b, class: 'frame' }, gFrame);
    const xt = opts.xticks ? opts.xticks(p.x) : (opts.xlog ? logTicks(...p.x) : niceTicks(p.x[0], p.x[1], opts.nx || 5));
    const yt = opts.yticks ? opts.yticks(p.y) : (opts.ylog ? logTicks(...p.y) : niceTicks(p.y[0], p.y[1], opts.ny || 4));
    const xf = opts.xtickfmt || tickLabel, yf = opts.ytickfmt || tickLabel;
    for (const v of xt) {
      const X = p.sx(v);
      if (X < m.l - 0.5 || X > W - m.r + 0.5) continue;
      svgEl('line', { x1: X, x2: X, y1: m.t, y2: H - m.b, class: 'grid' }, gGrid);
      const t = svgEl('text', { x: X, y: H - m.b + 14, 'text-anchor': 'middle' }, gAxes); t.textContent = xf(v);
    }
    for (const v of yt) {
      const Y = p.sy(v);
      if (Y < m.t - 0.5 || Y > H - m.b + 0.5) continue;
      svgEl('line', { x1: m.l, x2: W - m.r, y1: Y, y2: Y, class: 'grid' }, gGrid);
      const t = svgEl('text', { x: m.l - 5, y: Y + 4, 'text-anchor': 'end' }, gAxes); t.textContent = yf(v);
    }
    svgEl('path', { d: `M${m.l},${m.t}V${H - m.b}H${W - m.r}`, class: 'axis' }, gAxes);
    if (opts.xlabel) { const t = svgEl('text', { x: (m.l + W - m.r) / 2, y: H - 6, 'text-anchor': 'middle' }, gAxes); setSubText(t, opts.xlabel); }
    if (opts.ylabel) {
      const t = svgEl('text', { x: 0, y: 0, 'text-anchor': 'middle', transform: `translate(12,${(m.t + H - m.b) / 2}) rotate(-90)` }, gAxes);
      setSubText(t, opts.ylabel);
    }
    if (opts.title) { const t = svgEl('text', { x: m.l, y: 14, class: 'ttl' }, gAxes); setSubText(t, opts.title); }
  }

  // A polyline path whose data can be replaced; NaN values break the line.
  p.path = (cls, layer = gData) => svgEl('path', { class: cls }, layer);
  p.setLine = (path, xs, ys) => {
    let d = '', pen = false;
    const ymin = -1e4, ymax = 1e4;
    for (let i = 0; i < xs.length; i++) {
      const y = ys[i];
      if (!isFinite(y)) { pen = false; continue; }
      const X = p.sx(xs[i]), Y = Math.max(ymin, Math.min(ymax, p.sy(y)));
      d += (pen ? 'L' : 'M') + X.toFixed(1) + ',' + Y.toFixed(1);
      pen = true;
    }
    path.setAttribute('d', d);
    return path;
  };
  p.line = (xs, ys, cls) => p.setLine(p.path(cls), xs, ys);
  p.fn = (f, cls, n = 300, layer) => {
    const path = p.path(cls, layer);
    path.redraw = (ff = f) => {
      const xs = [], ys = [];
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        const x = opts.xlog ? Math.pow(10, Math.log10(p.x[0]) + u * (Math.log10(p.x[1]) - Math.log10(p.x[0]))) : p.x[0] + u * (p.x[1] - p.x[0]);
        xs.push(x); ys.push(ff(x));
      }
      return p.setLine(path, xs, ys);
    };
    return path.redraw();
  };
  p.vline = (x, cls, layer = gData) => {
    const l = svgEl('line', { class: cls, y1: m.t, y2: H - m.b }, layer);
    l.set = (xx) => { const X = p.sx(xx); l.setAttribute('x1', X); l.setAttribute('x2', X); return l; };
    return l.set(x);
  };
  p.hline = (y, cls, layer = gData) => {
    const l = svgEl('line', { class: cls, x1: m.l, x2: W - m.r }, layer);
    l.set = (yy) => { const Y = p.sy(yy); l.setAttribute('y1', Y); l.setAttribute('y2', Y); return l; };
    return l.set(y);
  };
  p.marker = (x, y, cls = 'f-ink', r = 4, layer = gOver) => {
    const c = svgEl('circle', { r, class: cls }, layer);
    c.set = (xx, yy) => { c.setAttribute('cx', p.sx(xx)); c.setAttribute('cy', p.sy(yy)); return c; };
    return c.set(x, y);
  };
  p.text = (x, y, str, cls = '', anchor = 'start', layer = gOver, data = false) => {
    const t = svgEl('text', { class: cls, 'text-anchor': anchor }, layer);
    t.set = (xx, yy, s) => {
      t.setAttribute('x', data ? p.sx(xx) : xx); t.setAttribute('y', data ? p.sy(yy) : yy);
      if (s != null) t.textContent = s; return t;
    };
    return t.set(x, y, str);
  };
  p.dtext = (x, y, str, cls = '', anchor = 'start') => p.text(x, y, str, cls, anchor, gOver, true);
  p.band = (xa, xb, cls, layer = gBack) => {
    const r = svgEl('rect', { class: cls, y: m.t, height: H - m.t - m.b }, layer);
    r.set = (a, b) => { const A = p.sx(a), B = p.sx(b); r.setAttribute('x', Math.min(A, B)); r.setAttribute('width', Math.abs(B - A)); return r; };
    return r.set(xa, xb);
  };
  p.clear = () => { gData.textContent = ''; gOver.textContent = ''; gBack.textContent = ''; };

  p.setDomain(opts.x, opts.y);
  return p;
}

// Read the value of a CSS custom property from tokens (for canvas drawing).
export function token(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}
export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
