// W7 · Regime map (section 3.6, optional). Log–log plane of κ/2π and γ/2π.
import { makePlot, svgEl } from '../plot.js';
import { el, slider, readouts, button, header } from '../ui.js';
import { PAPER, g as G } from '../physics/constants.js';

export function mount(root) {
  header(root, 'W7 · Regime map',
    '<span class="tag">illustration</span> Shaded: max(κ, γ) &lt; g, “strong coupling”. The point is this paper (κ/2π = 0.8 MHz, γ/2π = 0.7 MHz); no other experiments are plotted.');
  const box = el('div'); root.appendChild(box);
  const P = makePlot(box, {
    width: 340, height: 280, x: [0.01, 100], y: [0.01, 100], xlog: true, ylog: true,
    xlabel: 'κ/2π, photon loss (MHz)', ylabel: 'γ/2π, qubit decoherence (MHz)', margin: { l: 50 },
    aria: 'Log-log map of photon loss rate against qubit decoherence rate from 0.01 to 100 MHz. The square region where both are below the coupling g is shaded as strong coupling; this paper sits inside it at 0.8 and 0.7 MHz for g/2π = 5.8 MHz.',
  });
  const rect = svgEl('rect', { class: 'f-line' }, P.gBack);
  const lblS = P.text(0, 0, 'strong coupling', 't-ink');
  const kap = PAPER.kappa.value, gam = PAPER.gamma.value;
  P.marker(kap, gam, 'f-ink', 5);
  P.dtext(kap * 1.3, gam * 0.55, 'this paper', 't-ink');
  const sg = slider(root, { label: 'g/2π (coupling)', min: 0.01, max: 100, value: G.value, log: true, unit: 'MHz', fmt: (v) => (v < 1 ? v.toFixed(2) : v.toFixed(1)) });
  const ro = readouts(root, [{ key: 'gk', label: 'g/κ (this paper’s κ)' }, { key: 'gg', label: 'g/γ (this paper’s γ)' }, { key: 'in', label: 'this paper is' }]);
  const r2 = el('div', { class: 'row' }); root.appendChild(r2);
  button(r2, 'Reset (g/2π = 5.8 MHz)', () => { sg.set(G.value); update(); });
  function update() {
    const g = sg.get();
    const x0 = P.sx(0.01), x1 = P.sx(g), y1 = P.sy(g), y0 = P.sy(0.01);
    rect.setAttribute('x', x0); rect.setAttribute('width', Math.max(0, x1 - x0));
    rect.setAttribute('y', y1); rect.setAttribute('height', Math.max(0, y0 - y1));
    lblS.set(x0 + 4, Math.max(P.m.t + 12, y1 + 14));
    lblS.style.display = g > 0.08 ? '' : 'none';
    ro.set('gk', (g / kap).toFixed(1)); ro.set('gg', (g / gam).toFixed(1));
    ro.set('in', Math.max(kap, gam) < g ? 'strongly coupled' : 'not strongly coupled');
  }
  sg.onInput(update);
  update();
}
