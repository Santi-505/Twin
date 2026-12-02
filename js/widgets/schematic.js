// Section 2: "Atom in a cavity ↔ Circuit on a chip" toggle. Clones the two
// schematics drawn in the collapsed state and highlights corresponding parts.
import { el, segmented } from '../ui.js';

export function mount(root) {
  root.appendChild(el('h4', { text: 'Atom in a cavity ↔ Circuit on a chip' }));
  root.appendChild(el('p', { class: 'model', html: '<span class="tag">illustration</span> The poster’s two schematics, redrawn. Tap a pair to highlight the matching parts.' }));
  const row = el('div', { class: 'row' });
  root.appendChild(row);
  const view = segmented(row, [{ label: 'Atom in a cavity', value: 'atom' }, { label: 'Circuit on a chip', value: 'chip' }], { label: 'Which drawing', value: 'atom' });
  const fig = el('div', { class: 'schem' });
  root.appendChild(fig);
  const atom = document.getElementById('schem-atom').cloneNode(true);
  const chip = document.getElementById('schem-chip').cloneNode(true);
  atom.removeAttribute('id'); chip.removeAttribute('id');
  fig.append(atom, chip);
  chip.style.display = 'none';
  view.onChange((v) => { atom.style.display = v === 'atom' ? '' : 'none'; chip.style.display = v === 'chip' ? '' : 'none'; });

  const pairs = [
    { key: 'mirror', label: 'mirrors ↔ coupling capacitors', cls: '' },
    { key: 'atom', label: 'atom ↔ Cooper pair box', cls: 'qubit' },
    { key: 'mode', label: 'cavity mode ↔ resonator standing wave', cls: 'photon' },
  ];
  const box = el('div', { class: 'chips', role: 'group', 'aria-label': 'Highlight corresponding parts' });
  const btns = pairs.map((p) => {
    const b = el('button', { type: 'button', class: `chip ${p.cls ? 'btn ' + p.cls : ''}`, 'aria-pressed': 'false', text: p.label });
    b.addEventListener('click', () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      btns.forEach((x) => x.setAttribute('aria-pressed', 'false'));
      b.setAttribute('aria-pressed', String(on));
      if (on) fig.dataset.hl = p.key; else delete fig.dataset.hl;
    });
    box.appendChild(b);
    return b;
  });
  root.appendChild(box);
}
