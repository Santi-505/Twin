// W4 · Jaynes–Cummings spectrum explorer (section 3.5).
import { makePlot } from '../plot.js';
import { el, slider, readouts, button, header } from '../ui.js';
import { PAPER, g as G, fix } from '../physics/constants.js';
import { dressedPair, t2, lorentz2, findPeaks } from '../physics/jc.js';

export function mount(root) {
  const g = G.value, kappa = PAPER.kappa.value, gamma = PAPER.gamma.value;
  header(root, 'W4 · Jaynes–Cummings spectrum explorer',
    '<span class="tag">model</span> Linear response, qubit in its ground state; reproduces the paper’s Fig. 4 line shapes with the paper’s g, κ, γ (g/2π = 5.8 MHz <span class="tag derived">derived</span>, κ/2π = 0.8 MHz, γ/2π = 0.7 MHz).');

  const sd = slider(root, { label: 'Δ/2π = (ω<sub>a</sub> − ω<sub>r</sub>)/2π', min: -60, max: 60, step: 0.2, value: 0, unit: 'MHz', fmt: (v) => v.toFixed(1).replace('-', '−'), cls: 'qubit' });

  const grid = el('div', { class: 'two-col' });
  root.appendChild(grid);
  const boxA = el('div'), boxB = el('div');
  grid.append(boxA, boxB);

  // Plot A: dressed levels vs Δ
  const A = makePlot(boxA, {
    width: 340, height: 230, x: [-60, 60], y: [-70, 70], title: 'A · first excited doublet',
    xlabel: 'Δ/2π (MHz)', ylabel: '(ω − ω_r)/2π (MHz)',
    aria: 'Dressed energies of the first excited doublet versus qubit-cavity detuning: bare cavity flat at zero (teal dashed), bare qubit along the diagonal (red dashed), dressed branches (ink) with a minimum gap 2g at zero detuning.',
  });
  A.fn(() => 0, 'l-photon dash thin', 2);
  A.fn((D) => D, 'l-qubit dash thin', 2);
  A.fn((D) => dressedPair(D, g)[0], 'l-ink', 200);
  A.fn((D) => dressedPair(D, g)[1], 'l-ink', 200);
  // minimum gap label at Δ = 0
  const gapLine = A.vline(0, 'l-muted thin');
  gapLine.setAttribute('y1', A.sy(g)); gapLine.setAttribute('y2', A.sy(-g));
  A.dtext(2, 13, '2g = 11.6 MHz', 't-ink', 'start');
  A.dtext(-58, 4, 'cavity', 't-photon');
  A.dtext(-58, -50, 'qubit', 't-qubit');
  const curA = A.vline(0, 'l-qubit dot thin');
  const mA1 = A.marker(0, 0, 'f-ink', 4), mA2 = A.marker(0, 0, 'f-ink', 4);

  // Plot B: transmission
  const B = makePlot(boxB, {
    width: 340, height: 230, x: [-20, 20], y: [0, 0.16], title: 'B · transmission |t(ω)|²',
    xlabel: '(ω − ω_r)/2π (MHz)', ylabel: '|t|² (bare cavity peak = 1)',
    aria: 'Transmission |t|² versus probe detuning from the cavity, normalised so the bare cavity peaks at 1. The bare cavity is dashed teal; the coupled system (ink) shows two vacuum Rabi peaks at zero detuning.',
  });
  const bare = B.fn((x) => lorentz2(x, 0, kappa), 'l-photon dash thin', 400);
  const curve = B.path('l-ink');
  root.appendChild(el('div', { class: 'legend' }, [
    el('span', {}, [el('i', { class: 'photon dash' }), 'bare cavity (g = 0)']),
    el('span', {}, [el('i', { class: 'qubit dash' }), 'bare qubit']),
    el('span', {}, [el('i', { class: 'ink' }), 'dressed / coupled']),
  ]));

  const ro = readouts(root, [
    { key: 'pk', label: 'peak positions' },
    { key: 'w', label: 'full width at half max' },
    { key: 'h', label: 'peak heights' },
    { key: 'split', label: 'dressed splitting ω₊ − ω₋' },
  ]);
  const r2 = el('div', { class: 'row' }); root.appendChild(r2);
  button(r2, 'Reset (Δ = 0)', () => { sd.set(0); update(); });

  const N = 1601, xs = new Float64Array(N), ys = new Float64Array(N);
  function update() {
    const D = sd.get();
    curA.set(D);
    const [lo, hi] = dressedPair(D, g);
    mA1.set(D, lo); mA2.set(D, hi);
    let ymax = 0;
    for (let i = 0; i < N; i++) { xs[i] = -20 + 40 * i / (N - 1); ys[i] = t2(xs[i], D, g, kappa, gamma); ymax = Math.max(ymax, ys[i]); }
    const top = Math.max(0.16, Math.min(1.1, ymax * 1.15));
    B.setDomain(null, [0, top]);
    bare.redraw();
    B.setLine(curve, xs, ys);
    const pk = findPeaks(Array.from(xs), Array.from(ys), 0.02);
    ro.set('pk', pk.map((p) => `${p.x >= 0 ? '+' : '−'}${Math.abs(p.x).toFixed(2)}`).join(', ') + ' MHz');
    // FWHM of the tallest peak
    if (pk.length) {
      const tall = pk.reduce((a, b) => (b.y > a.y ? b : a));
      const half = tall.y / 2;
      let i = Math.round((tall.x + 20) / 40 * (N - 1));
      let l = i, r = i;
      while (l > 0 && ys[l] > half) l--;
      while (r < N - 1 && ys[r] > half) r++;
      const interp = (a, b) => xs[a] + (half - ys[a]) * (xs[b] - xs[a]) / (ys[b] - ys[a]);
      const width = interp(r - 1, r) - interp(l + 1, l);
      ro.set('w', `${width.toFixed(2)} MHz (κ/2 + γ = 1.10 at Δ = 0)`);
      ro.set('h', pk.map((p) => p.y.toFixed(3)).join(', '));
    }
    ro.set('split', `${(hi - lo).toFixed(2)} MHz`);
  }
  sd.onInput(update);
  update();
}
