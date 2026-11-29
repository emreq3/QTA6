// Circuit-puzzle missions (A5, A7, ...): the player builds a circuit, the browser checks it with the exact state-vector simulator (src/qsim.ts) against a target
// state whose amplitudes, reference solution and par (the true minimum gate count) were computed with Qiskit by src/qta6/scenarios/puzzles.py. No sampling, no
// randomness, no precomputed result is shown as live: every number is computed here from the gates the player placed.
import { FIDELITY_THRESHOLD, fidelity, run, type Op } from "./qsim";
import type { Json } from "./engine";

export type Cell = string | null; // a gate letter, "•" (CNOT control) or "⊕" (CNOT target)
export const emptyGrid = (rows: number, cols: number): Cell[][] => Array.from({ length: rows }, () => Array<Cell>(cols).fill(null));

const SINGLE = new Set(["H", "X", "Y", "Z", "S", "T"]);
/** Reads the grid left to right (one column = one time step; within a column the CNOT first, then single-qubit gates in wire order). */
export function gridToOps(grid: Cell[][]): Op[] {
  const ops: Op[] = [];
  const cols = grid[0]?.length ?? 0;
  for (let c = 0; c < cols; c++) {
    const col = grid.map((r) => r[c]);
    if (col.includes("•") && col.includes("⊕")) ops.push({ gate: "CNOT", control: col.indexOf("•"), target: col.indexOf("⊕") });
    else col.forEach((g, q) => { if (g && SINGLE.has(g)) ops.push({ gate: g as never, q }); });
  }
  return ops;
}

/** Two equal self-inverse gates (H, X, Y, Z) or CNOTs in a row on the same wires cancel: they are wasted gates. Counted so the result can say so. */
export function redundantPairs(ops: Op[]): number {
  let n = 0;
  const lastOnQubit: Record<number, Op | undefined> = {};
  for (const op of ops) {
    if (op.gate === "CNOT") {
      const a = lastOnQubit[op.control], b = lastOnQubit[op.target];
      if (a && a === b && a.gate === "CNOT" && a.control === op.control && a.target === op.target) { n++; lastOnQubit[op.control] = lastOnQubit[op.target] = undefined; } else { lastOnQubit[op.control] = op; lastOnQubit[op.target] = op; }
    } else {
      const prev = lastOnQubit[op.q];
      if (prev && prev.gate === op.gate && ["H", "X", "Y", "Z"].includes(op.gate)) { n++; lastOnQubit[op.q] = undefined; } else lastOnQubit[op.q] = op;
    }
  }
  return n;
}

export interface PuzzleResult {
  fidelity: number; gates: number; par: number; redundant: number; solved: boolean;
  /** Exact two-point correlations <ZZ> and <XX> for two-qubit puzzles (null for one qubit). */
  correlations: { ZZ: number; XX: number } | null;
}

/** <ZZ> and <XX> of a two-qubit state, computed exactly from its amplitudes. */
export function correlations(s: { re: Float64Array; im: Float64Array }): { ZZ: number; XX: number } {
  const p = (i: number) => s.re[i] * s.re[i] + s.im[i] * s.im[i];
  const ZZ = p(0) - p(1) - p(2) + p(3);
  const xx = (a: number, b: number) => s.re[a] * s.re[b] + s.im[a] * s.im[b]; // Re(conj(a_a) a_b)
  const XX = 2 * (xx(0, 3) + xx(1, 2));
  return { ZZ: Math.round(ZZ * 1e12) / 1e12, XX: Math.round(XX * 1e12) / 1e12 };
}

export function evaluatePuzzle(n: number, ops: Op[], instance: Json): PuzzleResult {
  const state = run(n, ops);
  const f = fidelity(state, instance.target);
  return { fidelity: f, gates: ops.length, par: instance.par, redundant: redundantPairs(ops), solved: f >= FIDELITY_THRESHOLD, correlations: n === 2 ? correlations(state) : null };
}

/** The 0-100 score of one attempt: accuracy of the state, and how close the gate count is to par. */
export const puzzleScore = (r: PuzzleResult): number => Math.round(10 * (r.solved ? 60 + 40 * Math.max(0, 1 - Math.max(0, r.gates - r.par) / (r.par + 2)) : 60 * r.fidelity)) / 10;
