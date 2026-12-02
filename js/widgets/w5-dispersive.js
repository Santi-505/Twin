// W5 · Dispersive readout (section 3.5).
import { makePlot } from '../plot.js';
import { el, slider, readouts, button, header, segmented, deg } from '../ui.js';
import { PAPER, g as G, W5_DEFAULT_DELTA } from '../physics/constants.js';
export { W5_DEFAULT_DELTA };
import { lorentz2, chi, nCrit } from '../physics/jc.js';



export function mount(root) {
  const g = G.value, kappa = PAPER.kappa.value;
  header(root, 'W5 · Dispersive readout',
    '<span class="tag">model</span> Dispersive approximation: the cavity is a Lorentzian of full width κ/2π = 0.8 MHz centred at ω<sub>r</sub> ∓ g²/Δ for qubit |↓⟩ / |↑⟩, g/2π = 5.8 MHz <span class="tag derived">derived</span>.');
  const sd = slider(root, { label: '|Δ|/2π (qubit − cavity)', min: 10, max: 200, step: 1, value: W5_DEFAULT_DELTA, unit: 'MHz', fmt: (v) => v.toFixed(0), cls: 'qubit' });
  const row = el('div', { class: 'row' }); root.appendChild(row);
  const sign = segmented(row, [{ label: 'Δ &gt; 0', value: 1 }, { label: 'Δ &lt; 0', value: -1 }], { label: 'Sign of the detuning', value: 1 });
  const state = segmented(row, [{ label: 'qubit |↓⟩', value: -1 }, { label: 'qubit |↑⟩', value: 1 }], { label: 'Qubit state', value: -1 });
  const warn = el('span', { class: 'warn', role: 'status', text: 'not dispersive: use W4', hidden: '' });
  row.appendChild(warn);

  const grid = el('div', { class: 'two-col' }); root.appendChild(grid);
  const ba = el('div'), bb = el('div'); grid.append(ba, bb);
  const A = makePlot(ba, {
    width: 340, height: 210, x: [-6, 6], y: [0, 1.05], title: 'cavity transmission', xlabel: '(ω − ω_r)/2π (MHz)', ylabel: '|t|²',
    aria: 'Transmission of the cavity for the two qubit states: two Lorentzians shifted by minus and plus g squared over Delta; the one for the current state is solid teal, the other dashed teal. A vertical line marks the bare cavity frequency.',
  });
  const B = makePlot(bb, {
    width: 340, height: 210, x: [-6, 6], y: [-95, 95], title: 'transmitted phase', xlabel: '(ω − ω_r)/2π (MHz)', ylabel: 'phase (deg)',
    yticks: () => [-90, -45, 0, 45, 90],
    aria: 'Phase of the transmitted signal versus probe frequency for the two qubit states, with markers at the bare cavity frequency.',
  });
  const bareA = A.vline(0, 'l-muted dot thin'), bareB = B.vline(0, 'l-muted dot thin');
  const la = [A.path('l-photon'), A.path('l-photon')], lb = [B.path('l-photon'), B.path('l-photon')];
  const mk = [B.marker(0, 0, 'f-photon', 4), B.marker(0, 0, 'f-photon', 4)];
  root.appendChild(el('div', { class: 'legend' }, [
    el('span', {}, [el('i', { class: 'photon' }), 'cavity line for the current qubit state']),
    el('span', {}, [el('i', { class: 'photon dash' }), 'the other state']),
  ]));

  const ro = readouts(root, [
    { key: 'chi', label: 'dispersive shift χ/2π = (g/2π)²/(Δ/2π)' },
    { key: 'ph', label: 'phase at ω<sub>r</sub>, current state' },
    { key: 'dph', label: 'phase difference |↑⟩ − |↓⟩' },
    { key: 'nc', label: 'critical photon number n<sub>crit</sub> = Δ²/(4g²)' },
  ]);
  const r2 = el('div', { class: 'row' }); root.appendChild(r2);
  button(r2, 'Reset', () => { sd.set(W5_DEFAULT_DELTA); sign.set(1); state.set(-1); update(); });

  function update() {
    const D = sd.get() * sign.get();
    const c = chi(g, D);
    const half = Math.max(3, Math.abs(c) + 2.5 * kappa);
    A.setDomain([-half, half]); B.setDomain([-half, half], [-95, 95]);
    bareA.set(0); bareB.set(0);
    const centres = [-c, c]; // |↓⟩, |↑⟩
    const xs = [];
    for (let i = 0; i <= 400; i++) xs.push(-half + 2 * half * i / 400);
    const st = state.get(); // −1 ↓, +1 ↑
    for (let k = 0; k < 2; k++) {
      const x0 = centres[k];
      const cur = (k === 0 && st === -1) || (k === 1 && st === 1);
      A.setLine(la[k], xs, xs.map((x) => lorentz2(x, x0, kappa)));
      // phase of t = (κ/2)/(κ/2 − i(x − x0)) is atan(2(x − x0)/κ)
      B.setLine(lb[k], xs, xs.map((x) => deg(Math.atan(2 * (x - x0) / kappa))));
      la[k].setAttribute('class', cur ? 'l-photon' : 'l-photon dash thin');
      lb[k].setAttribute('class', cur ? 'l-photon' : 'l-photon dash thin');
      mk[k].set(0, deg(Math.atan(-2 * x0 / kappa)));
      mk[k].setAttribute('r', cur ? 5 : 3);
    }
    const phCur = deg(Math.atan(-2 * centres[st === -1 ? 0 : 1] / kappa));
    ro.set('chi', `${c >= 0 ? '' : '−'}${Math.abs(c).toFixed(3)} MHz`);
    ro.set('ph', `${phCur.toFixed(1).replace('-', '−')}°`);
    const dph = deg(Math.atan(-2 * c / kappa)) - deg(Math.atan(2 * c / kappa));
    ro.set('dph', `${dph.toFixed(1).replace('-', '−')}°`);
    ro.set('nc', nCrit(g, D).toFixed(1));
    warn.hidden = Math.abs(D) >= 5 * g;
  }
  sd.onInput(update);
  sign.onChange(update);
  state.onChange(update);
  update();
}
