// W8 · Results models (section 4). One model panel per paper figure, on the
// paper's axis ranges. data-panel = "2b" | "3d" | "4ab" | "4c".
import { makePlot, svgEl, token, hexToRgb } from '../plot.js';
import { el, slider, chips, readouts, button, header, deg } from '../ui.js';
import { PAPER, g as G, DERIVED, fix } from '../physics/constants.js';
import { nuQubit, EJofFlux, Ea, wrapNg } from '../physics/cpb.js';
import { t2, lorentz2, tPhase } from '../physics/jc.js';

const nu_r = PAPER.nu_r.value;           // GHz
const kappa = PAPER.kappa.value;         // MHz
const gamma = PAPER.gamma.value;         // MHz
const g = G.value;                       // MHz

export function mount(root) {
  const panel = root.dataset.panel;
  ({ '2b': fig2b, '3d': fig3d, '4ab': fig4ab, '4c': fig4c })[panel](root);
}

// ---------- Fig. 2b: bare cavity ----------
function fig2b(root) {
  header(root, 'W8 · Model for Fig. 2b: bare cavity',
    '<span class="tag">model</span> Lorentzian |t|² centred at ν<sub>r</sub> = 6.044 GHz with full width κ/2π = 0.8 MHz; dashed: the same line shifted by ±g²/Δ.');
  const box = el('div'); root.appendChild(box);
  const P = makePlot(box, {
    width: 340, height: 230, x: [6.040, 6.048], y: [-20, 0], xlabel: 'frequency ν_RF (GHz)', ylabel: 'transmission |t|² (dB)', nx: 4,
    xtickfmt: (v) => v.toFixed(3),
    aria: 'Model transmission in decibels versus frequency from 6.040 to 6.048 GHz: a Lorentzian at 6.044 GHz (teal) and two dashed copies shifted by plus and minus the dispersive shift.',
  });
  const dB = (y) => 10 * Math.log10(y);
  const xr = (fGHz) => (fGHz - nu_r) * 1e3; // MHz offset
  P.fn((f) => dB(lorentz2(xr(f), 0, kappa)), 'l-photon', 400);
  const dn = P.path('l-photon dash thin'), up = P.path('l-photon dash thin');
  P.vline(nu_r, 'l-muted dot thin');
  const ss = slider(root, { label: 'dispersive shift ±g²/Δ (per 2π)', min: 0, max: 2, step: 0.01, value: 0.8, unit: 'MHz', fmt: (v) => v.toFixed(2), cls: 'photon' });
  const ro = readouts(root, [
    { key: 'ph', label: 'phase at ν<sub>r</sub>, qubit |↓⟩ / |↑⟩' },
    { key: 'dph', label: 'phase difference' },
    { key: 'amp', label: 'amplitude at ν<sub>r</sub> (each shifted line)' },
  ]);
  const r2 = el('div', { class: 'row' }); root.appendChild(r2);
  button(r2, 'Reset', () => { ss.set(0.8); update(); });
  root.appendChild(el('p', { class: 'caption', html: 'Default shift = κ/2π = 0.8 MHz, as drawn on the poster. A shift this small barely changes the transmitted power at ν<sub>r</sub> (a few dB) but turns the phase by tens of degrees, which is why the qubit is read out as a phase.' }));
  root.appendChild(el('p', { class: 'caption', html: '<b>Two values of Q:</b> the paper quotes Q ≈ 10⁴ from this figure, while κ/2π = 0.8 MHz from Fig. 4a gives Q = ν<sub>r</sub>·2π/κ ≈ 7,600 <span class="tag derived">derived</span>. Both are reported; neither is “fixed” here.' }));
  function update() {
    const s = ss.get();
    const xs = [], a = [], b = [];
    for (let i = 0; i <= 400; i++) { const f = 6.040 + 0.008 * i / 400; xs.push(f); a.push(dB(lorentz2(xr(f), -s, kappa))); b.push(dB(lorentz2(xr(f), s, kappa))); }
    P.setLine(dn, xs, a); P.setLine(up, xs, b);
    const ph = deg(Math.atan(2 * s / kappa));
    ro.set('ph', `+${ph.toFixed(1)}° / −${ph.toFixed(1)}°`);
    ro.set('dph', `${(2 * ph).toFixed(1)}°`);
    ro.set('amp', `${dB(lorentz2(0, s, kappa)).toFixed(2)} dB`);
  }
  ss.onInput(update);
  update();
}

