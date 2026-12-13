// W4 · Vacuum Rabi splitting and avoided crossing (Fig. 4, section 4).
// One gate-charge slider drives both plots, on the paper's axes:
//   left  — dressed frequencies vs n_g, like Fig. 4c;
//   right — transmission |t|² vs frequency at that n_g, like Fig. 4a, b.
import { makePlot } from '../plot.js';
import { el, slider, readouts, button, header } from '../ui.js';
import { PAPER, g as G, DERIVED } from '../physics/constants.js';
import { Ea } from '../physics/cpb.js';
import { t2, lorentz2, findPeaks } from '../physics/jc.js';

export function mount(root) {
  const g = G.value, kappa = PAPER.kappa.value, gamma = PAPER.gamma.value; // MHz
  const nu_r = PAPER.nu_r.value, EC = PAPER.EC.value, EJ = DERIVED.EJ_resonance_GHz; // GHz
  header(root, 'W4 · Vacuum Rabi splitting and avoided crossing',
    '<span class="tag">model</span> Jaynes–Cummings with the paper’s g/2π = 5.8 MHz <span class="tag derived">derived</span>, κ/2π = 0.8 MHz, γ/2π = 0.7 MHz. The qubit frequency follows n<sub>g</sub> (E<sub>C</sub> = 5.2 GHz, E<sub>J</sub>/h = 6.044 GHz, so it meets the cavity exactly at n<sub>g</sub> = 1). Transmission: weak-probe linear response, qubit in its ground state.');

  const nua = (ng) => Ea(EC, EJ, ng);                         // GHz
  const gp = (ng) => g * EJ / nua(ng);                         // MHz, g⊥ = g E_J/E_a
  const pm = (ng, s) => { const d = nua(ng) - nu_r, q = gp(ng) * 1e-3; return nu_r + d / 2 + s * Math.sqrt(q * q + d * d / 4); };

  const grid = el('div', { class: 'two-col' });
  root.appendChild(grid);
  const boxA = el('div'), boxB = el('div');
  grid.append(boxA, boxB);

  // Left: like Fig. 4c
  const A = makePlot(boxA, {
    width: 340, height: 240, x: [0.96, 1.06], y: [6.02, 6.07], title: 'like Fig. 4c · the lines repel', nx: 5,
    xlabel: 'gate charge n_g', ylabel: 'frequency (GHz)', xtickfmt: (v) => v.toFixed(2), ytickfmt: (v) => v.toFixed(2),
    aria: 'Frequency versus gate charge near 1: the bare qubit (red dashed) crosses the bare cavity (teal dashed) at n_g = 1, while the dressed lines (ink) repel with a minimum gap 2g. A cursor marks the slider position.',
  });
  A.fn(() => nu_r, 'l-photon dash', 2);
  A.fn(nua, 'l-qubit dash', 300);
  A.fn((x) => pm(x, 1), 'l-ink', 300);
  A.fn((x) => pm(x, -1), 'l-ink', 300);
  const cur = A.vline(1, 'l-muted dot thin');
  const mU = A.marker(1, 6.05, 'f-ink', 5), mL = A.marker(1, 6.04, 'f-ink', 5);

  // Right: like Fig. 4a, b
  const B = makePlot(boxB, {
    width: 340, height: 240, x: [6.02, 6.07], y: [0, 0.16], title: 'like Fig. 4a, b · transmission', nx: 5,
    xlabel: 'frequency ν_RF (GHz)', ylabel: '|t|² (empty cavity = 1)', xtickfmt: (v) => v.toFixed(2),
    aria: 'Transmission versus probe frequency at the chosen gate charge. On resonance it shows two peaks 11.6 MHz apart; away from resonance a single cavity-like line. The empty cavity is dashed teal.',
  });
  const toMHz = (f) => (f - nu_r) * 1e3;
  B.fn((f) => lorentz2(toMHz(f), 0, kappa), 'l-photon dash thin', 800);
  const curve = B.path('l-ink');

  root.appendChild(el('div', { class: 'legend' }, [
    el('span', {}, [el('i', { class: 'qubit dash' }), 'bare qubit']),
    el('span', {}, [el('i', { class: 'photon dash' }), 'bare / empty cavity']),
    el('span', {}, [el('i', { class: 'ink' }), 'coupled system (what is measured)']),
  ]));

  const s = slider(root, { label: 'n<sub>g</sub> (gate charge)', min: 0.96, max: 1.06, step: 0.0005, value: 1, fmt: (v) => v.toFixed(4), cls: 'qubit' });
  const explain = el('p', { class: 'caption', 'aria-live': 'polite' });
  root.appendChild(explain);
  const ro = readouts(root, [
    { key: 'd', label: 'qubit − cavity, Δ/2π' },
    { key: 'pk', label: 'transmission peaks' },
    { key: 'split', label: 'splitting of the two lines' },
    { key: 'mix', label: 'the line nearer ν<sub>r</sub> is' },
  ]);
  const r2 = el('div', { class: 'row' }); root.appendChild(r2);
  button(r2, 'Reset (n<sub>g</sub> = 1)', () => { s.set(1); update(); });

  const N = 1201;
  function update() {
    const ng = s.get(), D = (nua(ng) - nu_r) * 1e3, q = gp(ng);
    const up = pm(ng, 1), lo = pm(ng, -1);
    cur.set(ng); mU.set(ng, Math.min(6.07, up)); mL.set(ng, Math.max(6.02, lo));
    const xs = [], ys = [];
    let ymax = 0;
    for (let i = 0; i < N; i++) { const f = 6.02 + 0.05 * i / (N - 1); const y = t2(toMHz(f), D, q, kappa, gamma); xs.push(f); ys.push(y); ymax = Math.max(ymax, y); }
    B.setDomain(null, [0, Math.max(0.16, Math.min(1.1, ymax * 1.15))]);
    B.setLine(curve, xs, ys);
    const pk = findPeaks(xs, ys, 0.05);
    const th = Math.atan2(2 * q, Math.abs(D)), photon = (1 + Math.cos(th)) / 2;
    ro.set('d', `${D >= 0 ? '+' : '−'}${Math.abs(D).toFixed(1)} MHz`);
    ro.set('pk', pk.map((p) => `${p.x.toFixed(4)} GHz`).join(', '));
    ro.set('split', `${((up - lo) * 1e3).toFixed(1)} MHz`);
    ro.set('mix', `${Math.round(photon * 100)} % photon, ${Math.round((1 - photon) * 100)} % qubit`);
    explain.innerHTML = Math.abs(D) < 2
      ? '<b>On resonance (n<sub>g</sub> = 1).</b> The lines are closest, 2g/2π ≈ 11.6 MHz apart, and each is half photon, half qubit: the two peaks of Fig. 4b, each ≈ κ/2 + γ ≈ 1.1 MHz wide.'
      : `<b>Qubit ${D > 0 ? 'above' : 'below'} the cavity by ${Math.abs(D).toFixed(0)} MHz.</b> One line is mostly photon and carries almost all the transmission; it is pulled ${D > 0 ? 'down' : 'up'} by about g²/Δ ≈ ${(g * g / Math.abs(D)).toFixed(2)} MHz. The mostly-qubit line is barely visible in transmission.`;
  }
  s.onInput(update);
  update();
}
