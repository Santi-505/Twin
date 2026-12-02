// Jaynes–Cummings: dressed energies, weak-drive transmission t(ω), dispersive shift.
// Inputs are f/2π values in one consistent unit (MHz here); since every formula is
// linear in the rates and detunings, the 2π factors cancel and results are again f/2π.
// κ = photon (energy) decay rate, γ = qubit coherence decay rate = γ₁/2 + γ_φ.

// First excited doublet relative to the cavity: ω± − ω_r = Δ/2 ± sqrt(g² + Δ²/4)
export function dressedPair(Delta, g, n = 0) {
  const r = Math.sqrt(g * g * (n + 1) + Delta * Delta / 4);
  return [Delta / 2 - r, Delta / 2 + r];
}

// t(ω) = (κ/2) / (κ/2 − i(ω − ω_r) + g²/(γ − i(ω − ω_a)))
// x = ω − ω_r, Delta = ω_a − ω_r. Returns [Re t, Im t]. Normalised so the bare
// cavity (g = 0) gives t = 1 at x = 0.
export function tComplex(x, Delta, g, kappa, gamma) {
  // q = g² / (γ − i(x − Δ))
  const a = gamma, b = -(x - Delta);          // denominator a + i b
  const den = a * a + b * b;
  const qr = den === 0 ? 0 : g * g * a / den;
  const qi = den === 0 ? 0 : -g * g * b / den;
  // D = κ/2 − i x + q
  const Dr = kappa / 2 + qr, Di = -x + qi;
  const Dm = Dr * Dr + Di * Di;
  return [(kappa / 2) * Dr / Dm, -(kappa / 2) * Di / Dm];
}
export function t2(x, Delta, g, kappa, gamma) {
  const [re, im] = tComplex(x, Delta, g, kappa, gamma);
  return re * re + im * im;
}
export function tPhase(x, Delta, g, kappa, gamma) {
  const [re, im] = tComplex(x, Delta, g, kappa, gamma);
  return Math.atan2(im, re);
}

// Lorentzian |t|² of a cavity of energy decay rate κ centred at x0 (peak 1)
export const lorentz2 = (x, x0, kappa) => {
  const h = kappa / 2;
  return h * h / (h * h + (x - x0) * (x - x0));
};

// Dispersive regime (D6)
export const chi = (g, Delta) => g * g / Delta;                 // χ = g²/Δ
export const dispersivePhase = (g, Delta, kappa) => Math.atan(2 * g * g / (kappa * Delta)); // + for |↑⟩ convention
export const nCrit = (g, Delta) => Delta * Delta / (4 * g * g);

// Thermal occupation of a mode at frequency ν (Hz) and temperature T (K)
export function nThermal(nuHz, TK, h = 6.62607015e-34, kB = 1.380649e-23) {
  return 1 / (Math.exp(h * nuHz / (kB * TK)) - 1);
}

// Peak finder on a sampled curve: returns x positions of local maxima, refined
// by parabolic interpolation.
export function findPeaks(xs, ys, minRel = 0.05) {
  let ymax = -Infinity;
  for (const y of ys) ymax = Math.max(ymax, y);
  const out = [];
  for (let i = 1; i < ys.length - 1; i++) {
    if (ys[i] > ys[i - 1] && ys[i] >= ys[i + 1] && ys[i] > minRel * ymax) {
      const y0 = ys[i - 1], y1 = ys[i], y2 = ys[i + 1];
      const dx = xs[i + 1] - xs[i];
      const den = y0 - 2 * y1 + y2;
      const off = den === 0 ? 0 : 0.5 * (y0 - y2) / den;
      out.push({ x: xs[i] + off * dx, y: y1 - 0.25 * (y0 - y2) * off });
    }
  }
  return out;
}

// Full width at half maximum of the peak nearest x0 for a function f(x)
export function fwhm(f, x0, span = 5, tol = 1e-7) {
  // refine the maximum first (golden-section search)
  let a = x0 - span / 4, b = x0 + span / 4;
  const gr = (Math.sqrt(5) - 1) / 2;
  let c = b - gr * (b - a), d = a + gr * (b - a);
  for (let i = 0; i < 200 && b - a > tol; i++) {
    if (f(c) > f(d)) b = d; else a = c;
    c = b - gr * (b - a); d = a + gr * (b - a);
  }
  const xm = (a + b) / 2, ym = f(xm), half = ym / 2;
  const bisect = (lo, hi) => { // f(lo) > half > f(hi)
    for (let i = 0; i < 200 && Math.abs(hi - lo) > tol; i++) {
      const m = (lo + hi) / 2;
      if (f(m) > half) lo = m; else hi = m;
    }
    return (lo + hi) / 2;
  };
  let r = xm; while (f(r) > half && r < xm + span) r += 0.01;
  let l = xm; while (f(l) > half && l > xm - span) l -= 0.01;
  const xr = bisect(r - 0.01, r), xl = bisect(l + 0.01, l);
  return { x: xm, y: ym, width: xr - xl };
}
