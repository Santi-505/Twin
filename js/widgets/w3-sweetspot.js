// W3 · Charge bands (3.2) and the sweet spot under charge noise (sweet-spot box).
// data-mode = "bands" | "noise".
import { makePlot, svgEl } from '../plot.js';
import { el, slider, chips, readouts, button, header } from '../ui.js';
import { PAPER } from '../physics/constants.js';
import { cpbLevels, EJofFlux, Ea, fluxForEJ } from '../physics/cpb.js';

export const W3_PRESET_PHI = fluxForEJ(PAPER.EJmax.value, PAPER.nu_r.value); // ≈ 0.227

export function mount(root) {
  if ((root.dataset.mode || 'bands') === 'noise') mountNoise(root);
  else mountBands(root);
}

// ---------------- bands (3.2) ----------------
function mountBands(root) {
  const EC = PAPER.EC.value, EJmax = PAPER.EJmax.value;
  header(root, 'W3 · Charge bands of the Cooper pair box',
    '<span class="tag">model</span> Two-level box with E<sub>C</sub> = 5.2 GHz and E<sub>J</sub> = E<sub>J,max</sub>|cos πΦ<sub>b</sub>|, E<sub>J,max</sub> = 8.0 GHz (paper fit, Fig. 3). Red: the two qubit levels. Dashed: the charge parabolas for n = 0 and n = 2. Thin: the exact lowest three levels.');
  const box = el('div'); root.appendChild(box);
  const P = makePlot(box, {
    width: 340, height: 250, x: [0, 2], y: [0, 30], xlabel: 'gate charge n_g', ylabel: 'E/h (GHz)',
    aria: 'Cooper pair box energies versus gate charge: dashed charge parabolas for n = 0 and n = 2 crossing at n_g = 1, the two qubit levels in red separated there by a gap E_J, and the exact lowest three levels as thin lines.',
  });
  const par0 = P.path('l-muted dash thin'), par2 = P.path('l-muted dash thin');
  const ex = [P.path('l-ink thin'), P.path('l-ink thin'), P.path('l-ink thin')];
  const lo = P.path('l-qubit'), hi = P.path('l-qubit');
  const cur = P.vline(1, 'l-qubit dot thin');
  const mLo = P.marker(1, 0, 'f-qubit', 4), mHi = P.marker(1, 0, 'f-qubit', 4);
  const explain = el('p', { class: 'caption', 'aria-live': 'polite' });
  root.appendChild(explain);

  const sng = slider(root, { label: 'n<sub>g</sub> (gate charge, electrons)', min: 0, max: 2, step: 0.005, value: 1, fmt: (v) => v.toFixed(3), cls: 'qubit' });
  const sphi = slider(root, { label: 'Φ<sub>b</sub> = Φ/Φ<sub>0</sub> (flux bias)', min: 0, max: 0.5, step: 0.0001, value: W3_PRESET_PHI, fmt: (v) => v.toFixed(3), cls: 'qubit' });
  const ro = readouts(root, [{ key: 'nua', label: 'qubit frequency ν<sub>a</sub> = E<sub>a</sub>/h' }, { key: 'ej', label: 'E<sub>J</sub>/h at this flux' }]);
  const r2 = el('div', { class: 'row' }); root.appendChild(r2);
  button(r2, 'Reset', () => { sng.set(1); sphi.set(W3_PRESET_PHI); update(); });
  root.appendChild(el('p', { class: 'caption', html: `Default Φ<sub>b</sub> = ${W3_PRESET_PHI.toFixed(3)} sets E<sub>J</sub>/h = 6.044 GHz = ν<sub>r</sub>, the qubit on resonance with the cavity <span class="tag derived">derived</span>.` }));

  const NX = 241, xs = Array.from({ length: NX }, (_, i) => 2 * i / (NX - 1));
  P.setLine(par0, xs, xs.map((x) => EC * x * x));
  P.setLine(par2, xs, xs.map((x) => EC * (2 - x) * (2 - x)));
  P.dtext(0.04, 2.2, 'n = 0', 'f-muted'); P.dtext(1.72, 2.2, 'n = 2', 'f-muted');
  const mean = (x) => EC * ((x - 1) * (x - 1) + 1);

  let lastEJ = -1;
  function update() {
    const ng = sng.get(), EJ = EJofFlux(EJmax, sphi.get());
    if (EJ !== lastEJ) {
      lastEJ = EJ;
      P.setLine(lo, xs, xs.map((x) => mean(x) - Ea(EC, EJ, x) / 2));
      P.setLine(hi, xs, xs.map((x) => mean(x) + Ea(EC, EJ, x) / 2));
      const lv = [[], [], []];
      for (const x of xs) { const L = cpbLevels(EC, EJ, x, 3); for (let k = 0; k < 3; k++) lv[k].push(L[k]); }
      for (let k = 0; k < 3; k++) P.setLine(ex[k], xs, lv[k]);
    }
    const ea = Ea(EC, EJ, ng);
    cur.set(ng); mLo.set(ng, mean(ng) - ea / 2); mHi.set(ng, mean(ng) + ea / 2);
    ro.set('nua', `${ea.toFixed(3)} GHz`);
    ro.set('ej', `${EJ.toFixed(3)} GHz`);
    explain.innerHTML = EJ < 0.4
      ? `<b>E<sub>J</sub> ≈ 0.</b> At Φ<sub>b</sub> = 0.5 the two junctions of the loop cancel: E<sub>J</sub> = E<sub>J,max</sub>|cos πΦ<sub>b</sub>| = 0, so no Cooper pair can tunnel. Nothing mixes n = 0 and n = 2, their parabolas simply cross at n<sub>g</sub> = 1 with no gap, and there is no qubit there.`
      : `<b>A gap of ${EJ.toFixed(2)} GHz at n<sub>g</sub> = 1.</b> Tunnelling mixes n = 0 and n = 2 where their parabolas cross and pushes the levels apart by E<sub>J</sub>. That gap is the qubit frequency at the sweet spot. Move Φ<sub>b</sub> towards 0.5 and the gap closes.`;
  }
  sng.onInput(update); sphi.onInput(update);
  update();
}

