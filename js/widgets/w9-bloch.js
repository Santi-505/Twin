// W9 · Relaxation and dephasing on the Bloch sphere (section 3.6).
// Bloch equations in a frame rotating near ω_a (illustrative 10 MHz offset so the
// vector visibly precesses):
//   x + iy = r⊥(0) e^{−γ t} e^{iδt},  γ = γ₁/2 + γ_φ   (coherence)
//   z = −1 + (z₀ + 1) e^{−γ₁ t}                          (energy, |↑⟩ at z = +1)
// The faint arrows are single runs with random frequency offsets (Lorentzian of
// half-width γ_φ) and amplitude damping γ₁/2: their average is the red vector.
import { svgEl } from '../plot.js';
import { el, slider, chips, readouts, button, header, onVisibility, reducedMotion } from '../ui.js';
import { ASSUMED, radPerNs, fix } from '../physics/constants.js';

const TMAX = 1000;          // ns
const DELTA_MHZ = 10;       // illustrative precession in the rotating frame
const NRUN = 14;

export function mount(root) {
  header(root, 'W9 · Relaxation and dephasing on the Bloch sphere',
    '<span class="tag">model</span> Bloch equations for the qubit alone: relaxation γ<sub>1</sub> pulls the arrow down to |↓⟩, dephasing γ<sub>φ</sub> spreads its phase so the average arrow shrinks toward the axis. The arrow starts in the superposition (|↓⟩ + |↑⟩)/√2. <span class="tag">illustration</span> It precesses at 10 MHz only so you can see it turn.');

  const note = el('p', { class: 'caption' });
  const ch = chips(root, [
    { label: 'This paper', onClick: () => preset('paper') },
    { label: 'Only relaxation', onClick: () => preset('t1') },
    { label: 'Only dephasing', onClick: () => preset('phi') },
  ], { label: 'W9 presets' });
  root.appendChild(note);

  // ---- drawing ----
  const W = 340, H = 300, R = 118, cx = W / 2, cy = 150;
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'plot', role: 'img',
    'aria-label': 'Bloch sphere with the qubit state as a red arrow. Relaxation moves the arrow tip down to the bottom pole; dephasing makes faint individual arrows fan out around the equator so their red average shrinks toward the vertical axis.' });
  root.appendChild(svg);
  const az = -0.55, elv = 0.33;
  const proj = (x, y, z) => {
    const x1 = x * Math.cos(az) - y * Math.sin(az), y1 = x * Math.sin(az) + y * Math.cos(az);
    return { u: cx + R * x1, v: cy - R * (z * Math.cos(elv) - y1 * Math.sin(elv)), d: y1 * Math.cos(elv) + z * Math.sin(elv) };
  };
  const ring = (f, n = 120) => {
    let front = '', back = '';
    for (let i = 0; i <= n; i++) {
      const t = 2 * Math.PI * i / n, p = proj(...f(t)), cmd = `${p.u.toFixed(1)},${p.v.toFixed(1)} `;
      if (p.d > 0) { back += (back && !back.endsWith('|') ? 'L' : 'M') + cmd; front += '|'; }
      else { front += (front && !front.endsWith('|') ? 'L' : 'M') + cmd; back += '|'; }
    }
    return { front: front.replace(/\|/g, ''), back: back.replace(/\|/g, '') };
  };
  svgEl('circle', { cx, cy, r: R, class: 'frame' }, svg).setAttribute('stroke', 'var(--line)');
  svgEl('circle', { cx, cy, r: R, fill: 'none', stroke: 'var(--ink)', 'stroke-width': 1.2 }, svg);
  const eq = ring((t) => [Math.cos(t), Math.sin(t), 0]);
  const mer = ring((t) => [Math.cos(t), 0, Math.sin(t)]);
  for (const r of [eq, mer]) {
    svgEl('path', { d: r.back, class: 'l-muted dash thin' }, svg);
    svgEl('path', { d: r.front, class: 'l-muted thin' }, svg);
  }
  const axis = (a, b, lab, anchor, dx, dy) => {
    const p = proj(...a), q = proj(...b);
    svgEl('line', { x1: p.u, y1: p.v, x2: q.u, y2: q.v, class: 'l-muted thin' }, svg);
    if (lab) { const t = svgEl('text', { x: q.u + dx, y: q.v + dy, 'text-anchor': anchor, class: 't-ink' }, svg); t.textContent = lab; }
  };
  axis([0, 0, -1.08], [0, 0, 1.08], '', 'middle', 0, 0);
  axis([0, 0, 0], [1.15, 0, 0], 'x', 'start', 4, 4);
  axis([0, 0, 0], [0, 1.15, 0], 'y', 'start', 4, 4);
  const top = proj(0, 0, 1), bot = proj(0, 0, -1);
  svgEl('text', { x: top.u + 8, y: top.v - 6, class: 't-qubit' }, svg).textContent = '|↑⟩ excited';
  svgEl('text', { x: bot.u + 8, y: bot.v + 16, class: 't-qubit' }, svg).textContent = '|↓⟩ ground';
  const gRuns = svgEl('g', {}, svg);
  const runs = Array.from({ length: NRUN }, () => svgEl('line', { class: 'l-muted thin', opacity: 0.55 }, gRuns));
  const trail = svgEl('path', { class: 'l-qubit thin', opacity: 0.45 }, svg);
  const shadow = svgEl('line', { class: 'l-qubit dot thin' }, svg);
  const arrow = svgEl('line', { class: 'l-qubit', 'stroke-width': 3, 'stroke-linecap': 'round' }, svg);
  const tip = svgEl('circle', { r: 5, class: 'f-qubit' }, svg);
  const clock = svgEl('text', { x: 10, y: H - 10, class: 't-ink' }, svg);

  // ---- controls ----
  const row = el('div', { class: 'row' }); root.appendChild(row);
  const playBtn = button(row, 'Play', () => toggle(), 'primary');
  const showRuns = el('button', { type: 'button', class: 'chip', 'aria-pressed': 'true', text: 'Show single runs' });
  showRuns.addEventListener('click', () => { const on = showRuns.getAttribute('aria-pressed') !== 'true'; showRuns.setAttribute('aria-pressed', String(on)); gRuns.style.display = on ? '' : 'none'; });
  row.appendChild(showRuns);
  const scrub = slider(root, { label: 'time', min: 0, max: TMAX, step: 0.5, value: 0, unit: 'ns', fmt: (v) => v.toFixed(0) });
  const s1 = slider(root, { label: 'γ<sub>1</sub>/2π (relaxation)', min: 0, max: 3, step: 0.05, value: ASSUMED.gamma1.value, unit: 'MHz', fmt: (v) => v.toFixed(2), cls: 'qubit' });
  const sp = slider(root, { label: 'γ<sub>φ</sub>/2π (dephasing)', min: 0, max: 3, step: 0.05, value: ASSUMED.gammaPhi.value, unit: 'MHz', fmt: (v) => v.toFixed(2), cls: 'qubit' });
  const ro = readouts(root, [
    { key: 'gam', label: 'γ/2π = γ<sub>1</sub>/2 + γ<sub>φ</sub>' },
    { key: 't1', label: 'energy lifetime 1/γ<sub>1</sub>' },
    { key: 't2', label: 'coherence time 1/γ' },
    { key: 'pe', label: 'P<sub>↑</sub> now' },
    { key: 'coh', label: 'coherence now (arrow length in the equator)' },
  ]);

  // fixed quantiles of a unit Lorentzian, clipped so the fan stays readable
  const lor = Array.from({ length: NRUN }, (_, k) => Math.max(-6, Math.min(6, Math.tan(Math.PI * ((k + 0.5) / NRUN - 0.5)))));

  let tNow = 0, playing = false, visible = false, lastTs = 0, raf = 0;
  function state(t) {
    const g1 = radPerNs(s1.get()), gp = radPerNs(sp.get()), d = radPerNs(DELTA_MHZ);
    const r = Math.exp(-(g1 / 2 + gp) * t), ph = d * t;
    return { x: r * Math.cos(ph), y: r * Math.sin(ph), z: -1 + Math.exp(-g1 * t), g1, gp, d };
  }
  function draw() {
    const s = state(tNow);
    const o = proj(0, 0, 0), p = proj(s.x, s.y, s.z), base = proj(s.x, s.y, 0);
    arrow.setAttribute('x1', o.u); arrow.setAttribute('y1', o.v); arrow.setAttribute('x2', p.u); arrow.setAttribute('y2', p.v);
    tip.setAttribute('cx', p.u); tip.setAttribute('cy', p.v);
    shadow.setAttribute('x1', base.u); shadow.setAttribute('y1', base.v); shadow.setAttribute('x2', p.u); shadow.setAttribute('y2', p.v);
    let d = '';
    const n = Math.max(2, Math.ceil(tNow / 0.5));
    for (let i = 0; i <= n; i++) { const q = state(tNow * i / n), pp = proj(q.x, q.y, q.z); d += (i ? 'L' : 'M') + pp.u.toFixed(1) + ',' + pp.v.toFixed(1); }
    trail.setAttribute('d', d);
    const rk = Math.exp(-s.g1 / 2 * tNow);
    runs.forEach((ln, k) => {
      const ph = (s.d + s.gp * lor[k]) * tNow;
      const q = proj(rk * Math.cos(ph), rk * Math.sin(ph), s.z);
      ln.setAttribute('x1', o.u); ln.setAttribute('y1', o.v); ln.setAttribute('x2', q.u); ln.setAttribute('y2', q.v);
    });
    clock.textContent = `t = ${tNow.toFixed(0)} ns`;
    ro.set('pe', ((1 + s.z) / 2).toFixed(2));
    ro.set('coh', Math.hypot(s.x, s.y).toFixed(2));
    scrub.set(tNow);
  }
  function rates() {
    const g1 = s1.get(), gp = sp.get(), gam = g1 / 2 + gp;
    ro.set('gam', `${fix(gam, 2)} MHz`);
    ro.set('t1', g1 > 0 ? `${fix(1e3 / (2 * Math.PI * g1), 0)} ns` : '∞');
    ro.set('t2', gam > 0 ? `${fix(1e3 / (2 * Math.PI * gam), 0)} ns` : '∞');
  }
  function frame(ts) {
    raf = 0;
    if (!playing || !visible) return;
    const dt = lastTs ? (ts - lastTs) / 1000 : 0;
    lastTs = ts;
    tNow += dt * 100; // 100 ns of physics per second, as in W6
    if (tNow >= TMAX) { tNow = TMAX; setPlaying(false); }
    draw();
    if (playing) raf = requestAnimationFrame(frame);
  }
  function setPlaying(on) {
    playing = on; playBtn.textContent = on ? 'Pause' : 'Play'; lastTs = 0;
    if (on && visible && !raf) raf = requestAnimationFrame(frame);
  }
  function toggle() { if (!playing && tNow >= TMAX) tNow = 0; setPlaying(!playing); }

  const NOTES = {
    paper: 'γ/2π = 0.7 MHz as in the paper. <span class="tag assumed">assumed</span> split γ<sub>1</sub>/2π = 0.7 MHz, γ<sub>φ</sub>/2π = 0.35 MHz; the paper reports only γ.',
    t1: '<b>Only relaxation</b> (γ<sub>1</sub>/2π = 1.4 MHz, γ<sub>φ</sub> = 0): the qubit loses its energy; the arrow spirals down to |↓⟩ and the single runs stay together. Same γ = 0.7 MHz as the paper.',
    phi: '<b>Only dephasing</b> (γ<sub>1</sub> = 0, γ<sub>φ</sub>/2π = 0.7 MHz): no energy is lost, the arrow stays on the equator, but the single runs fan out and their average shrinks to nothing. Same γ = 0.7 MHz, so the same line width in Fig. 4b.',
  };
  function preset(name) {
    const v = { paper: [ASSUMED.gamma1.value, ASSUMED.gammaPhi.value], t1: [1.4, 0], phi: [0, 0.7] }[name];
    s1.set(v[0]); sp.set(v[1]);
    note.innerHTML = NOTES[name];
    ch.press(['paper', 't1', 'phi'].indexOf(name));
    rates();
    tNow = reducedMotion() ? TMAX : 0;
    draw();
    if (!reducedMotion()) setPlaying(true);
  }
  for (const s of [s1, sp]) s.onInput(() => { ch.clear(); note.innerHTML = 'Custom rates. Note that only the combination γ = γ<sub>1</sub>/2 + γ<sub>φ</sub> sets how fast the coherence decays.'; rates(); draw(); });
  scrub.onInput(() => { setPlaying(false); tNow = scrub.get(); draw(); });
  onVisibility(root, (v) => { visible = v; if (v && playing && !raf) { lastTs = 0; raf = requestAnimationFrame(frame); } });

  ch.press(0); note.innerHTML = NOTES.paper; rates();
  if (reducedMotion()) { tNow = TMAX; draw(); } else { tNow = 0; draw(); setPlaying(true); }
}
