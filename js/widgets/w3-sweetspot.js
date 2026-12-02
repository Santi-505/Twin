// W3 · Charge bands and the sweet spot (sections 3.2 and the sweet-spot box).
// mode "bands" or "noise" (data-mode attribute on the mount element).
import { makePlot } from '../plot.js';
import { el, slider, chips, readouts, button, header } from '../ui.js';
import { PAPER, DERIVED, fix } from '../physics/constants.js';
import { cpbLevels, EJofFlux, Ea, dEa_dng, sweetCurvature, fluxForEJ } from '../physics/cpb.js';

// Deterministic Gaussian samples (mulberry32 + Box–Muller), so the histogram
// is reproducible for a given setting.
function gaussians(n, seed = 12345) {
  let a = seed >>> 0;
  const rnd = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const out = new Float64Array(n);
  for (let i = 0; i < n; i += 2) {
    const u = Math.max(rnd(), 1e-12), v = rnd();
    const r = Math.sqrt(-2 * Math.log(u));
    out[i] = r * Math.cos(2 * Math.PI * v);
    if (i + 1 < n) out[i + 1] = r * Math.sin(2 * Math.PI * v);
  }
  return out;
}
const Z = gaussians(2000);

export const W3_PRESET_PHI = fluxForEJ(PAPER.EJmax.value, PAPER.nu_r.value); // ≈ 0.227

