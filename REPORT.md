# REPORT · Digital twin of the Wallraff 2004 poster

Built 2 December 2026. Folder: `twin/` (local git repository, branch `main`, nothing pushed).

## 1. Summary

1. The page works end to end on phone and desktop widths: header, poster map with tap targets, sticky 1–4 nav, collapsed poster text for every block, “Go deeper” expansions, deep links (`#s3-5`, `#w6`, …).
2. All eight widgets are built (W6, W4, W3 bands + noise, W8 for Figs. 2b/3d/4ab/4c, W5, W2, W1, W7) plus the section-2 schematic toggle; they load only when their block is first expanded.
3. Derivations D1–D7 are written out in full with KaTeX, plus “What to say if asked” boxes in every expanded block, including the three required Section 4 questions.
4. All 28 checks on `tests/physics.test.html` pass (the 11 required ones plus 17 extra checks of section 7/9 values).
5. **Live:** <https://santi-505.github.io/Twin/> (GitHub Pages from `main`, deployed 3 December 2026). `assets/qr.svg` and `assets/qr.png` encode exactly this URL (checked by decoding, see 6). On the live site: 28/28 tests pass, no requests leave the site, and deep links (`#s3-6`, `#fig-4c`, `#s2-1`) open their block and land under the sticky bar. The lowercase path `/twin/` returns 404, so the capital T matters.

## 2. Milestones

| # | Milestone | Status | Commit |
|---|---|---|---|
| 1 | Shell and tokens | done | `bc3da56` (index.html itself landed in `d7f61e7`, see 5) |
| 2 | Constants and physics core with tests | done | `8cf26d2` |
| 3 | W6 vacuum Rabi / decoherence animation | done | `c42e645` |
| 4 | W4 transmission spectrum | done | `325c9f1` |
| 5 | W3 sweet spot | done | `5d17009` |
| 6 | W8 results models (+ figure crops) | done | `ff6d77c` |
| 7 | Section text, D1–D7, Q&A, timeline | done | `d7f61e7` |
| 8 | W5, W2, W1, W7 | done | `966dfa9` |
| 9 | Polish: a11y fixes, QR tool, README, REPORT | partial (no Lighthouse, see 6) | `618bc3d`, `fdd7a89` |
| – | QR for the final URL; deploy | done | `ce7f208` |
| – | Fix: deep-link scroll on first load (found on the live site) | done | `712413c` |

## 3. Test results (`tests/physics.test.html`, Chromium, all PASS)

| # | Test | Expected | Computed | Tol. |
|---|---|---|---|---|
| 1 | Resonant vacuum Rabi oscillation, P_e = cos²(gt), period π/g | 86.2 ns | 86.207 ns (max \|P_e − cos²\| = 2e-11) | 0.5 % |
| 2 | Lindblad integrator conserves Tr ρ over 2 µs | 1 | max \|Tr ρ − 1\| = 5.6e-15 | 1e-9 |
| 3 | Empty-cavity photon decay at t = 1/κ | e⁻¹ = 0.3679 | 0.3679 at 198.9 ns | 1 % |
| 4 | W4 on resonance: two peaks at ±g/2π | ±5.8 MHz | ±5.823 MHz | 0.05 MHz |
| 5 | W4 peak FWHM | 1.10 MHz | 1.100 MHz | 0.05 MHz |
| 6 | W4 peak height (bare cavity = 1) | 0.134 | 0.1341 | 2 % |
| 7 | W4 at Δ/2π = 200 MHz: one peak at −g²/Δ | −0.1682 MHz | −0.1681 MHz | 2 % |
| 8 | W2 CPB transitions at sweet spot | E₀₁ 6.01, E₁₂ 38.9 GHz | 6.012, 38.91 GHz | 1 % |
| 9 | Thermal photon number, 6.044 GHz, 100 mK | 0.058 | 0.0582 | 2 % |
| 10 | Dispersive phase limit | ±90° | ±89.99° | sign + limit |
| 11 | n_crit = Δ²/4g² for the W5 preset (Δ/2π = 100 MHz) | 74.32 | 74.32 | 1 % |
| 12 | Flux bias of the W3 preset Φ_b | 0.227 | 0.2274 | 1 % |
| 13 | (4E_C)²/(2E_J) | 35.8 GHz | 35.79 GHz | 1 % |
| 14 | Shift for δn_g = 0.01 at n_g = 1 | 3.6 MHz | 3.579 MHz | 2 % |
| 15 | Slope at n_g = 0.75 | 13.6 GHz | 13.57 GHz | 1 % |
| 16 | Q = ω_r/κ | ≈ 7,600 | 7555 | 1 % |
| 17 | 1/κ | 199 ns | 198.9 ns | 1 % |
| 18 | C_g/C_Σ | 0.024 | 0.0240 | 2 % |
| 19 | Resonator C from V_rms | 2 pF | 2.00 pF | 2 % |
| 20 | E_rms ≈ V_rms/5 µm | 0.2 V/m | 0.200 V/m | 1 % |
| 21 | g/ω_r | 9.6e-4 | 9.60e-4 | 1 % |
| 22 | κ/2 + γ | 1.1 MHz | 1.100 MHz | 1 % |
| 23 | Splitting / linewidth | 10.5 | 10.55 | 1 % |
| 24 | g/κ, g/γ | 7.3, 8.3 | 7.25, 8.29 | 1 % |
| 25 | 1/ν_Rabi | 86 ns | 86.21 ns | 1 % |
| 26 | 8E_C | 42 GHz | 41.60 GHz | 1 % |
| 27 | ħω_r/k_B | 0.29 K | 0.290 K | 1 % |
| 28 | ν_a(n_g = 1, Φ_b = 0.227) | 6.044 GHz | 6.0440 GHz | 0.1 % |

