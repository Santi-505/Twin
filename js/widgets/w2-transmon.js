// W2 · From Cooper pair box to transmon (section 2.1).
import { makePlot } from '../plot.js';
import { el, slider, chips, readouts, button, header } from '../ui.js';
import { PAPER, DERIVED } from '../physics/constants.js';
import { cpbLevels } from '../physics/cpb.js';

export function mount(root) {
  const EC = PAPER.EC.value;
  const RES = DERIVED.EJ_resonance_GHz / EC;      // E_J/E_C at resonance ≈ 1.16
  const PAPER_MAX = PAPER.EJmax.value / EC;       // E_J,max/E_C ≈ 1.54
  header(root, 'W2 · From Cooper pair box to transmon',
    '<span class="tag">model</span> Exact diagonalisation of the Cooper pair box in the charge basis |N⟩, N ∈ [−15, 15], with E<sub>C</sub> = 5.2 GHz (paper). Levels shifted so the ground-state minimum is 0 and scaled by E<sub>01</sub> at n<sub>g</sub> = 1.');
  const box = el('div'); root.appendChild(box);
  const P = makePlot(box, {
    width: 340, height: 240, x: [0, 2], y: [0, 8], xlabel: 'gate charge n_g (electrons)', ylabel: 'E / E₀₁(n_g = 1)',
    aria: 'Lowest three energy levels of the Cooper pair box versus gate charge from 0 to 2, scaled by the qubit transition at n_g = 1. For small E_J/E_C the bands are strongly curved; for large E_J/E_C they become flat and nearly equally spaced.',
  });
  const L = [P.path('l-qubit'), P.path('l-qubit'), P.path('l-muted')];
  const ratio = slider(root, { label: 'E<sub>J</sub>/E<sub>C</sub> (log scale)', min: 0.3, max: 50, value: RES, log: true, fmt: (v) => v.toFixed(v < 10 ? 2 : 1), list: [RES, PAPER_MAX, 50] });
  const ch = chips(root, [
    { label: `at resonance, E_J/h = 6.044 GHz (${RES.toFixed(2)})`, onClick: () => { ratio.set(RES); update(); } },
    { label: `this paper: E_J,max/E_C ≈ ${PAPER_MAX.toFixed(1)}`, onClick: () => { ratio.set(PAPER_MAX); update(); } },
    { label: 'transmon regime: E_J/E_C ≫ 1 (50)', onClick: () => { ratio.set(50); update(); } },
  ], { label: 'W2 markers' });
  const ro = readouts(root, [
    { key: 'e01', label: 'E<sub>01</sub>/h at n<sub>g</sub> = 1' },
    { key: 'e12', label: 'E<sub>12</sub>/h at n<sub>g</sub> = 1' },
    { key: 'alpha', label: 'anharmonicity α = E<sub>12</sub> − E<sub>01</sub>' },
    { key: 'disp', label: 'charge dispersion of E<sub>01</sub> (peak to peak)' },
  ]);
  const r2 = el('div', { class: 'row' }); root.appendChild(r2);
  button(r2, 'Reset', () => { ratio.set(RES); ch.press(0); update(); });
  root.appendChild(el('p', { class: 'caption', html: 'As E<sub>J</sub>/E<sub>C</sub> grows, the bands flatten exponentially (less charge noise) while the anharmonicity shrinks only slowly, which is why the field moved to the transmon in 2007. Energies in GHz assume E<sub>C</sub>/h = 5.2 GHz throughout.' }));

  const N = 121, xs = Array.from({ length: N }, (_, i) => 2 * i / (N - 1));
  const fmtE = (v) => (Math.abs(v) >= 0.1 ? `${v.toFixed(2)} GHz` : `${(v * 1e3).toFixed(Math.abs(v * 1e3) < 1 ? 3 : 1)} MHz`);
  function update() {
    const EJ = ratio.get() * EC;
    const lv = [[], [], []];
    for (const x of xs) { const e = cpbLevels(EC, EJ, x, 3); for (let k = 0; k < 3; k++) lv[k].push(e[k]); }
    const g0 = Math.min(...lv[0]);
    const s = cpbLevels(EC, EJ, 1, 3);
    const e01 = s[1] - s[0], e12 = s[2] - s[1];
    const ys = lv.map((arr) => arr.map((v) => (v - g0) / e01));
    const top = Math.min(14, Math.max(3, Math.max(...ys[2]) * 1.08));
    P.setDomain(null, [0, top]);
    for (let k = 0; k < 3; k++) P.setLine(L[k], xs, ys[k]);
    let dmin = Infinity, dmax = -Infinity;
    for (let i = 0; i < N; i++) { const d = lv[1][i] - lv[0][i]; dmin = Math.min(dmin, d); dmax = Math.max(dmax, d); }
    ro.set('e01', `${e01.toFixed(3)} GHz`);
    ro.set('e12', `${e12.toFixed(2)} GHz`);
    ro.set('alpha', `${(e12 - e01).toFixed(2)} GHz`);
    ro.set('disp', fmtE(dmax - dmin));
  }
  ratio.onInput(() => { ch.clear(); update(); });
  ch.press(0);
  update();
}
