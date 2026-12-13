# Digital twin · Wallraff et al., Nature 431, 162 (2004)

A phone-first static site for the QUANT-400 poster on *Strong coupling of a single photon to a
superconducting qubit using circuit quantum electrodynamics*. Visitors reach it from the QR code on
the poster and land on a start page with two buttons:

- **3D chip** (`3d/index.html`): the true-scale 3D model of the chip.
- **Poster clarifications** (`clarifications.html`): for each part of the poster, an animation or
  interactive model first, then a **Learn more** button with the derivation and likely questions.
  It does not repeat the poster's text or figures.

No build step, no server code, no CDN: plain HTML, CSS and ES-module JavaScript.
KaTeX, the fonts and the QR library are vendored.

## Run locally

ES modules need an HTTP server (opening `index.html` from disk will not load them):

```powershell
cd twin
python -m http.server 8000
```

Then open <http://localhost:8000/> for the start page and <http://localhost:8000/tests/physics.test.html>
for the must-pass physics tests (all rows must say PASS).

## Layout

```
index.html            start page: two buttons, 3D chip and Poster clarifications
clarifications.html   poster sections 1–4: animation first, "Learn more" below
css/tokens.css        design tokens (poster variant C3), nothing else
css/site.css          layout + components
js/main.js            nav, Learn more expanders, deep links, lazy widget start
js/plot.js            tiny SVG plotting helpers
js/ui.js              sliders, chips, readouts (shared by widgets)
js/physics/           constants.js (every number + source), cpb.js, jc.js, lindblad.js
js/widgets/           w2 (CPB levels), w3 (bands / sweet spot), w4 (Fig. 4), w5 (dispersive readout), schematic.js
assets/fonts/         Bricolage Grotesque, DM Sans (OFL)
3d/                   the 3D chip model + vendored Three.js r147 (see below)
tests/physics.test.html
tools/make-qr.html    one-off QR generator
vendor/               KaTeX 0.19.1, qrcode-generator 2.0.4
```

## Deep links

On `clarifications.html` every section and subsection has an id: `#s1`, `#s2`, `#s2-1`, `#s3`,
`#s3-1` … `#s3-6`, `#sweet-spot`, `#s4`, `#fig-2b`, `#fig-3`, `#fig-4ab`, `#fig-4c`, `#s4-band`,
`#s4-qa`, the widgets `#w1` … `#w8` and the derivations `#d1` … `#d7`. Opening a URL with a hash
scrolls there; a target inside “Learn more” (such as `#d5`) also opens it. Old links of the form
`…/Twin/#s3-5` on the start page redirect to `clarifications.html#s3-5`.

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

## The 3D model (`3d/`)

`3d/index.html` is the presenters' 3D chip model, copied on 6 December 2026 from the claude.ai
artifact “Circuit QED Chip 3D”. Three.js r147 is vendored in `3d/vendor/three/` (MIT), so it makes
no CDN or Google Fonts requests. It opens full screen from the **3D chip** button on the start page and has a “Start page” link
back. (The old embedded card under Fig. 1 was removed with the poster figures; the embedded mode
and the a/b/c `twin:focus` hook below are kept in the file but no longer used by the site.)

- **Embedded mode:** inside the iframe the model shows only the 3D stage and its view buttons (no
  side panel, no display toggles). Opened full screen it is the complete page.
- **Fig. 1 letters:** tapping a, b, c under Fig. 1 sends
  `{ type: 'twin:focus', target: 'chip' | 'capacitor' | 'cpb' }`; the model (same origin only)
  selects that part and flies to the Whole chip, Capacitor or Cooper pair box view.
- **Updating it:** if the artifact changes, copy its new HTML over `3d/index.html` and re-apply
  the changes listed in the comment at the top of that file (local script paths, no Google Fonts,
  the `.embed` CSS block, and the `twin:focus` listener).

If `3d/index.html` is removed, the card falls back to a placeholder (“3D model coming soon”).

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
