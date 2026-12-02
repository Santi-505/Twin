// Every number shown on the page, with its source (spec section 9).
// "Paper" = Wallraff et al., Nature 431, 162 (2004). Checked against the arXiv
// version of the paper (cond-mat/0407325) supplied as Papers/CavityQED.pdf.
// "Derived" values are computed below from paper values and must be labelled
// "derived" wherever they are shown. Frequencies are f/2π unless noted.

export const SI = {
  h: 6.62607015e-34,      // J s (SI, exact)
  hbar: 6.62607015e-34 / (2 * Math.PI),
  e: 1.602176634e-19,     // C (SI, exact)
  kB: 1.380649e-23,       // J/K (SI, exact)
};

const P = (value, unit, source, extra = {}) => Object.freeze({ value, unit, source, ...extra });

export const PAPER = Object.freeze({
  nu_r:      P(6.044, 'GHz', 'Paper, Fig. 2b'),
  length:    P(24, 'mm', 'Paper (full wave, l = λ)'),
  width:     P(10, 'µm', 'Paper (centre conductor width)'),
  gap:       P(5, 'µm', 'Paper (gap to ground plane)'),
  chip:      P('10 × 3', 'mm²', 'Paper, Fig. 1'),
  Q:         P(1e4, '', 'Paper, Fig. 2b (≈ 10⁴)'),
  kappa:     P(0.8, 'MHz', 'Paper, from Fig. 4a (κ/2π)'),
  Qint:      P(1e6, '', 'Paper (~10⁶, internal loss negligible)'),
  T_photon_paper: P(100, 'ns', 'Paper (photon lifetime exceeds 100 ns)'),
  nu_Rabi:   P(11.6, 'MHz', 'Paper, Fig. 4b (≈ 11.6 MHz)'),
  gamma:     P(0.7, 'MHz', 'Paper, Fig. 4b (γ/2π, single fit parameter)'),
  EC:        P(5.2, 'GHz', 'Paper, fit to Fig. 3', { err: 0.1 }),
  EJmax:     P(8.0, 'GHz', 'Paper, fit to Fig. 3', { err: 0.1 }),
  T:         P(100, 'mK', 'Paper (T < 100 mK)'),
  n_th_fit:  P(0.06, '', 'Paper, Fig. 4b (fits 0.06)'),
  n_th_excluded: P(0.5, '', 'Paper, Fig. 4b (excluded)'),
  Vrms:      P(1, 'µV', 'Paper (≈ 1 µV)'),
  Erms:      P(0.2, 'V/m', 'Paper (≈ 0.2 V/m, about 100 × 3D microwave cavities)'),
  Erms_ratio: P(100, '', 'Paper (vacuum field ~100 × 3D microwave cavity)'),
  modeVolume: P(1e-6, 'λ³', 'Paper (~10⁻⁶ cubic wavelengths)'),
  dipoleAlkali: P(1e4, '', 'Paper (up to 10⁴ × an alkali atom)'),
  dipoleRydberg: P(10, '', 'Paper (10 × a typical Rydberg atom)'),
  photonsFig3: P(10, '', 'Paper (about 10 photons in the Fig. 3 measurement)'),
});

// g/2π is derived from ν_Rabi = 2g/2π (paper value, spec section 9).
export const g = Object.freeze({ value: PAPER.nu_Rabi.value / 2, unit: 'MHz', source: 'Derived from ν_Rabi = 2g/2π (paper, Fig. 4b)' });

// Assumed values (labelled "assumed" next to them in the UI).
export const ASSUMED = Object.freeze({
  gamma1: P(0.7, 'MHz', 'Assumed split of γ: the paper reports only γ = γ₁/2 + γ_φ = 0.7 MHz'),
  gammaPhi: P(0.35, 'MHz', 'Assumed split of γ: the paper reports only γ = γ₁/2 + γ_φ = 0.7 MHz'),
});

