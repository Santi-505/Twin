// W1 · Timeline (section 1). Horizontally scrollable cards with scroll-snap;
// tap a card to expand it in place. References link to a Google Scholar search
// for the title unless a DOI was verified (only the paper's own DOI is).
import { el } from '../ui.js';

const scholar = (title) => `https://scholar.google.com/scholar?q=${encodeURIComponent(title)}`;

export const MILESTONES = [
  { yr: '1963', who: 'Jaynes & Cummings', what: 'Model: one two-level atom ↔ one light mode',
    more: 'Jaynes and Cummings solved the model of a single two-level atom coupled to a single quantised mode of light and compared it with semiclassical radiation theory. Its Hamiltonian is the one written down in 3.4 for the Cooper pair box and the resonator.',
    refs: [{ cite: 'Proc. IEEE 51, 89 (1963)', url: scholar('Comparison of quantum and semiclassical radiation theories with application to the beam maser') }] },
  { yr: '1992', who: 'Thompson, Rempe & Kimble', what: 'Vacuum Rabi splitting, atom in an optical cavity',
    more: 'They observed the normal-mode (vacuum Rabi) splitting in the transmission of an optical cavity containing atoms. That splitting is the effect this paper reproduces on a chip (Fig. 4).',
    refs: [{ cite: 'Phys. Rev. Lett. 68, 1132 (1992)', url: scholar('Observation of normal-mode splitting for an atom in an optical cavity') }] },
  { yr: '1996', who: 'Brune et al. (Haroche)', what: 'Quantum Rabi oscillations, Rydberg atoms',
    more: 'Rydberg atoms crossing a superconducting microwave cavity showed quantum Rabi oscillations, a direct test of field quantisation in a cavity. This is atomic cavity QED at microwave frequencies, the closest atomic relative of circuit QED.',
    refs: [{ cite: 'Phys. Rev. Lett. 76, 1800 (1996)', url: scholar('Quantum Rabi oscillation: A direct test of field quantization in a cavity') }] },
  { yr: '1999', who: 'Nakamura, Pashkin & Tsai', what: 'Cooper pair box: first superconducting qubit',
    more: 'They controlled a superposition of two charge states of a Cooper pair box coherently in time. It is the first coherent control of a Cooper pair box, the “atom” used in this paper.',
    refs: [{ cite: 'Nature 398, 786 (1999)', url: scholar('Coherent control of macroscopic quantum states in a single-Cooper-pair box') }] },
  { yr: '2002', who: 'Vion et al.', what: 'Sweet-spot operation boosts coherence',
    more: 'Operating a superconducting circuit at a point where its transition frequency is insensitive to noise to first order gave much longer coherence. This paper works at the charge sweet spot for the same reason (see the sweet-spot box in section 3).',
    refs: [{ cite: 'Science 296, 886 (2002)', url: scholar('Manipulating the quantum state of an electrical circuit') }] },
  { yr: '2004', who: 'Blais et al.', what: 'Proposal: Cooper pair box in a resonator',
    more: 'Blais and co-authors proposed coupling a Cooper pair box to a superconducting transmission-line resonator as an architecture for quantum computation. It is the theory proposal this experiment implements (ref. 12 of the paper).',
    refs: [{ cite: 'Phys. Rev. A 69, 062320 (2004)', url: scholar('Cavity quantum electrodynamics for superconducting electrical circuits: an architecture for quantum computation') }] },
  { yr: '2004 ★', who: 'Wallraff et al. · this paper', what: 'One photon strongly coupled to one artificial atom', star: true,
    more: 'A single microwave photon and a Cooper pair box exchange energy faster than either loses it: the vacuum Rabi splitting 2g/2π ≈ 11.6 MHz is resolved. The rest of this page is about it.',
    refs: [{ cite: 'Nature 431, 162 (2004) · doi:10.1038/nature02851', url: 'https://doi.org/10.1038/nature02851' }] },
  { yr: '2005', who: 'Wallraff et al.', what: 'Dispersive qubit readout, near-unit visibility', after: true,
    more: 'The same group read out the qubit state through the resonator in the dispersive regime, with near-unit visibility. It turns the dispersive shift of 3.5 into a qubit readout.',
    refs: [{ cite: 'Phys. Rev. Lett. 95, 060501 (2005)', url: scholar('Approaching unit visibility for control of a superconducting qubit with dispersive readout') }] },
  { yr: '2007', who: 'Koch et al. · Majer et al.', what: 'Transmon; two qubits coupled via a cavity bus', after: true,
    more: 'Koch et al. showed that a larger E_J/E_C flattens the charge bands (the transmon), making the qubit nearly insensitive to charge noise; see W2. Majer et al. made two qubits talk through one resonator used as a bus.',
    refs: [
      { cite: 'Phys. Rev. A 76, 042319 (2007)', url: scholar('Charge-insensitive qubit design derived from the Cooper pair box') },
      { cite: 'Nature 449, 443 (2007)', url: scholar('Coupling superconducting qubits via a cavity bus') },
    ] },
  { yr: '2008', who: 'Fink et al.', what: '√n Jaynes–Cummings ladder observed', after: true,
    more: 'Fink et al. measured the √n spacing of the Jaynes–Cummings ladder in a circuit QED system, which shows that the field is quantised. It answers the classical-oscillator question in the section 4 Q&A.',
    refs: [{ cite: 'Nature 454, 315 (2008)', url: scholar('Climbing the Jaynes-Cummings ladder and observing its √n nonlinearity in a cavity QED system') }] },
  { yr: '2019', who: 'Arute et al. (Google)', what: '53 transmons beyond classical, read out dispersively', after: true,
    more: 'A programmable processor of 53 transmon qubits ran a sampling task the authors argued was beyond classical computers. Each transmon is read out dispersively through its own resonator.',
    refs: [{ cite: 'Nature 574, 505 (2019)', url: scholar('Quantum supremacy using a programmable superconducting processor') }] },
  { yr: '2024', who: 'Google Quantum AI', what: 'Willow: error correction below threshold', after: true,
    more: 'Surface-code memories on the Willow processor operated below the error-correction threshold (published in Nature 638, 920 (2025), online December 2024). Surface-code error correction below threshold runs on circuit-QED hardware.',
    refs: [{ cite: 'Nature 638, 920 (2025)', url: scholar('Quantum error correction below the surface code threshold') }] },
  { yr: '2025', who: 'Nobel Prize', what: 'Clarke, Devoret & Martinis: quantum circuits', after: true,
    more: 'The 2025 Nobel Prize in Physics went to Clarke, Devoret and Martinis for macroscopic quantum tunnelling and energy quantisation in an electric circuit. Those effects are what let a circuit act as an artificial atom.',
    refs: [{ cite: 'nobelprize.org, 2025 physics prize', url: 'https://www.nobelprize.org/prizes/physics/2025/summary/' }] },
];