// ---------------- noise (sweet-spot box) ----------------
function mountNoise(root) {
  const EC = PAPER.EC.value, EJ = EJofFlux(PAPER.EJmax.value, W3_PRESET_PHI); // 6.044 GHz
  header(root, 'W3 · Why the sweet spot is quiet',
    '<span class="tag">model</span> Qubit frequency ν<sub>a</sub> = √((4E<sub>C</sub>(1 − n<sub>g</sub>))² + E<sub>J</sub>²)/h near the chosen gate charge, with E<sub>C</sub> = 5.2 GHz and E<sub>J</sub>/h = 6.044 GHz.');
  const ch = chips(root, [
    { label: 'At the sweet spot (n<sub>g</sub> = 1)', onClick: () => { sng.set(1); update(); } },
    { label: 'Off the sweet spot (n<sub>g</sub> = 0.75)', onClick: () => { sng.set(0.75); update(); } },
  ], { label: 'W3 presets' });
  const box = el('div'); root.appendChild(box);
  const W = 0.12; // half-width of the zoom window in n_g
  const P = makePlot(box, {
    width: 340, height: 250, x: [1 - W, 1 + W], y: [6, 6.5], xlabel: 'gate charge n_g', ylabel: 'ν_a (GHz)', nx: 4,
    xtickfmt: (v) => v.toFixed(2), ytickfmt: (v) => v.toFixed(2),
    aria: 'Zoom on the qubit frequency versus gate charge. A red vertical band shows how far charge noise moves n_g; the horizontal band shows how far that moves the qubit frequency: thin at the flat sweet spot, wide on the slope.',
  });
  const vband = svgEl('rect', { class: 'band-qubit' }, P.gBack);
  const hband = svgEl('rect', { class: 'band-qubit' }, P.gBack);
  const curve = P.path('l-qubit');
  const hl = P.path('l-qubit'); hl.setAttribute('stroke-width', '5');
  const mk = P.marker(1, 6, 'f-qubit', 4);
  const explain = el('p', { class: 'caption', 'aria-live': 'polite' });
  root.appendChild(explain);
  const sng = slider(root, { label: 'n<sub>g</sub> (gate charge set point)', min: 0.6, max: 1.4, step: 0.005, value: 1, fmt: (v) => v.toFixed(3), cls: 'qubit' });
  const sdn = slider(root, { label: 'δn<sub>g</sub> (how much charge noise jiggles n<sub>g</sub>)', min: 0.002, max: 0.05, step: 0.001, value: 0.01, fmt: (v) => v.toFixed(3), cls: 'qubit' });
  const ro = readouts(root, [{ key: 'nua', label: 'qubit frequency ν<sub>a</sub>' }, { key: 'jit', label: 'largest shift of ν<sub>a</sub> for n<sub>g</sub> ± δn<sub>g</sub>' }]);
  const r2 = el('div', { class: 'row' }); root.appendChild(r2);
  button(r2, 'Reset', () => { sng.set(1); sdn.set(0.01); ch.press(0); update(); });
  const nu = (x) => Ea(EC, EJ, x);

  function update() {
    const ng = sng.get(), dn = sdn.get();
    const x0 = Math.max(0, ng - W), x1 = Math.min(2, ng + W);
    const xs = Array.from({ length: 201 }, (_, i) => x0 + (x1 - x0) * i / 200);
    const ys = xs.map(nu);
    let ymin = Math.min(...ys), ymax = Math.max(...ys);
    const pad = Math.max(0.02, 0.08 * (ymax - ymin));
    P.setDomain([x0, x1], [ymin - pad, ymax + pad]);
    P.setLine(curve, xs, ys);
    // the noise window and the frequency range it maps to
    const a = ng - dn, b = ng + dn;
    const ws = Array.from({ length: 41 }, (_, i) => a + (b - a) * i / 40);
    const wv = ws.map(nu);
    const lo = Math.min(...wv), hi = Math.max(...wv);
    P.setLine(hl, ws, wv);
    vband.setAttribute('x', P.sx(a)); vband.setAttribute('width', P.sx(b) - P.sx(a));
    vband.setAttribute('y', P.m.t); vband.setAttribute('height', P.H - P.m.t - P.m.b);
    hband.setAttribute('x', P.m.l); hband.setAttribute('width', P.W - P.m.l - P.m.r);
    hband.setAttribute('y', P.sy(hi)); hband.setAttribute('height', Math.max(1.5, P.sy(lo) - P.sy(hi)));
    mk.set(ng, nu(ng));
    const v0 = nu(ng);
    const jit = Math.max(hi - v0, v0 - lo) * 1e3; // largest move away from ν_a(n_g)
    ro.set('nua', `${nu(ng).toFixed(3)} GHz`);
    ro.set('jit', `${jit < 10 ? jit.toFixed(1) : jit.toFixed(0)} MHz`);
    const flat = Math.abs(ng - 1) < 0.004;
    explain.innerHTML = flat
      ? `<b>At the sweet spot the curve is flat.</b> Noise moves n<sub>g</sub> across the vertical band, but ν<sub>a</sub> barely changes: about ${jit.toFixed(1)} MHz, because the effect is only second order, (4E<sub>C</sub>)²δn<sub>g</sub>²/(2E<sub>J</sub>).`
      : `<b>On the slope, the same noise matters.</b> The vertical band (the noise in n<sub>g</sub>) maps onto the horizontal band, a spread of about ${jit < 10 ? jit.toFixed(1) : jit.toFixed(0)} MHz in ν<sub>a</sub>. A qubit whose frequency wanders like this dephases fast.`;
  }
  sng.onInput(() => { ch.clear(); update(); }); sdn.onInput(update);
  ch.press(0);
  update();
}