export function mount(root) {
  const mode = root.dataset.mode || 'bands';
  const EC = PAPER.EC.value, EJmax = PAPER.EJmax.value;
  header(root, mode === 'noise' ? 'W3 · Sweet spot under charge noise' : 'W3 · Charge bands and the sweet spot',
    '<span class="tag">model</span> Two-level Cooper pair box, E<sub>C</sub> = 5.2 GHz, E<sub>J</sub> = E<sub>J,max</sub>|cos πΦ<sub>b</sub>| with E<sub>J,max</sub> = 8.0 GHz (paper fit, Fig. 3); thin lines: exact lowest three levels from the charge-basis diagonalisation.'
    + (mode === 'noise' ? ' Noise: 2000 Gaussian samples of n<sub>g</sub>.' : ''));

  let pre;
  if (mode === 'noise') {
    pre = chips(root, [
      { label: 'At the sweet spot (n_g = 1)', onClick: () => { sng.set(1); update(); } },
      { label: 'Off the sweet spot (n_g = 0.75)', onClick: () => { sng.set(0.75); update(); } },
    ], { label: 'W3 presets' });
  }

  const grid = el('div', { class: mode === 'noise' ? 'two-col' : '' });
  root.appendChild(grid);
  const boxA = el('div'); grid.appendChild(boxA);
  const P = makePlot(boxA, {
    width: 340, height: 250, x: [0, 2], y: [0, 30], xlabel: 'gate charge n_g', ylabel: 'E/h (GHz)',
    aria: 'Cooper pair box energies versus gate charge from 0 to 2: dashed charge parabolas for n = 0 and n = 2, the two-level energies (red) drawn about the mean of the two charge energies, and the exact lowest three levels (thin ink lines).',
  });
  const par0 = P.path('l-muted dash thin'), par2 = P.path('l-muted dash thin');
  const ex = [P.path('l-ink thin'), P.path('l-ink thin'), P.path('l-ink thin')];
  const lo = P.path('l-qubit'), hi = P.path('l-qubit');
  const cur = P.vline(1, 'l-qubit dot thin');
  const mLo = P.marker(1, 0, 'f-qubit', 4), mHi = P.marker(1, 0, 'f-qubit', 4);
  const lab = P.text(0, 0, '', 't-qubit', 'start', undefined, true);

  let H = null;
  if (mode === 'noise') {
    const boxB = el('div'); grid.appendChild(boxB);
    H = makePlot(boxB, {
      width: 340, height: 250, x: [-50, 50], y: [0, 1], xlabel: 'ν_a − ν_a(n_g) (MHz)', ylabel: 'counts (normalised)',
      aria: 'Histogram of the qubit frequency for 2000 Gaussian samples of the gate charge around the set point; narrow at the sweet spot, wide away from it.',
    });
  }

  const sng = slider(root, { label: 'n<sub>g</sub> (gate charge, electrons)', min: 0, max: 2, step: 0.005, value: 1, fmt: (v) => v.toFixed(3), cls: 'qubit' });
  const sphi = slider(root, { label: 'Φ<sub>b</sub> = Φ/Φ<sub>0</sub> (flux bias)', min: 0, max: 0.5, step: 0.0001, value: W3_PRESET_PHI, fmt: (v) => v.toFixed(3), cls: 'qubit' });
  let sdn = null;
  if (mode === 'noise') sdn = slider(root, { label: 'δn<sub>g</sub> (rms gate-charge noise)', min: 0.001, max: 0.05, step: 0.001, value: 0.01, fmt: (v) => v.toFixed(3), cls: 'qubit' });

  const items = [
    { key: 'nua', label: 'ν<sub>a</sub> = E<sub>a</sub>/h' },
    { key: 'ej', label: 'E<sub>J</sub>/h at this flux' },
    { key: 'slope', label: '∂E<sub>a</sub>/∂n<sub>g</sub> = −4E<sub>C</sub>E<sub>el</sub>/E<sub>a</sub>' },
  ];
  if (mode === 'noise') items.push(
    { key: 'rms', label: 'rms spread of ν<sub>a</sub> (samples)' },
    { key: 'first', label: 'first order |∂E<sub>a</sub>/∂n<sub>g</sub>| δn<sub>g</sub>' },
    { key: 'second', label: 'second order (4E<sub>C</sub>)²/(2E<sub>J</sub>) δn<sub>g</sub>²' },
  );
  const ro = readouts(root, items);
  const r2 = el('div', { class: 'row' }); root.appendChild(r2);
  button(r2, 'Reset', () => { sng.set(1); sphi.set(W3_PRESET_PHI); if (sdn) sdn.set(0.01); pre && pre.clear(); update(); });
  root.appendChild(el('p', { class: 'caption', html: `Default flux Φ<sub>b</sub> = ${W3_PRESET_PHI.toFixed(3)} sets E<sub>J</sub>/h = 6.044 GHz = ν<sub>r</sub> at n<sub>g</sub> = 1 <span class="tag derived">derived</span>. Two-level levels are drawn as mean ± E<sub>a</sub>/2 about the mean of the two charge energies E<sub>C</sub>n<sub>g</sub>² and E<sub>C</sub>(2 − n<sub>g</sub>)², so the dashed parabolas stay parabolas.` }));

  const NX = 241, xs = new Float64Array(NX);
  for (let i = 0; i < NX; i++) xs[i] = 2 * i / (NX - 1);
  // charge parabolas do not depend on sliders
  P.setLine(par0, xs, Array.from(xs, (x) => EC * x * x));
  P.setLine(par2, xs, Array.from(xs, (x) => EC * (2 - x) * (2 - x)));
  P.dtext(0.04, 2.2, 'n = 0', 'f-muted'); P.dtext(1.72, 2.2, 'n = 2', 'f-muted');

  let lastEJ = -1;
  function update() {
    const ng = sng.get(), phi = sphi.get();
    const EJ = EJofFlux(EJmax, phi);
    const mean = (x) => EC * ((x - 1) * (x - 1) + 1);
    if (EJ !== lastEJ) {
      lastEJ = EJ;
      P.setLine(lo, xs, Array.from(xs, (x) => mean(x) - Ea(EC, EJ, x) / 2));
      P.setLine(hi, xs, Array.from(xs, (x) => mean(x) + Ea(EC, EJ, x) / 2));
      const lv = [[], [], []];
      for (let i = 0; i < NX; i++) { const L = cpbLevels(EC, EJ, xs[i], 3); for (let k = 0; k < 3; k++) lv[k].push(L[k]); }
      for (let k = 0; k < 3; k++) P.setLine(ex[k], xs, lv[k]);
    }
    const ea = Ea(EC, EJ, ng);
    cur.set(ng);
    mLo.set(ng, mean(ng) - ea / 2); mHi.set(ng, mean(ng) + ea / 2);
    lab.set(Math.min(ng + 0.04, 1.55), Math.min(28, mean(ng) + ea / 2 + 1.2), `E_a/h = ${ea.toFixed(3)} GHz`);
    ro.set('nua', `${ea.toFixed(3)} GHz`);
    ro.set('ej', `${EJ.toFixed(3)} GHz`);
    const sl = dEa_dng(EC, EJ, ng);
    ro.set('slope', `${fix(sl, 2)} GHz per unit n_g`);
    if (H) {
      const dn = sdn.get();
      const nu = new Float64Array(Z.length);
      let m = 0;
      for (let i = 0; i < Z.length; i++) { nu[i] = (Ea(EC, EJ, ng + dn * Z[i]) - ea) * 1e3; m += nu[i]; }
      m /= Z.length;
      let v = 0; for (let i = 0; i < nu.length; i++) v += (nu[i] - m) ** 2;
      const rms = Math.sqrt(v / nu.length);
      // histogram range: symmetric, covers the samples
      let mn = Infinity, mx = -Infinity;
      for (const x of nu) { mn = Math.min(mn, x); mx = Math.max(mx, x); }
      const pad = Math.max(0.5, 0.05 * (mx - mn));
      const lo2 = mn - pad, span = mx + pad;
      const nb = 40, edges = [], counts = new Array(nb).fill(0);
      for (let i = 0; i <= nb; i++) edges.push(lo2 + (span - lo2) * i / nb);
      for (const x of nu) { const b = Math.min(nb - 1, Math.max(0, Math.floor((x - lo2) / (span - lo2) * nb))); counts[b]++; }
      const cmax = Math.max(...counts);
      H.setDomain([lo2, span], [0, 1.05]);
      H.clear();
      for (let i = 0; i < nb; i++) {
        if (!counts[i]) continue;
        const x0 = H.sx(edges[i]), x1 = H.sx(edges[i + 1]);
        const y = H.sy(counts[i] / cmax);
        const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        r.setAttribute('x', x0); r.setAttribute('width', Math.max(0.5, x1 - x0 - 0.5));
        r.setAttribute('y', y); r.setAttribute('height', H.sy(0) - y); r.setAttribute('class', 'f-qubit');
        H.gData.appendChild(r);
      }
      H.text(H.W - H.m.r - 4, H.m.t + 14, `rms ${rms < 10 ? rms.toFixed(2) : rms.toFixed(0)} MHz`, 't-qubit', 'end');
      ro.set('rms', `${rms < 10 ? rms.toFixed(2) : rms.toFixed(1)} MHz`);
      ro.set('first', `${(Math.abs(sl) * dn * 1e3).toFixed(Math.abs(sl) * dn * 1e3 < 10 ? 2 : 0)} MHz`);
      ro.set('second', `${(sweetCurvature(EC, EJ) * dn * dn * 1e3).toFixed(2)} MHz`);
    }
  }
  sng.onInput(() => { pre && pre.clear(); update(); });
  sphi.onInput(update);
  if (sdn) sdn.onInput(update);
  update();
}