// ---------- Fig. 3d: dispersive phase map ----------
function fig3d(root) {
  header(root, 'W8 · Model for Fig. 3d: the qubit seen through the cavity phase',
    '<span class="tag">model</span> φ = arctan(2g<sub>⊥</sub>²/(κΔ)) with ν<sub>a</sub>(n<sub>g</sub>, Φ<sub>b</sub>) from the two-level formula (E<sub>C</sub> = 5.2 GHz, E<sub>J,max</sub> = 8.0 GHz), ν<sub>r</sub> = 6.044 GHz, g<sub>⊥</sub> = g·E<sub>J</sub>/E<sub>a</sub>. Grey: |Δ| &lt; 3g, where the dispersive formula does not apply. Red: Δ = 0.');
  const box = el('div'); root.appendChild(box);
  const P = makePlot(box, {
    width: 340, height: 250, x: [-2, 2], y: [-1, 1], xlabel: 'gate charge n_g', ylabel: 'flux bias Φ_b', nx: 4,
    aria: 'Heat map of the model dispersive phase over gate charge from −2 to 2 and flux bias from −1 to 1. Phase is shown teal for positive and dark for negative values; grey cells mark where the qubit is within 3g of the cavity; red closed contours mark exact resonance.',
  });
  const EC = PAPER.EC.value, EJmax = PAPER.EJmax.value;
  // Heat map: render into a canvas, then embed as an SVG image under the axes.
  const NXc = 240, NYc = 120;
  const cv = document.createElement('canvas'); cv.width = NXc; cv.height = NYc;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(NXc, NYc);
  const cPanel = hexToRgb(token('--panel')), cPhoton = hexToRgb(token('--photon')), cInk = hexToRgb(token('--ink')), cLine = hexToRgb(token('--line'));
  const mix = (a, b, t) => [0, 1, 2].map((k) => Math.round(a[k] + (b[k] - a[k]) * t));
  const phiAt = (ng, fb) => {
    const EJ = EJofFlux(EJmax, fb);
    const ea = Ea(EC, EJ, wrapNg(ng));
    const D = (ea - nu_r) * 1e3; // MHz
    const gp = g * EJ / ea;
    return { ea, D, gp, phi: Math.atan(2 * gp * gp / (kappa * D)) };
  };
  for (let j = 0; j < NYc; j++) {
    const fb = 1 - 2 * (j + 0.5) / NYc;
    for (let i = 0; i < NXc; i++) {
      const ng = -2 + 4 * (i + 0.5) / NXc;
      const { D, phi } = phiAt(ng, fb);
      let c;
      if (Math.abs(D) < 3 * g) c = cLine;
      else { const t = Math.min(1, Math.abs(phi) / (Math.PI / 2)); c = mix(cPanel, phi > 0 ? cPhoton : cInk, Math.sqrt(t)); }
      const o = 4 * (j * NXc + i);
      img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  svgEl('image', { href: cv.toDataURL(), x: P.sx(-2), y: P.sy(1), width: P.sx(2) - P.sx(-2), height: P.sy(-1) - P.sy(1), preserveAspectRatio: 'none', style: 'image-rendering: pixelated' }, P.gBack);
  // Δ = 0 contour, analytic: |1 − n_g'| = sqrt(ν_r² − E_J²)/(4E_C), for E_J < ν_r
  for (const sgn of [-1, 1]) for (const k of [-1, 0]) {
    for (const half of [0, 1]) {
      const xs = [], ys = [];
      const pr = DERIVED.Phi_b_resonance;
      const a = half ? pr : -(1 - pr), b = half ? 1 - pr : -pr;
      const N = 160;
      for (let i = 0; i <= N; i++) {
        const fb = a + (b - a) * i / N;
        const EJ = EJofFlux(EJmax, fb);
        const s = EJ < nu_r ? Math.sqrt(nu_r * nu_r - EJ * EJ) / (4 * EC) : 0;
        xs.push(2 * k + 1 + sgn * s); ys.push(fb);
      }
      // plot as (n_g, Φ_b)
      const path = P.path('l-qubit');
      P.setLine(path, xs, ys);
    }
  }
  // crosshair
  const vx = P.vline(0.75, 'l-ink thin', P.gOver), hy = P.hline(0.35, 'l-ink thin', P.gOver);
  const ro = readouts(root, [
    { key: 'ng', label: 'n<sub>g</sub>' }, { key: 'fb', label: 'Φ<sub>b</sub>' },
    { key: 'nua', label: 'ν<sub>a</sub>' }, { key: 'phi', label: 'φ (model)' },
  ]);
  root.appendChild(el('p', { class: 'caption', html: 'Tap or drag on the map to move the crosshair. Periodicity: 2 in n<sub>g</sub> (one Cooper pair = 2e) and 1 in Φ<sub>b</sub> (one flux quantum Φ<sub>0</sub>). Colour: teal for φ &gt; 0, dark for φ &lt; 0 (square-root scale).' }));
  function setXY(ng, fb) {
    ng = Math.max(-2, Math.min(2, ng)); fb = Math.max(-1, Math.min(1, fb));
    vx.set(ng); hy.set(fb);
    const r = phiAt(ng, fb);
    ro.set('ng', ng.toFixed(3)); ro.set('fb', fb.toFixed(3));
    ro.set('nua', `${r.ea.toFixed(3)} GHz (Δ/2π = ${(r.D).toFixed(0).replace('-', '−')} MHz)`);
    ro.set('phi', Math.abs(r.D) < 3 * g ? 'not dispersive (|Δ| < 3g)' : `${deg(r.phi).toFixed(1).replace('-', '−')}°`);
  }
  const svg = P.svg;
  const pick = (ev) => {
    const pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
    const q = pt.matrixTransform(svg.getScreenCTM().inverse());
    setXY(P.ix(q.x), P.iy(q.y));
  };
  let down = false;
  svg.addEventListener('pointerdown', (e) => { down = true; pick(e); });
  svg.addEventListener('pointermove', (e) => { if (down) pick(e); });
  window.addEventListener('pointerup', () => { down = false; });
  setXY(0.75, 0.35);
}

// ---------- Fig. 4a, b: vacuum Rabi splitting with thermal photons ----------
function fig4ab(root) {
  header(root, 'W8 · Model for Fig. 4a, b: vacuum Rabi splitting',
    '<span class="tag qualitative">qualitative</span> <span class="tag">model</span> (a) bare cavity far detuned; (b) W4’s transmission at Δ = 0, plus thermally weighted photon-number manifolds P(n) = n̄ⁿ/(1 + n̄)ⁿ⁺¹. Manifold 0 is the exact W4 spectrum; each manifold n ≥ 1 adds the four transitions at ω<sub>r</sub> ± (√(n+1) ∓ √n)g with Lorentzian full width κ/2 + γ and equal weights (each line a quarter of that manifold’s weight). The paper used a full numerical calculation.');
  const grid = el('div', { class: 'two-col' }); root.appendChild(grid);
  const ba = el('div'), bb = el('div'); grid.append(ba, bb);
  const xr = (f) => (f - nu_r) * 1e3;
  const A = makePlot(ba, {
    width: 340, height: 200, x: [6.02, 6.07], y: [0, 1.05], title: 'a · far detuned', xlabel: 'frequency ν_RF (GHz)', ylabel: '|t|²', nx: 5,
    xtickfmt: (v) => v.toFixed(2),
    aria: 'Model of Fig. 4a: a single Lorentzian cavity line of full width 0.8 MHz at 6.044 GHz, normalised to 1.',
  });
  A.fn((f) => lorentz2(xr(f), 0, kappa), 'l-photon', 800);
  const B = makePlot(bb, {
    width: 340, height: 200, x: [6.02, 6.07], y: [0, 0.16], title: 'b · Δ = 0, n_g = 1', xlabel: 'frequency ν_RF (GHz)', ylabel: '|t|² (bare cavity = 1)', nx: 5,
    xtickfmt: (v) => v.toFixed(2),
    aria: 'Model of Fig. 4b: transmission at zero detuning showing two vacuum Rabi peaks 11.6 MHz apart; with more thermal photons the peaks drop and extra lines appear between and outside them. The bare cavity is dashed teal and runs off the top of the axis.',
  });
  B.fn((f) => lorentz2(xr(f), 0, kappa), 'l-photon dash thin', 800);
  const curve = B.path('l-ink');
  const sn = slider(root, { label: 'thermal photon number n̄', min: 0, max: 1, step: 0.01, value: PAPER.n_th_fit.value, fmt: (v) => v.toFixed(2), cls: 'photon' });
  const ch = chips(root, [
    { label: 'n̄ = 0.06 (paper’s fit)', onClick: () => { sn.set(0.06); update(); } },
    { label: 'n̄ = 0.5 (excluded by the paper)', onClick: () => { sn.set(0.5); update(); } },
  ], { label: 'Thermal photon presets' });
  const ro = readouts(root, [{ key: 'p0', label: 'P(0), weight of the vacuum doublet' }, { key: 'h', label: 'vacuum Rabi peak height' }]);
  const r2 = el('div', { class: 'row' }); root.appendChild(r2);
  button(r2, 'Reset', () => { sn.set(0.06); ch.press(0); update(); });
  const w = kappa / 2 + gamma; // FWHM, MHz
  const L = (x, x0) => { const h = w / 2; return h * h / (h * h + (x - x0) * (x - x0)); };
  const h0 = t2(g, 0, g, kappa, gamma); // approximate vacuum peak height for the n ≥ 1 lines
  function update() {
    const nb = sn.get();
    const P = (n) => Math.pow(nb, n) / Math.pow(1 + nb, n + 1);
    const xs = [], ys = [];
    let peak = 0;
    for (let i = 0; i <= 1200; i++) {
      const f = 6.02 + 0.05 * i / 1200, x = xr(f);
      let y = P(0) * t2(x, 0, g, kappa, gamma);
      for (let n = 1; n < 40; n++) {
        const pn = P(n); if (pn < 1e-6) break;
        const a = Math.sqrt(n + 1), b = Math.sqrt(n);
        y += pn * (2 * h0) / 4 * (L(x, (a - b) * g) + L(x, -(a - b) * g) + L(x, (a + b) * g) + L(x, -(a + b) * g));
      }
      xs.push(f); ys.push(y);
      if (Math.abs(Math.abs(x) - g) < 0.05) peak = Math.max(peak, y);
    }
    B.setLine(curve, xs, ys);
    ro.set('p0', P(0).toFixed(3));
    ro.set('h', peak.toFixed(3));
  }
  sn.onInput(() => { ch.clear(); update(); });
  ch.press(0);
  update();
}

// ---------- Fig. 4c: avoided crossing ----------
function fig4c(root) {
  header(root, 'W8 · Model for Fig. 4c: avoided crossing',
    '<span class="tag">model</span> ν<sub>±</sub> = ν<sub>r</sub> + δ/2 ± √((g<sub>⊥</sub>/2π)² + δ²/4), δ = ν<sub>a</sub>(n<sub>g</sub>) − ν<sub>r</sub>, with E<sub>J</sub>/h = 6.044 GHz so that ν<sub>a</sub>(n<sub>g</sub> = 1) = ν<sub>r</sub> exactly, E<sub>C</sub> = 5.2 GHz, g<sub>⊥</sub> = g E<sub>J</sub>/E<sub>a</sub>.');
  const box = el('div'); root.appendChild(box);
  const P = makePlot(box, {
    width: 340, height: 250, x: [0.96, 1.06], y: [6.02, 6.07], xlabel: 'gate charge n_g', ylabel: 'frequency (GHz)', nx: 5,
    xtickfmt: (v) => v.toFixed(2), ytickfmt: (v) => v.toFixed(2),
    aria: 'Model of Fig. 4c: dressed frequencies versus gate charge near 1. The bare qubit (red dashed parabola) crosses the bare cavity (teal dashed line) at n_g = 1, while the dressed lines (ink) repel with a minimum gap of 2g.',
  });
  const EC = PAPER.EC.value, EJ = DERIVED.EJ_resonance_GHz;
  const nua = (ng) => Ea(EC, EJ, ng);
  const gperp = (ng) => g * EJ / nua(ng) * 1e-3; // GHz
  const nupm = (ng, s) => { const d = nua(ng) - nu_r; return nu_r + d / 2 + s * Math.sqrt(gperp(ng) ** 2 + d * d / 4); };
  // optional |t|² heat map (canvas under the axes)
  const NXc = 160, NYc = 160;
  const cv = document.createElement('canvas'); cv.width = NXc; cv.height = NYc;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(NXc, NYc);
  const cPanel = hexToRgb(token('--panel')), cInk = hexToRgb(token('--ink'));
  for (let i = 0; i < NXc; i++) {
    const ng = 0.96 + 0.10 * (i + 0.5) / NXc;
    const D = (nua(ng) - nu_r) * 1e3, gp = gperp(ng) * 1e3;
    for (let j = 0; j < NYc; j++) {
      const f = 6.07 - 0.05 * (j + 0.5) / NYc;
      const y = t2((f - nu_r) * 1e3, D, gp, kappa, gamma);
      const t = Math.min(1, Math.sqrt(y / 0.6));
      const o = 4 * (j * NXc + i);
      for (let k = 0; k < 3; k++) img.data[o + k] = Math.round(cPanel[k] + (cInk[k] - cPanel[k]) * t * 0.85);
      img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const image = svgEl('image', { href: cv.toDataURL(), x: P.sx(0.96), y: P.sy(6.07), width: P.sx(1.06) - P.sx(0.96), height: P.sy(6.02) - P.sy(6.07), preserveAspectRatio: 'none', visibility: 'hidden' }, P.gBack);
  P.fn(() => nu_r, 'l-photon dash', 2);
  P.fn(nua, 'l-qubit dash', 300);
  P.fn((ng) => nupm(ng, 1), 'l-ink', 300);
  P.fn((ng) => nupm(ng, -1), 'l-ink', 300);
  root.appendChild(el('div', { class: 'legend' }, [
    el('span', {}, [el('i', { class: 'qubit dash' }), 'bare qubit ν_a']),
    el('span', {}, [el('i', { class: 'photon dash' }), 'bare cavity ν_r']),
    el('span', {}, [el('i', { class: 'ink' }), 'dressed ν±']),
  ]));
  const row = el('div', { class: 'row' }); root.appendChild(row);
  const tog = button(row, 'Show |t|² map (W4 formula)', () => {
    const on = image.getAttribute('visibility') === 'hidden';
    image.setAttribute('visibility', on ? 'visible' : 'hidden');
    tog.setAttribute('aria-pressed', String(on));
  });
  tog.setAttribute('aria-pressed', 'false');
  const ro = readouts(root, [{ key: 'gap', label: 'minimum gap (at n_g = 1)' }]);
  ro.set('gap', `${((nupm(1, 1) - nupm(1, -1)) * 1e3).toFixed(1)} MHz = 2g/2π`);
}
