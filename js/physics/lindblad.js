// Three-level Lindblad master equation for one excitation shared by qubit and
// resonator, in the frame rotating at ω_r.
// Basis: 0 = |g,0⟩, 1 = |e,0⟩, 2 = |g,1⟩ (qubit ground/excited, photon number).
//   H/ħ = Δ |e,0⟩⟨e,0| + g (|e,0⟩⟨g,1| + |g,1⟩⟨e,0|)
//   L1 = √κ |g,0⟩⟨g,1|        (photon loss)
//   L2 = √γ₁ |g,0⟩⟨e,0|       (qubit relaxation)
//   L3 = √(2γ_φ) |e,0⟩⟨e,0|   (qubit dephasing)
// so the qubit coherence decays at γ₁/2 + γ_φ = γ (the paper's definition).
// Rates are angular, in rad/ns; time in ns. ρ is stored as 9 complex numbers
// in two Float64Arrays (re, im), row-major.

// dρ/dt written out for this 3×3 structure (explicit, allocation-free).
function deriv(re, im, p, dre, dim) {
  const { Delta: D, g, kappa: k, gamma1: g1, gammaPhi: gp } = p;
  // H matrix elements (real): H11 = D, H12 = H21 = g
  // -i[H, ρ] = -i(Hρ − ρH)
  // Compute Hρ and ρH for real symmetric H with nonzeros H11, H12, H21.
  for (let i = 0; i < 9; i++) { dre[i] = 0; dim[i] = 0; }
  // (Hρ)_{ij} = Σ_k H_ik ρ_kj ; rows: row0 = 0, row1 = D ρ1j + g ρ2j, row2 = g ρ1j
  // (ρH)_{ij} = Σ_k ρ_ik H_kj ; cols: col0 = 0, col1 = D ρi1 + g ρi2, col2 = g ρi1
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      let hr = 0, hi = 0;
      if (i === 1) { hr += D * re[3 + j] + g * re[6 + j]; hi += D * im[3 + j] + g * im[6 + j]; }
      else if (i === 2) { hr += g * re[3 + j]; hi += g * im[3 + j]; }
      let rr = 0, ri = 0;
      if (j === 1) { rr += D * re[i * 3 + 1] + g * re[i * 3 + 2]; ri += D * im[i * 3 + 1] + g * im[i * 3 + 2]; }
      else if (j === 2) { rr += g * re[i * 3 + 1]; ri += g * im[i * 3 + 1]; }
      // commutator C = Hρ − ρH; −iC = (Im C) − i (Re C)
      const cr = hr - rr, ci = hi - ri;
      dre[i * 3 + j] += ci;
      dim[i * 3 + j] += -cr;
    }
  }
  // Dissipators D[L]ρ = LρL† − ½{L†L, ρ}
  // L1 = √κ |0⟩⟨2|: L ρ L† = κ ρ22 |0⟩⟨0|; L†L = κ |2⟩⟨2|
  // L2 = √γ1 |0⟩⟨1|: γ1 ρ11 |0⟩⟨0|; L†L = γ1 |1⟩⟨1|
  // L3 = √(2γφ) |1⟩⟨1|: 2γφ ρ11 |1⟩⟨1|; L†L = 2γφ |1⟩⟨1|
  dre[0] += k * re[8] + g1 * re[4];
  const decay = [0, g1 + 2 * gp, k]; // diag of Σ L†L
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      const f = 0.5 * (decay[i] + decay[j]);
      dre[i * 3 + j] -= f * re[i * 3 + j];
      dim[i * 3 + j] -= f * im[i * 3 + j];
    }
  }
  dre[4] += 2 * gp * re[4];
  dim[4] += 2 * gp * im[4];
}

export function initialState(which) {
  const re = new Float64Array(9), im = new Float64Array(9);
  if (which === 'photon') re[8] = 1; // |g,1⟩
  else re[4] = 1;                    // |e,0⟩ (qubit excited)
  return { re, im };
}

// Integrate with fixed-step RK4. Returns sampled populations every `every` steps.
// params: {Delta, g, kappa, gamma1, gammaPhi} in rad/ns.
export function evolve(params, { start = 'qubit', tmax = 1000, dt = 0.1, sampleDt = 0.5, onTrace } = {}) {
  const { re, im } = initialState(start);
  const n = 9;
  const k1r = new Float64Array(n), k1i = new Float64Array(n);
  const k2r = new Float64Array(n), k2i = new Float64Array(n);
  const k3r = new Float64Array(n), k3i = new Float64Array(n);
  const k4r = new Float64Array(n), k4i = new Float64Array(n);
  const tr = new Float64Array(n), ti = new Float64Array(n);
  const steps = Math.round(tmax / dt);
  const every = Math.max(1, Math.round(sampleDt / dt));
  const ns = Math.floor(steps / every) + 1;
  const t = new Float64Array(ns), Pe = new Float64Array(ns), P1 = new Float64Array(ns), Pg0 = new Float64Array(ns);
  let s = 0, maxTraceErr = 0;
  const record = (step) => {
    t[s] = step * dt; Pg0[s] = re[0]; Pe[s] = re[4]; P1[s] = re[8]; s++;
  };
  record(0);
  for (let step = 1; step <= steps; step++) {
    deriv(re, im, params, k1r, k1i);
    for (let i = 0; i < n; i++) { tr[i] = re[i] + 0.5 * dt * k1r[i]; ti[i] = im[i] + 0.5 * dt * k1i[i]; }
    deriv(tr, ti, params, k2r, k2i);
    for (let i = 0; i < n; i++) { tr[i] = re[i] + 0.5 * dt * k2r[i]; ti[i] = im[i] + 0.5 * dt * k2i[i]; }
    deriv(tr, ti, params, k3r, k3i);
    for (let i = 0; i < n; i++) { tr[i] = re[i] + dt * k3r[i]; ti[i] = im[i] + dt * k3i[i]; }
    deriv(tr, ti, params, k4r, k4i);
    for (let i = 0; i < n; i++) {
      re[i] += dt / 6 * (k1r[i] + 2 * k2r[i] + 2 * k3r[i] + k4r[i]);
      im[i] += dt / 6 * (k1i[i] + 2 * k2i[i] + 2 * k3i[i] + k4i[i]);
    }
    const trace = re[0] + re[4] + re[8];
    maxTraceErr = Math.max(maxTraceErr, Math.abs(trace - 1));
    if (onTrace) onTrace(trace, step * dt);
    if (step % every === 0) record(step);
  }
  return { t: t.subarray(0, s), Pe: Pe.subarray(0, s), P1: P1.subarray(0, s), Pg0: Pg0.subarray(0, s), maxTraceErr };
}