// ---- Derived checks (section 9 table); tests assert them ----
const twoPi = 2 * Math.PI;
export const DERIVED = (() => {
  const nu_r = PAPER.nu_r.value * 1e9;            // Hz
  const kappa = PAPER.kappa.value * 1e6;          // Hz (κ/2π)
  const gHz = g.value * 1e6;                      // Hz (g/2π)
  const gam = PAPER.gamma.value * 1e6;            // Hz (γ/2π)
  const Vrms = PAPER.Vrms.value * 1e-6;           // V
  const hnu_over_kB = SI.h * nu_r / SI.kB;        // K
  const T = PAPER.T.value * 1e-3;                 // K
  const EJres = PAPER.nu_r.value;                 // GHz: E_J/h for ν_a(n_g = 1) = ν_r
  return Object.freeze({
    Q_from_kappa: nu_r / kappa,                                // ω_r/κ ≈ 7,600
    T_photon_ns: 1e9 / (twoPi * kappa),                        // 1/κ ≈ 199 ns
    T_qubit_ns: 1e9 / (twoPi * gam),                           // 1/γ ≈ 227 ns
    hnu_over_kB_K: hnu_over_kB,                                // ≈ 0.29 K
    n_thermal_100mK: 1 / (Math.exp(hnu_over_kB / T) - 1),     // 0.058
    Cg_over_CSigma: SI.h * gHz / (SI.e * Vrms),                // ħg/(e V_rms) ≈ 0.024
    C_resonator_pF: SI.hbar * twoPi * nu_r / (2 * Vrms * Vrms) * 1e12, // ≈ 2 pF
    Erms_check: Vrms / (PAPER.gap.value * 1e-6),               // ≈ 0.2 V/m
    g_over_omega_r: gHz / nu_r,                                // ≈ 9.6e-4
    fwhm_MHz: PAPER.kappa.value / 2 + PAPER.gamma.value,       // κ/2 + γ = 1.1 MHz
    split_over_width: PAPER.nu_Rabi.value / (PAPER.kappa.value / 2 + PAPER.gamma.value), // ≈ 10.5
    g_over_kappa: g.value / PAPER.kappa.value,                 // 7.3
    g_over_gamma: g.value / PAPER.gamma.value,                 // 8.3
    rabi_period_ns: 1e3 / PAPER.nu_Rabi.value,                 // 1/ν_Rabi = 86 ns
    EJ_resonance_GHz: EJres,                                   // 6.044 GHz
    Phi_b_resonance: Math.acos(EJres / PAPER.EJmax.value) / Math.PI, // ≈ 0.227
    next_charge_gap_GHz: 8 * PAPER.EC.value,                   // 8 E_C ≈ 42 GHz
    sweet_curvature_GHz: (4 * PAPER.EC.value) ** 2 / (2 * EJres), // (4E_C)²/(2E_J) ≈ 35.8 GHz
  });
})();

// Convenience: angular rate in rad/ns from f/2π in MHz.
export const radPerNs = (fMHz) => twoPi * fMHz * 1e-3;

// Formatting helper for UI: number with fixed significant digits, unicode minus.
export function fmt(x, digits = 3) {
  if (!isFinite(x)) return '—';
  const s = Math.abs(x) >= 1e4 || (Math.abs(x) < 1e-3 && x !== 0)
    ? x.toExponential(Math.max(0, digits - 1))
    : x.toPrecision(digits);
  return String(Number(s) === Number(s) && !/e/.test(s) ? Number(s) : s).replace('-', '−');
}
export function fix(x, d = 2) {
  if (!isFinite(x)) return '—';
  // tiny nudge so values like 5.8/0.8 = 7.2499999… round as 7.25 would
  return (x + Math.sign(x) * 1e-9 * Math.max(1, Math.abs(x))).toFixed(d).replace('-', '−');
}

// UI preset (not a paper value): default |Δ|/2π of the dispersive-readout widget W5.
export const W5_DEFAULT_DELTA = 100; // MHz
