// W2 · Levels of the Cooper pair box (section 3.1). Uses only the poster's
// quantities: E_C, E_J, n_g and the transition energies E01, E12.
import { makePlot } from '../plot.js';
import { el, slider, chips, readouts, button, header } from '../ui.js';
import { PAPER, DERIVED } from '../physics/constants.js';
import { cpbLevels } from '../physics/cpb.js';

export function mount(root) {
  const EC = PAPER.EC.value;
  const RES = DERIVED.EJ_resonance_GHz / EC;      // E_J/E_C at resonance ≈ 1.16
  const PAPER_MAX = PAPER.EJmax.value / EC;       // E_J,max/E_C ≈ 1.54
  header(root, 'W2 · Energy levels of the Cooper pair box',
    '<span class="tag">model</span> Lowest three levels of Ĥ<sub>CPB</sub> = E<sub>C</sub>(n̂ − n<sub>g</sub>)² − E<sub>J</sub> cos φ̂, solved exactly, with E<sub>C</sub>/h = 5.2 GHz (paper). Energies measured from the lowest point of the ground level, in units of E<sub>01</sub> at n<sub>g</sub> = 1.');
  const box = el('div'); root.appendChild(box);
  const P = makePlot(box, {
    width: 340, height: 240, x: [0, 2], y: [0, 8], xlabel: 'gate charge n_g', ylabel: 'E / E₀₁ (at n_g = 1)',
    aria: 'Lowest three energy levels of the Cooper pair box versus gate charge from 0 to 2. For E_J close to E_C the levels are strongly curved; for large E_J/E_C they become flat.',
  });
  const L = [P.path('l-qubit'), P.path('l-qubit'), P.path('l-muted')];
  const ratio = slider(root, { label: 'E<sub>J</sub>/E<sub>C</sub> (log scale)', min: 0.3, max: 50, value: RES, log: true, fmt: (v) => v.toFixed(v < 10 ? 2 : 1), list: [RES, PAPER_MAX, 50] });
  const NOTES = [
    `<b>Qubit on resonance</b> (E<sub>J</sub>/h = ν<sub>r</sub> = 6.044 GHz, E<sub>J</sub>/E<sub>C</sub> ≈ ${RES.toFixed(2)}): the setting of Fig. 4b. The first transition is 6.0 GHz and the next 38.9 GHz, the numbers in 2.1.`,
    `<b>Largest E<sub>J</sub> of this chip</b> (E<sub>J,max</sub>/h = 8.0 GHz, E<sub>J</sub>/E<sub>C</sub> ≈ ${PAPER_MAX.toFixed(1)}): the flux bias Φ<sub>b</sub> = 0. The levels still bend strongly with n<sub>g</sub>.`,
    '<b>Much larger E<sub>J</sub>/E<sub>C</sub></b> (50): the levels go flat, so gate-charge noise no longer moves the qubit frequency. This is the transmon (Koch et al., 2007), not this paper’s device.',
  ];
  const note = el('p', { class: 'caption', html: NOTES[0] });
  const ch = chips(root, [
    { label: 'Qubit on resonance', onClick: () => { ratio.set(RES); note.innerHTML = NOTES[0]; update(); } },
    { label: 'Largest E<sub>J</sub> (Φ<sub>b</sub> = 0)', onClick: () => { ratio.set(PAPER_MAX); note.innerHTML = NOTES[1]; update(); } },
    { label: 'Transmon (E<sub>J</sub> ≫ E<sub>C</sub>)', onClick: () => { ratio.set(50); note.innerHTML = NOTES[2]; update(); } },
  ], { label: 'W2 presets' });
  root.appendChild(note);
  const ro = readouts(root, [
    { key: 'e01', label: 'E<sub>01</sub>/h at n<sub>g</sub> = 1 (|↓⟩ → |↑⟩)' },
    { key: 'e12', label: 'E<sub>12</sub>/h at n<sub>g</sub> = 1 (next level up)' },
  ]);
  const r2 = el('div', { class: 'row' }); root.appendChild(r2);
  button(r2, 'Reset', () => { ratio.set(RES); ch.press(0); note.innerHTML = NOTES[0]; update(); });

  const N = 121, xs = Array.from({ length: N }, (_, i) => 2 * i / (N - 1));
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
    ro.set('e01', `${e01.toFixed(2)} GHz`);
    ro.set('e12', `${e12.toFixed(1)} GHz`);
  }
  ratio.onInput(() => { ch.clear(); note.innerHTML = 'Custom E<sub>J</sub>/E<sub>C</sub>. The presets mark the three cases worth knowing.'; update(); });
  ch.press(0);
  update();
}
