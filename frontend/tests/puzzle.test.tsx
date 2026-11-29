// Circuit-puzzle missions (A5 Spin the Sphere, A7 Quantum Link): the pure rules, the TypeScript simulator against Qiskit-generated data, and a full play in the app.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import App from "../src/App";
import { SAVE_KEY, emptyProgress } from "../src/engine";
import { evaluatePuzzle, gridToOps, redundantPairs, emptyGrid, puzzleScore } from "../src/puzzle";
import { run, fidelity, type Op } from "../src/qsim";
import { WARM_TIMEOUT_MS, warmLazyModules } from "./warm";

beforeAll(async () => { await warmLazyModules(); }, WARM_TIMEOUT_MS);
const data = JSON.parse(readFileSync(resolve(process.cwd(), "public/data/campaign.json"), "utf8"));
const puzzles = data.missions.filter((m: { kind: string }) => m.kind === "puzzle");
const toOps = (sol: (string | number)[][]): Op[] => sol.map((o) => (o[0] === "CNOT" ? { gate: "CNOT", control: o[1] as number, target: o[2] as number } : { gate: o[0] as never, q: o[1] as number }));

describe("the TypeScript simulator against the Qiskit-generated puzzle data", () => {
  it("there are exactly two puzzle missions, A5 and A7, and both are optional side operations", () => {
    expect(puzzles.map((m: { id: string }) => m.id)).toEqual(["A5", "A7"]);
    for (const m of puzzles) expect(m.role).toBe("side_operation");
  });
  it("every reference solution (found by Qiskit) reaches its Qiskit-computed target with fidelity 1 in the browser's simulator, using exactly par gates", () => {
    for (const m of puzzles) for (const [k, inst] of m.ui.instances.entries()) {
      const ref = m.reference.instances[k];
      expect(ref.id).toBe(inst.id);
      const ops = toOps(ref.solution);
      expect(ops.length, `${m.id}/${inst.id} gate count`).toBe(inst.par);
      expect(fidelity(run(m.ui.n_qubits, ops), inst.target), `${m.id}/${inst.id}`).toBeGreaterThan(1 - 1e-9);
      expect(evaluatePuzzle(m.ui.n_qubits, ops, inst).solved).toBe(true);
    }
  });
  it("no circuit shorter than par reaches a target (exhaustive search in TypeScript, independent of the Python search)", () => {
    for (const m of puzzles) {
      const n = m.ui.n_qubits as number;
      const alphabet: Op[] = [];
      for (const g of ["H", "X", "Y", "Z", "S", "T"]) for (let q = 0; q < n; q++) alphabet.push({ gate: g as never, q });
      if (n > 1) for (let c = 0; c < n; c++) for (let t = 0; t < n; t++) if (c !== t) alphabet.push({ gate: "CNOT", control: c, target: t });
      for (const inst of m.ui.instances) {
        let layer: Op[][] = [[]];
        for (let len = 0; len < inst.par; len++) {
          for (const ops of layer) expect(evaluatePuzzle(n, ops, inst).solved, `${m.id}/${inst.id}: ${len} gates already solve it`).toBe(false);
          layer = layer.flatMap((ops) => alphabet.map((a) => [...ops, a]));
        }
      }
    }
  });
});