export function mount(root) {
  root.appendChild(el('h4', { text: 'W1 · Timeline: 13 milestones' }));
  root.appendChild(el('p', { class: 'model', text: 'Swipe sideways; tap a card to read what was done and how it connects to this paper. Kraft cards: before 2004; teal: after.' }));
  const list = el('div', { class: 'tl', role: 'list', 'aria-label': 'Timeline of 13 milestones' });
  MILESTONES.forEach((m, i) => {
    const id = `tl-more-${i}`;
    const card = el('div', { class: `tl-card${m.after ? ' after' : ''}${m.star ? ' star' : ''}`, role: 'listitem' });
    const btn = el('button', { type: 'button', class: 'tl-toggle', 'aria-expanded': 'false', 'aria-controls': id }, [
      el('div', { class: 'yr', text: m.yr }), el('div', { class: 'who', text: m.who }), el('div', { class: 'what', text: m.what }),
    ]);
    const more = el('div', { class: 'tl-more', id, hidden: '' }, [el('p', { text: m.more })]);
    for (const r of m.refs) more.appendChild(el('div', {}, [el('a', { href: r.url, target: '_blank', rel: 'noopener', text: r.cite })]));
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      more.hidden = !open;
    });
    card.append(btn, more);
    list.appendChild(card);
  });
  root.appendChild(list);
  root.appendChild(el('p', { class: 'caption', text: 'Links open a Google Scholar search for each title; only the paper’s own DOI is linked directly.' }));
}
