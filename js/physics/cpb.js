// Cooper pair box: exact charge-basis diagonalisation and two-level formulas.
// Paper's units: n_g counts electrons (sweet spot n_g = 1), E_C = e²/2C_Σ,
// N = number of Cooper pairs on the island, n = 2N.
// All energies in the same unit as E_C and E_J (we use GHz, i.e. E/h).

export const NMAX = 15; // N ∈ [−15, 15]: 31 charge states

// Lowest `k` eigenvalues of the symmetric tridiagonal matrix with diagonal d
// and constant off-diagonal e, by Sturm-sequence bisection (robust, no deps).
function tridiagLowest(d, e, k) {
  const n = d.length;
  const ee = e * e;
  let lo = Infinity, hi = -Infinity;
  const r = Math.abs(e) * 2;
  for (let i = 0; i < n; i++) { lo = Math.min(lo, d[i] - r); hi = Math.max(hi, d[i] + r); }
  // number of eigenvalues < x
  const count = (x) => {
    let c = 0, q = d[0] - x;
    if (q < 0) c++;
    for (let i = 1; i < n; i++) {
      q = d[i] - x - ee / (q === 0 ? 1e-300 : q);
      if (q < 0) c++;
    }
    return c;
  };
  const out = new Array(k);
  for (let j = 0; j < k; j++) {
    let a = lo, b = hi;
    for (let it = 0; it < 200 && b - a > 1e-13 * Math.max(1, Math.abs(a) + Math.abs(b)); it++) {
      const m = 0.5 * (a + b);
      if (count(m) > j) b = m; else a = m;
    }
    out[j] = 0.5 * (a + b);
  }
  return out;
}

// H = Σ_N E_C (2N − n_g)² |N⟩⟨N| − (E_J/2) Σ_N (|N⟩⟨N+1| + h.c.)
export function cpbLevels(EC, EJ, ng, k = 3, Nmax = NMAX) {
  const d = [];
  for (let N = -Nmax; N <= Nmax; N++) d.push(EC * (2 * N - ng) ** 2);
  return tridiagLowest(d, -EJ / 2, k);
}

// E_01 and E_12 transition energies at a given n_g.
export function cpbTransitions(EC, EJ, ng = 1) {
  const [E0, E1, E2] = cpbLevels(EC, EJ, ng, 3);
  return { E01: E1 - E0, E12: E2 - E1, E0, E1, E2 };
}

// ---- Two-level model (D2) ----
export const EJofFlux = (EJmax, Phi_b) => EJmax * Math.abs(Math.cos(Math.PI * Phi_b));
export const Eel = (EC, ng) => 4 * EC * (1 - ng);
export const Ea = (EC, EJ, ng) => Math.hypot(4 * EC * (1 - ng), EJ);
// ∂E_a/∂n_g = −4E_C E_el / E_a
export const dEa_dng = (EC, EJ, ng) => -4 * EC * Eel(EC, ng) / Ea(EC, EJ, ng);
// second-order shift at the sweet spot: δE_a ≈ (4E_C)²/(2E_J) δn_g²
export const sweetCurvature = (EC, EJ) => (4 * EC) ** 2 / (2 * EJ);
// Flux bias giving E_J = target (first branch, 0 ≤ Φ_b ≤ 0.5)
export const fluxForEJ = (EJmax, EJ) => Math.acos(Math.min(1, EJ / EJmax)) / Math.PI;

// Reduce n_g into [0, 2) (2e periodicity in the paper's electron units)
export const wrapNg = (ng) => ((ng % 2) + 2) % 2;

// Qubit frequency ν_a = E_a/h in GHz for gate charge n_g and flux Φ_b
export function nuQubit(EC, EJmax, ng, Phi_b) {
  return Ea(EC, EJofFlux(EJmax, Phi_b), wrapNg(ng));
}
