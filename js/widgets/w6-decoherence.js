// W6 · Decoherence animation (section 3.6, the flagship).
// One excitation sloshes between qubit and resonator while both leak.
import { makePlot } from '../plot.js';
import { el, slider, chips, readouts, button, segmented, header, onVisibility, reducedMotion } from '../ui.js';
import { PAPER, g as G, ASSUMED, radPerNs, fix } from '../physics/constants.js';
import { evolve } from '../physics/lindblad.js';

const TMAX = 1000; // ns

export function mount(root) {
  header(root, 'W6 · One photon, one qubit, two leaks',
    '<span class="tag">model</span> Lindblad master equation on |g,0⟩, |e,0⟩, |g,1⟩ (one excitation, exact in that basis), frame rotating at ω<sub>r</sub>, RK4 with 0.1 ns steps.');

  const P = { g: G.value, kappa: PAPER.kappa.value, gamma1: ASSUMED.gamma1.value, gammaPhi: ASSUMED.gammaPhi.value, Delta: 0 };
  const presetNote = el('p', { class: 'caption' });
  const NOTE_PAPER = '<span class="tag assumed">assumed</span> split of γ into γ<sub>1</sub> and γ<sub>φ</sub> assumed; the paper reports only γ/2π = 0.7 MHz.';

  const ch = chips(root, [
    { label: 'This paper', onClick: () => preset('paper') },
    { label: 'Weak coupling', onClick: () => preset('weak') },
    { label: 'Detuned', onClick: () => preset('detuned') },
    { label: 'No losses', onClick: () => preset('lossless') },
  ], { label: 'W6 presets' });
  root.appendChild(presetNote);

  // Vessels
  const vessel = (cls, name, small) => {
    const fill = el('div', { class: 'fill' });
    const val = el('span', { class: 'val', text: '' });
    const v = el('div', { class: `vessel ${cls}${small ? ' small' : ''}` }, [el('div', { class: 'tank' }, [fill]), el('span', { html: name }), val]);
    return { v, fill, val };
  };
  const vq = vessel('qubit', 'qubit P<sub>e</sub>'), vr = vessel('photon', 'resonator P<sub>1</sub>'), vl = vessel('lost', 'lost P<sub>g0</sub>', true);
  const vbox = el('div', { class: 'vessels', role: 'img', 'aria-label': 'Fill levels: qubit excited population, one-photon population, and population lost to the environment' }, [vq.v, vr.v, vl.v]);
  root.appendChild(vbox);

  // Time traces
  const plotBox = el('div');
  root.appendChild(plotBox);
  const p = makePlot(plotBox, {
    width: 360, height: 200, x: [0, TMAX], y: [0, 1], xlabel: 'time t (ns)', ylabel: 'population',
    aria: 'Time traces of the qubit excited-state population P_e (red), the one-photon population P_1 (teal) and their sum (ink) from 0 to 1000 ns, with a moving cursor.',
  });
  const lSum = p.path('l-ink thin'), lE = p.path('l-qubit'), l1 = p.path('l-photon');
  const cursor = p.vline(0, 'l-muted dash');
  root.appendChild(el('div', { class: 'legend' }, [
    el('span', {}, [el('i', { class: 'qubit' }), 'P_e (qubit)']),
    el('span', {}, [el('i', { class: 'photon' }), 'P_1 (photon)']),
    el('span', {}, [el('i', { class: 'ink' }), 'P_e + P_1']),
  ]));

  // Transport
  const row = el('div', { class: 'row' });
  root.appendChild(row);
  const playBtn = button(row, 'Play', () => toggle(), 'primary');
  playBtn.setAttribute('aria-label', 'Play or pause the animation');
  const speedSel = el('select', { 'aria-label': 'Animation speed', class: 'chip' });
  for (const s of [25, 50, 100, 200, 500]) speedSel.appendChild(el('option', { value: s, text: `${s} ns per s` }));
  speedSel.value = '100';
  row.appendChild(speedSel);
  const scrub = slider(root, { label: 'time', min: 0, max: TMAX, step: 0.5, value: 0, unit: 'ns', fmt: (v) => v.toFixed(0) });

  // Parameters
  const sg = slider(root, { label: 'g/2π (coupling)', min: 0, max: 15, step: 0.1, value: P.g, unit: 'MHz', fmt: (v) => v.toFixed(1) });
  const sk = slider(root, { label: 'κ/2π (photon loss)', min: 0, max: 10, step: 0.05, value: P.kappa, unit: 'MHz', fmt: (v) => v.toFixed(2), cls: 'photon' });
  const s1 = slider(root, { label: 'γ<sub>1</sub>/2π (qubit relaxation)', min: 0, max: 10, step: 0.05, value: P.gamma1, unit: 'MHz', fmt: (v) => v.toFixed(2), cls: 'qubit' });
  const sp = slider(root, { label: 'γ<sub>φ</sub>/2π (qubit dephasing)', min: 0, max: 10, step: 0.05, value: P.gammaPhi, unit: 'MHz', fmt: (v) => v.toFixed(2), cls: 'qubit' });
  const sd = slider(root, { label: 'Δ/2π (qubit − cavity)', min: -30, max: 30, step: 0.1, value: 0, unit: 'MHz', fmt: (v) => v.toFixed(1).replace('-', '−'), cls: 'qubit' });
  const startSeg = segmented(el('div'), [{ label: 'start: qubit excited', value: 'qubit' }, { label: 'start: one photon', value: 'photon' }], { label: 'Initial state' });
  const startRow = el('div', { class: 'row' }, [startSeg.box]);
  root.appendChild(startRow);

  const ro = readouts(root, [
    { key: 'rabi', label: 'vacuum Rabi period 1/(2g/2π)' },
    { key: 'tk', label: 'photon lifetime 1/κ' },
    { key: 'tg', label: 'qubit coherence time 1/γ' },
    { key: 'gk', label: 'g/κ' },
    { key: 'gg', label: 'g/γ' },
    { key: 'gam', label: 'γ/2π = γ<sub>1</sub>/2 + γ<sub>φ</sub>' },
  ]);
  const resetRow = el('div', { class: 'row' });
  root.appendChild(resetRow);
  button(resetRow, 'Reset', () => preset('paper'));

  let traj = null, tNow = 0, playing = false, visible = false, lastTs = 0, raf = 0;

  function readParams() {
    P.g = sg.get(); P.kappa = sk.get(); P.gamma1 = s1.get(); P.gammaPhi = sp.get(); P.Delta = sd.get();
  }
  function recompute() {
    readParams();
    traj = evolve({ Delta: radPerNs(P.Delta), g: radPerNs(P.g), kappa: radPerNs(P.kappa), gamma1: radPerNs(P.gamma1), gammaPhi: radPerNs(P.gammaPhi) },
      { start: startSeg.get(), tmax: TMAX, dt: 0.1, sampleDt: 0.5 });
    const sum = new Float64Array(traj.t.length);
    for (let i = 0; i < sum.length; i++) sum[i] = traj.Pe[i] + traj.P1[i];
    p.setLine(lE, traj.t, traj.Pe); p.setLine(l1, traj.t, traj.P1); p.setLine(lSum, traj.t, sum);
    const gam = P.gamma1 / 2 + P.gammaPhi;
    ro.set('rabi', P.g > 0 ? `${fix(1e3 / (2 * P.g), 1)} ns` : '∞');
    ro.set('tk', P.kappa > 0 ? `${fix(1e3 / (2 * Math.PI * P.kappa), 0)} ns` : '∞');
    ro.set('tg', gam > 0 ? `${fix(1e3 / (2 * Math.PI * gam), 0)} ns` : '∞');
    ro.set('gk', P.kappa > 0 ? fix(P.g / P.kappa, 1) : '∞');
    ro.set('gg', gam > 0 ? fix(P.g / gam, 1) : '∞');
    ro.set('gam', `${fix(gam, 2)} MHz`);
    draw();
  }
  function draw() {
    if (!traj) return;
    const i = Math.min(traj.t.length - 1, Math.round(tNow / 0.5));
    const pe = traj.Pe[i], p1 = traj.P1[i], pl = traj.Pg0[i];
    vq.fill.style.height = `${(pe * 100).toFixed(1)}%`; vq.val.textContent = pe.toFixed(2);
    vr.fill.style.height = `${(p1 * 100).toFixed(1)}%`; vr.val.textContent = p1.toFixed(2);
    vl.fill.style.height = `${(pl * 100).toFixed(1)}%`; vl.val.textContent = pl.toFixed(2);
    cursor.set(tNow);
    scrub.set(tNow);
  }
  function frame(ts) {
    raf = 0;
    if (!playing || !visible) return;
    const dt = lastTs ? (ts - lastTs) / 1000 : 0;
    lastTs = ts;
    tNow += dt * parseFloat(speedSel.value);
    if (tNow >= TMAX) { tNow = TMAX; setPlaying(false); }
    draw();
    if (playing) raf = requestAnimationFrame(frame);
  }
  function setPlaying(on) {
    playing = on;
    playBtn.textContent = on ? 'Pause' : 'Play';
    lastTs = 0;
    if (on && visible && !raf) raf = requestAnimationFrame(frame);
  }
  function toggle() {
    if (!playing && tNow >= TMAX) tNow = 0;
    setPlaying(!playing);
  }

  function preset(name) {
    const base = { g: G.value, kappa: PAPER.kappa.value, gamma1: ASSUMED.gamma1.value, gammaPhi: ASSUMED.gammaPhi.value, Delta: 0 };
    let note = NOTE_PAPER;
    if (name === 'weak') { base.g = 0.3; note = '<span class="tag">illustration</span> g/2π = 0.3 MHz is illustrative (below κ and γ); other rates as in the paper preset. ' + NOTE_PAPER; }
    if (name === 'detuned') { base.Delta = 4 * base.g; note = 'Δ = 4g: the qubit is detuned by 23.2 MHz, so the exchange is fast but incomplete. ' + NOTE_PAPER; }
    if (name === 'lossless') { base.kappa = 0; base.gamma1 = 0; base.gammaPhi = 0; note = 'No losses: P<sub>e</sub>(t) = cos²(gt), period π/g = 86.2 ns for g/2π = 5.8 MHz.'; }
    sg.set(base.g); sk.set(base.kappa); s1.set(base.gamma1); sp.set(base.gammaPhi); sd.set(base.Delta);
    presetNote.innerHTML = note;
    ch.press(['paper', 'weak', 'detuned', 'lossless'].indexOf(name));
    tNow = reducedMotion() ? TMAX : 0;
    recompute();
    if (!reducedMotion()) setPlaying(true);
  }

  for (const s of [sg, sk, s1, sp, sd]) s.onInput(() => { ch.clear(); presetNote.innerHTML = 'Custom parameters.'; recompute(); });
  startSeg.onChange(() => { tNow = reducedMotion() ? TMAX : 0; recompute(); });
  scrub.onInput(() => { setPlaying(false); tNow = scrub.get(); draw(); });

  onVisibility(root, (v) => {
    visible = v;
    if (v && playing && !raf) { lastTs = 0; raf = requestAnimationFrame(frame); }
  });

  // initial state
  sg.set(P.g);
  presetNote.innerHTML = NOTE_PAPER;
  ch.press(0);
  if (reducedMotion()) { tNow = TMAX; recompute(); }
  else { tNow = 0; recompute(); setPlaying(true); }
  return { preset };
}
