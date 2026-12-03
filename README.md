# Digital twin · Wallraff et al., Nature 431, 162 (2004)

A phone-first static page that expands the QUANT-400 poster on *Strong coupling of a single
photon to a superconducting qubit using circuit quantum electrodynamics* into derivations,
interactive model plots and a decoherence animation. Visitors reach it from the QR code on the poster.

No build step, no server code, no CDN: plain HTML, CSS and ES-module JavaScript.
KaTeX, the fonts and the QR library are vendored.

## Run locally

ES modules need an HTTP server (opening `index.html` from disk will not load them):

```powershell
cd twin
python -m http.server 8000
```

Then open <http://localhost:8000/> for the page and <http://localhost:8000/tests/physics.test.html>
for the must-pass physics tests (all rows must say PASS).

## Layout

```
index.html            the whole page; sections are static HTML
css/tokens.css        design tokens (poster variant C3), nothing else
css/site.css          layout + components
js/main.js            nav, collapse/expand, deep links, lazy widget init, 3D slot
js/plot.js            tiny SVG plotting helpers
js/ui.js              sliders, chips, readouts (shared by widgets)
js/physics/           constants.js (every number + source), cpb.js, jc.js, lindblad.js
js/widgets/           w1-timeline … w8-results, schematic.js (section 2 toggle)
assets/poster/        poster thumbnail for the poster map
assets/figures/       paper figure crops (credited on the page)
assets/fonts/         Bricolage Grotesque, DM Sans (OFL)
3d/                   EMPTY slot for the existing 3D model (see below)
tests/physics.test.html
tools/make-qr.html    one-off QR generator
vendor/               KaTeX 0.19.1, qrcode-generator 2.0.4
```

## Deep links

Every section and subsection has an id: `#s1`, `#s2`, `#s2-1`, `#s3`, `#fig-1`, `#s3-1` … `#s3-6`,
`#sweet-spot`, `#s4`, `#fig-2b`, `#fig-3`, `#fig-4ab`, `#fig-4c`, `#s4-band`, `#s4-qa`, and the widgets
`#w1` … `#w8`. Opening a URL with a hash scrolls there and expands it, e.g. `…/#s3-5`.

## Deploy (GitHub Pages)

1. Push this folder's contents to the root of `main` of `Santi-505/Twin`
   (`git push -u origin main`; the remote is already set).
2. Repository → Settings → Pages → Source: *Deploy from a branch*, Branch: `main`, folder `/ (root)`.
3. The site is served at `https://santi-505.github.io/Twin/`.

**Final URL:** <https://santi-505.github.io/Twin/>
(repository: <https://github.com/Santi-505/Twin>; the path `/Twin/` is case-sensitive)

> This URL must never move once the QR code is printed. Do not rename the repository or the
> account, and do not change the Pages source afterwards.

## QR code

Done: `assets/qr.svg` and `assets/qr.png` encode `https://santi-505.github.io/Twin/`
(version 4, 33 × 33 modules, ≈ 1.7 mm per module in a 70 mm box). To regenerate:

1. Serve the folder locally and open `tools/make-qr.html`.
2. Paste the final URL, press *Generate*, download `qr.svg` and `qr.png` (2000 px).
3. Save both into `assets/`, commit, and place the SVG in the poster's 70 × 70 mm QR box (Canva).

Settings: error correction level Q, quiet zone 4 modules, ink `#1F2F2C` on `#F3ECDD`.

## Adding the 3D model

The model is a single self-contained HTML file (Three.js). Drop it in as `3d/index.html`
(plus any files it loads, under `3d/`), commit and push. On load the page sends a `HEAD` request
for `3d/index.html`; if it exists, the card “Explore the chip in 3D” under Fig. 1 embeds it in a lazy
`<iframe>` (4:3 on phones, 16:9 above 700 px) and shows an “Open full screen” link. Otherwise a
placeholder (the poster's chip schematic, “3D model coming soon”) is shown.

Forward-compatible hook: tapping the letters a, b, c under Fig. 1 sends

```js
iframe.contentWindow.postMessage({ type: 'twin:focus', target: 'chip' | 'capacitor' | 'cpb' }, '*')
```

The model may listen for it; nothing happens if it does not.

## Content rules kept in the code

- Every number comes from `js/physics/constants.js`, with its source string; values computed from
  paper numbers are labelled *derived*, values not in the paper *assumed*.
- Every interactive plot carries a one-line model caption; paper figures carry the credit line
  “Reproduced from Wallraff et al., Nature 431, 162 (2004)”.
- Colours: teal = photon/resonator, red = qubit, ink = coupled/dressed quantities.

## Licences

KaTeX (MIT), qrcode-generator (MIT), Bricolage Grotesque and DM Sans (SIL OFL 1.1); licence texts
sit next to the vendored files (qrcode-generator: in the header of `qrcode.js`). Paper figures © the authors / Nature, reproduced with credit for a
course poster.
