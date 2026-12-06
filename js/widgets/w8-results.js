// W8 · Fig. 4c, the avoided crossing (section 4). Slide n_g through the
// resonance and follow the two dressed lines.
import { makePlot } from '../plot.js';
import { el, slider, readouts, button, header } from '../ui.js';
import { PAPER, g as G, DERIVED } from '../physics/constants.js';
import { Ea } from '../physics/cpb.js';

export function mount(root) {
  const nu_r = PAPER.nu_r.value, g = G.value;            // GHz, MHz
  const EC = PAPER.EC.value, EJ = DERIVED.EJ_resonance_GHz;
  header(root, 'W8 · Avoided crossing (Fig. 4c)',
    '<span class="tag">model</span> ν<sub>±</sub> = ν<sub>r</sub> + δ/2 ± √((g<sub>⊥</sub>/2π)² + δ²/4) with δ = ν<sub>a</sub>(n<sub>g</sub>) − ν<sub>r</sub>, E<sub>J</sub>/h = 6.044 GHz so the qubit meets the cavity exactly at n<sub>g</sub> = 1, E<sub>C</sub> = 5.2 GHz, g<sub>⊥</sub> = g E<sub>J</sub>/E<sub>a</sub>.');
  const box = el('div'); root.appendChild(box);
  const P = makePlot(box, {
    width: 340, height: 250, x: [0.96, 1.06], y: [6.02, 6.07], xlabel: 'gate charge n_g', ylabel: 'frequency (GHz)', nx: 5,
    xtickfmt: (v) => v.toFixed(2), ytickfmt: (v) => v.toFixed(2),
    aria: 'Dressed frequencies versus gate charge near 1: the bare qubit (red dashed) crosses the bare cavity (teal dashed) at n_g = 1, while the two dressed lines (ink) repel with a minimum gap of 2g. A vertical cursor follows the slider.',
  });
  const nua = (ng) => Ea(EC, EJ, ng);
  const gperp = (ng) => g * EJ / nua(ng) * 1e-3; // GHz
  const nupm = (ng, s) => { const d = nua(ng) - nu_r; return nu_r + d / 2 + s * Math.sqrt(gperp(ng) ** 2 + d * d / 4); };
  P.fn(() => nu_r, 'l-photon dash', 2);
  P.fn(nua, 'l-qubit dash', 300);
  P.fn((ng) => nupm(ng, 1), 'l-ink', 300);
  P.fn((ng) => nupm(ng, -1), 'l-ink', 300);
  const cur = P.vline(1, 'l-muted dot thin');
  const mU = P.marker(1, 6.05, 'f-ink', 5), mL = P.marker(1, 6.04, 'f-ink', 5);
  root.appendChild(el('div', { class: 'legend' }, [
    el('span', {}, [el('i', { class: 'qubit dash' }), 'bare qubit ν_a']),
    el('span', {}, [el('i', { class: 'photon dash' }), 'bare cavity ν_r']),
    el('span', {}, [el('i', { class: 'ink' }), 'what is measured: ν₊, ν₋']),
  ]));
  const s = slider(root, { label: 'n<sub>g</sub> (gate charge)', min: 0.96, max: 1.06, step: 0.0005, value: 1, fmt: (v) => v.toFixed(4), cls: 'qubit' });
  const explain = el('p', { class: 'caption', 'aria-live': 'polite' });
  root.appendChild(explain);
  const ro = readouts(root, [
    { key: 'd', label: 'qubit − cavity, δ' },
    { key: 'split', label: 'splitting ν₊ − ν₋' },
    { key: 'mix', label: 'the line nearer ν<sub>r</sub> is' },
  ]);
  const r2 = el('div', { class: 'row' }); root.appendChild(r2);
  button(r2, 'Reset (n_g = 1)', () => { s.set(1); update(); });

  function update() {
    const ng = s.get();
    const up = nupm(ng, 1), lo = nupm(ng, -1), d = (nua(ng) - nu_r) * 1e3, gp = gperp(ng) * 1e3;
    cur.set(ng); mU.set(ng, Math.min(6.07, up)); mL.set(ng, Math.max(6.02, lo));
    // photon fraction of the cavity-like state: cos²θ/2 with tan θ = 2g/δ
    const th = Math.atan2(2 * gp, Math.abs(d));
    const photon = (1 + Math.cos(th)) / 2;
    ro.set('d', `${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(1)} MHz`);
    ro.set('split', `${((up - lo) * 1e3).toFixed(1)} MHz`);
    ro.set('mix', `${Math.round(photon * 100)} % photon, ${Math.round((1 - photon) * 100)} % qubit`);
    explain.innerHTML = Math.abs(d) < 2
      ? '<b>On resonance.</b> The lines are closest, 2g/2π ≈ 11.6 MHz apart, and each is half photon, half qubit: these are the two peaks of Fig. 4b.'
      : `<b>${d > 0 ? 'Qubit above' : 'Qubit below'} the cavity by ${Math.abs(d).toFixed(0)} MHz.</b> The lines are mostly photon or mostly qubit again; the cavity-like one is pulled ${d > 0 ? 'down' : 'up'} by about g²/δ = ${(g * g / Math.abs(d)).toFixed(2)} MHz.`;
  }
  s.onInput(update);
  update();
}