## Redesign (6 December 2026, presenters' request)

The single long page was split up because it repeated too much of the poster:

- **Start page** (`index.html`): title, citation, presenters and two buttons, **3D chip** and **Poster clarifications**. The interactive poster map is gone.
- **Poster clarifications** (`clarifications.html`): sections 1–4 keep the poster's numbering. Each block shows its animation or model first and puts the derivation and Q&A behind **Learn more**. Blocks 3.1, 3.3 and 3.4 have no animation, so they show one line and Learn more. The poster's own text, the paper figure images (Figs. 1–4) and the poster map are removed; Section 4's models now say “compare with Fig. X on the poster”. The results-band correction is kept as a “Clarification: how many line widths?” box.
- **3D chip:** opens full screen with a “Start page” link back. It is no longer embedded under Fig. 1.
- Widgets on the page start when scrolled near (IntersectionObserver), so the page still loads fast.
- Reading of the request: “a slider underneath, like the learn more” was taken to mean a **Learn more** expander, not a range slider.

**Second pass (presenters' review notes):**
- W2 (Cooper pair box levels) moved from 2.1 to 3.1. It now shows only poster quantities (E<sub>J</sub>/E<sub>C</sub>, E01, E12); its three presets are explained in words (qubit on resonance, largest E<sub>J</sub> of the chip at Φ<sub>b</sub> = 0, transmon).
- W3 bands: a live explanation under the plot. At Φ<sub>b</sub> = 0.5, E<sub>J</sub> = 0, so the n = 0 and n = 2 parabolas cross with no gap.
- Sweet spot: the histogram is replaced by a zoom on ν<sub>a</sub>(n<sub>g</sub>). A band of width ±δn<sub>g</sub> maps to a band in frequency (3.6 MHz at n<sub>g</sub> = 1, about 137 MHz at n<sub>g</sub> = 0.75 for δn<sub>g</sub> = 0.01).
- W6: only the sliders g, κ, γ remain; the presets are This paper, Weak coupling and No losses. The split γ<sub>1</sub> = γ, γ<sub>φ</sub> = γ/2 is assumed and labelled.
- New W9 in 3.6: the Bloch sphere with relaxation and dephasing. The presets all have γ/2π = 0.7 MHz: the paper's assumed split, only relaxation, only dephasing. The precession at 10 MHz is illustrative.
- Results: the W8 models for Figs. 2b, 3d and 4a,b are removed, and W4 (spectrum explorer) moved here from 3.5 next to Fig. 4a,b. 3.5 now shows W5 (dispersive readout) first. Fig. 4c is a plot with an n<sub>g</sub> slider and photon/qubit mix readouts, and no |t|² map.

**Clean-up (13 December 2026):**
- 3D chip: the camera can no longer be dragged or zoomed (views come from the buttons or by tapping a part), and the Physics tab is removed. It is lighter: render resolution capped at 1.25×, antialiasing only on low-DPI screens, a standing-wave mesh of 600 points instead of 1,600, and labels re-placed only when the view changes. Not measured: the in-app browser was in the background, so its frame rate was throttled.
- Clarifications: the timeline (section 1), 3.6 (decay rates: W6, the Bloch sphere W9, D7 and the regime map W7) and every “What to say if asked” box are removed, together with the results Q&A block. Their widget files are deleted.
- W4 is now one widget for Fig. 4: an n<sub>g</sub> slider drives a Fig. 4c-style avoided crossing (left) and the transmission (right, Fig. 4a, b axes). The separate Fig. 4c block is merged into it.

**3D restyle (13 December 2026):** the 3D page now uses the twin's tokens and fonts (`../css/tokens.css`): kraft background, cream panels with an ink border and a red offset shadow, Bricolage/DM Sans, and the poster's eyebrow and title. In the scene the Cooper pair box is red (qubit) instead of the paper's false-colour blue, and the standing wave and field arrows are teal (photon).

Earlier sections of this report describe the first build; where they mention the poster map, figure crops or the collapsed poster text, those parts no longer exist.

## 4. Decisions (choices the spec left open)

- **Paper source.** `Wallraf_QED.pdf` was not supplied; `Papers/CavityQED.pdf` in the course folder is the arXiv version (cond-mat/0407325v1). I checked the section-9 numbers against its text and cropped the figures from it. The crops carry the required credit line plus a note that the panels are labelled A–D there (Nature: a–d).
- **Poster file.** The poster supplied is “Wallraff 2004 Poster — v4 (green).pdf”, not `Wallraff2004_poster_C3_A0.pdf`. Its sampled colours match the spec's C3 tokens to within 1–2 RGB units (#E3D7BF vs #E4D8C0, #006F7A vs #00707A …), so I used the spec's tokens.
- **Plotting:** hand-written SVG (`js/plot.js`), no uPlot. Heat maps (Fig. 3d, optional Fig. 4c map) are drawn on a canvas and embedded as an SVG image under SVG axes. Their colours are interpolated between existing tokens (panel ↔ teal/ink), so no new hues.
- **Extra modules:** `js/ui.js` (sliders/chips/readouts shared by widgets) and `js/widgets/schematic.js` (section-2 toggle), both outside the listed layout.
- **W3 bands:** the two-level levels are drawn as mean ± E_a/2 about the mean of the two charge energies, so the dashed charge parabolas E_C(n − n_g)² stay parabolas. The caption says so.
- **W3 default flux** Φ_b = 0.2274 (E_J = ν_r), computed, not typed.
- **W8 Fig. 4b axis:** y runs 0–0.16, not the paper's 0–0.1, because the linear-response peaks are 0.134 high; the bare cavity runs off the top as in the paper.
- **W8 Fig. 4a,b thermal model:** each manifold n ≥ 1 carries total weight P(n), split equally over its four lines; each line's height uses the vacuum-peak height. Labelled “qualitative”.
- **W8 Fig. 3d crosshair** starts at (n_g, Φ_b) = (0.75, 0.35).
- **“W8 preset” for n_crit (test 11)** read as the dispersive-readout widget's default, Δ/2π = 100 MHz (W5 is where n_crit is shown). The value is stored in `constants.js` as a UI preset, not a paper value.
- **Section ids.** `#s1`, `#s2` open their first block; `#s3`, `#s4` only scroll. I added `#s4-band` and `#s4-qa`. The section-4 Q&A has its own collapsible block after the teal band.
- **Collapsed state of section 1** shows the 13 poster cards as a compact swipe row; expanding replaces it with W1.
- **2.1 and 3.2 drawings** from the poster are not redrawn in the collapsed state; W2 and W3 replace them in the expanded state. Only the two section-2 schematics were redrawn, as the spec asks.
- **Timeline references** link to Google Scholar searches of the titles (titles written from memory, see 6). The 2004 card links the paper's DOI. The Nobel card links to `nobelprize.org/prizes/physics/2025/summary/`.
- **Q&A boxes for 3.4, 3.5, 3.6, 2.1, 3.3 and section 1** had no content in the spec. I wrote two questions each using only facts from the spec or the paper.

## 5. Deviations from the spec

- **Order of work:** the physics core and tests were written before `index.html`, and the page text went in one pass. So the shell commit holds CSS/vendor/nav JS, and `index.html` arrived with the “text” commit. Each milestone still has its own commit.
- **Linewidth correction carried in:** the band says “≈ 10 line widths apart (each peak ≈ κ/2 + γ ≈ 1.1 MHz wide)”. The note under it reads “corrected from the printed poster; see D5 and D7”, without quoting the old number. 0.75 MHz appears nowhere on the page.
- **3D model added (6 December 2026):** `3d/index.html` is a copy of the claude.ai artifact “Circuit QED Chip 3D”, with Three.js r147 vendored in `3d/vendor/three/`, the Google Fonts link removed, an embedded mode (stage and view buttons only inside the iframe) and a `twin:focus` listener so the a/b/c letters under Fig. 1 fly to the chip, the input capacitor and the Cooper pair box. Tested in the in-app Chromium browser at 375 px: it embeds, makes no outside requests, logs no errors, and the letters work. Its text (part descriptions, physics panel) is the artifact author's and was not re-checked against section 9 of the spec.
- **Deep-link scroll on load:** on the live site a smooth scroll started before fonts and maths had laid out, and stopped far from the target. Deep links on first load now scroll instantly and re-align after `load` and `document.fonts.ready`, unless the reader has already scrolled. Clicks inside the page still scroll smoothly.
- **3D HEAD check and the console** (now moot, since the model exists): with `3d/index.html` missing, the page shows the placeholder and throws no script errors. Chrome still prints one network line, “Failed to load resource: 404”, for the HEAD request; browsers cannot suppress it. If that matters, replace the HEAD check by a flag in `main.js`.
- **Poster-map header strips** (the thin “1 · 2 · 3 · 4” title bars) are under 44 px tall at phone width. The subsection and figure targets around them are large. I left them, because enlarging them would overlap the subsection targets.

## 6. Unverified items

- Not tested: iOS Safari on a real device, WebKit via Playwright, and Firefox. Playwright is not installed here, and I did not download it. Only the Chromium-based in-app browser was used.
- Lighthouse was not run (not available offline here). Measured instead: uncompressed first-load payload ≈ 620 kB plus the KaTeX font files actually used. Widget JS and figures (≈ 550 kB) load lazily. There are no external requests.
- `prefers-reduced-motion`: implemented (W6 opens on the final state with a Play button, no autoplay, no smooth scrolling) but not checked under emulation.
- 44 × 44 px targets were checked by script at 360 px. Remaining exceptions: the poster-map header strips (see 5).
- Timeline reference titles were written from memory and link to Scholar searches, not checked DOIs. The Nobel URL was not opened.
- Two explanatory sentences of my own deserve a presenter's check. In the sweet-spot box: “at n_g = 1 both qubit states carry the same average charge”, which explains why an electrometer is blind. In the section-1 Q&A: what was new in 2004.
- QR: the PNG decodes to exactly `https://santi-505.github.io/Twin/` with OpenCV when scaled to 400 px and 120 px. OpenCV's detector fails on the full 2000 px image, a known limit of that detector, not of the code. Scanning the printed code from 1.5 m with a phone is untested.

## 7. Questions for the presenters

1. **Final URL (decided):** `https://santi-505.github.io/Twin/` (QR version 4, 33 × 33 modules, about 1.7 mm per module in a 70 mm box). Create the repository `Santi-505/Twin`, push, and enable Pages; never rename it afterwards.
2. **Names:** replace `Losel [SURNAME]` and `[PARTNER NAME]` (top of `index.html`) — kept as placeholders on purpose.
3. **Poster correction:** the printed results band still says “~15 line widths … (κ + γ)/2”. Fix it on the poster to match the twin (≈ 10 line widths, each peak ≈ κ/2 + γ ≈ 1.1 MHz)?
4. **Poster file name / variant:** the spec says C3 (`…_C3_A0.pdf`), the file is “v4 (green)”. Confirm it is the one being printed.
5. **Figure source:** is it acceptable to show figure crops from the arXiv version (panel letters A–D) with the Nature credit line, or do you want crops from the Nature PDF?

## 8. How to run and deploy

Run locally:

```powershell
cd twin
python -m http.server 8000
```

Page: <http://localhost:8000/> · tests: <http://localhost:8000/tests/physics.test.html>

Deploy to GitHub Pages (the remote `origin` is already set to `https://github.com/Santi-505/Twin.git`):

```powershell
cd twin
git push -u origin main
```

Then go to Settings → Pages → *Deploy from a branch* → `main` / `(root)`. The site will be at `https://santi-505.github.io/Twin/`.

QR code: done (`assets/qr.svg`, `assets/qr.png`). To regenerate, open `http://localhost:8000/tools/make-qr.html`.

3D model: already in `twin/3d/`. To update it, see “The 3D model” in `README.md`.

## Removal of 2.1 (13 December 2026)

- Section 2.1 "Why solid state? Anharmonicity" was deleted at the presenters' request: they judged its claim not true. Section 2 now holds only the schematic toggle. The W2 preset note no longer points to 2.1, and the deep-link list in README.md now matches the ids on the page.

## 3D view tabs show their explanation (13 December 2026)

- Clicking a view tab (or keys 1–6) now shows that view's caption over the model and opens the matching part's card (Whole chip → overview, Input line → input line and pad, Capacitor → C_in, Meander → resonator, Cooper pair box → island, Junction → junctions), without a click on the model. Tapping the model hides the caption. On phones the page does not jump to the card.

## No text over the 3D model; start page wording (13 December 2026)

- The caption box and the hover name tag over the 3D model are gone. The explanation is only in the card beside the model, which a view tab (and each Tour step) fills in.
- Start page: presenters "Losel Matos and Eric Rodriguez Squires"; the eyebrow is "QUANT-400 · EPFL" (no "Paper poster: digital twin").