describe("puzzle rules", () => {
  it("reads the board column by column", () => {
    const g = emptyGrid(2, 6); g[0][0] = "H"; g[1][1] = "⊕"; g[0][1] = "•"; g[1][2] = "X";
    expect(gridToOps(g)).toEqual([{ gate: "H", q: 0 }, { gate: "CNOT", control: 0, target: 1 }, { gate: "X", q: 1 }]);
  });
  it("counts gate pairs that cancel (HH, XX, repeated CNOT) as wasted work, but not S S", () => {
    expect(redundantPairs([{ gate: "H", q: 0 }, { gate: "H", q: 0 }])).toBe(1);
    expect(redundantPairs([{ gate: "X", q: 0 }, { gate: "H", q: 1 }, { gate: "X", q: 0 }])).toBe(1);
    expect(redundantPairs([{ gate: "S", q: 0 }, { gate: "S", q: 0 }])).toBe(0);
    expect(redundantPairs([{ gate: "CNOT", control: 0, target: 1 }, { gate: "CNOT", control: 0, target: 1 }])).toBe(1);
    expect(redundantPairs([{ gate: "H", q: 0 }, { gate: "X", q: 0 }, { gate: "H", q: 0 }])).toBe(0);
  });
  it("the score rewards the exact state first and then the gate count; a wrong state never scores above 60", () => {
    const inst = puzzles[0].ui.instances[0];
    const ok = evaluatePuzzle(1, toOps(puzzles[0].reference.instances[0].solution), inst);
    expect(puzzleScore(ok)).toBe(100);
    expect(puzzleScore({ ...ok, gates: ok.par + 2 })).toBeLessThan(100);
    expect(puzzleScore({ ...ok, solved: false, fidelity: 0.5 })).toBeLessThanOrEqual(60);
  });
  it("Bell-state correlations are exact: <ZZ>=1 and <XX>=1 for the first Bell state, <XX>=-1 for the one with a sign", () => {
    const m = puzzles[1];
    const plus = evaluatePuzzle(2, toOps(m.reference.instances[0].solution), m.ui.instances[0]);
    expect(plus.correlations).toEqual({ ZZ: 1, XX: 1 });
    const minus = evaluatePuzzle(2, toOps(m.reference.instances[2].solution), m.ui.instances[2]);
    expect(minus.correlations).toEqual({ ZZ: 1, XX: -1 });
    expect(evaluatePuzzle(2, toOps(m.reference.instances[1].solution), m.ui.instances[1]).correlations).toEqual({ ZZ: -1, XX: 1 });
  });
});

describe("playing A5 in the app", () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); window.history.replaceState(null, "", "/#/city"); });
  const save = { ...emptyProgress(), completed: Object.fromEntries(["A1", "A2"].map((id) => [id, { best_score: 80, attempts: 1 }])) };

  it("is open after A2, plays through four targets with exact checks, and completes with three stars at par", async () => {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    render(<App initialData={data} skipIntro />);
    fireEvent.click(await screen.findByRole("button", { name: /A5 · Spin the Sphere/ }));
    fireEvent.click(await screen.findByRole("button", { name: /Begin mission/ }));
    const m = puzzles[0];
    for (const [k, ref] of m.reference.instances.entries()) {
      fireEvent.click(await screen.findByRole("tab", { name: new RegExp(`^${k + 1}\\.`) }));
      let col = 0;
      for (const op of ref.solution) {
        fireEvent.click(screen.getByRole("button", { name: op[0], pressed: false }));
        fireEvent.click(screen.getByRole("button", { name: `qubit 0, step ${col + 1}: empty` }));
        col++;
      }
      expect(screen.getByText(/100\.00 %/)).toBeInTheDocument(); // live fidelity at the target
      fireEvent.click(screen.getByRole("button", { name: /^Run$/ }));
      await screen.findByText(/Goal met/);
      if (k < m.reference.instances.length - 1) fireEvent.click(screen.getByRole("button", { name: "Adjust strategy" }));
    }
    fireEvent.click(await screen.findByRole("button", { name: /Complete mission/ }));
    await screen.findByText(/MISSION COMPLETE/);
    const stored = JSON.parse(localStorage.getItem(SAVE_KEY)!);
    expect(stored.completed.A5.axes).toBe(7); // accuracy, efficiency (every target at par) and problem solving (4 runs for 4 targets)
  });

  it("a wrong circuit is judged by the exact state and does not complete the mission", async () => {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    render(<App initialData={data} skipIntro />);
    fireEvent.click(await screen.findByRole("button", { name: /A5 · Spin the Sphere/ }));
    fireEvent.click(await screen.findByRole("button", { name: /Begin mission/ }));
    fireEvent.click(screen.getByRole("button", { name: "X", pressed: false }));
    fireEvent.click(screen.getByRole("button", { name: "qubit 0, step 1: empty" }));
    fireEvent.click(screen.getByRole("button", { name: /^Run$/ }));
    await screen.findByText(/Goal not met/);
    expect(screen.getByText(/computed live in this browser/)).toBeInTheDocument(); // not labelled "precomputed, replayed": the player's circuit is simulated here
    expect(screen.getByText(/not yet the target state/)).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(SAVE_KEY)!).completed.A5).toBeUndefined();
  });

  it("is locked before A2: a link cannot skip the unlock rule", async () => {
    window.history.replaceState(null, "", "/#/mission/A5");
    render(<App initialData={data} skipIntro />);
    await waitFor(() => expect(document.body.textContent).toMatch(/locked/i));
    expect(screen.queryByRole("button", { name: /Begin mission/ })).not.toBeInTheDocument();
  });
});
