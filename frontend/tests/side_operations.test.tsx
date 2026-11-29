// Phase VI side operations D7, D12, M11, M12, O5, O7: the rules re-computed in TypeScript from the shipped tables (independent of the Python builder), and a full play in the app.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import App from "../src/App";
import { SAVE_KEY, emptyProgress, evaluateTriage, canAfford, newWallet, outcomeUnits, creditCost } from "../src/engine";
import { CAST, HOW_TO, KIND_MATH, MISSION_NARRATIVE } from "../src/content/narrative";
import { OPERATIONS, miniGame } from "../src/content/crisis";
import { WARM_TIMEOUT_MS, warmLazyModules } from "./warm";

beforeAll(async () => { await warmLazyModules(); }, WARM_TIMEOUT_MS);
const data = JSON.parse(readFileSync(resolve(process.cwd(), "public/data/campaign.json"), "utf8"));
const by = (id: string) => data.missions.find((m: { id: string }) => m.id === id);
const NEW = ["D7", "D12", "M11", "M12", "O5", "O7"];
const STORY = ["A1", "A2", "A3", "A4", "D1", "D2", "D3", "D4", "D5", "D6", "M1", "M2", "M3", "M4", "M5", "M6", "C1", "C2", "C3", "C4", "C5", "C6", "C7", "C8", "O1", "O2", "O3", "O4", "N1"];
const doneSave = (ids: string[]) => ({ ...emptyProgress(), completed: Object.fromEntries(ids.map((id) => [id, { best_score: 80, attempts: 1 }])) });

describe("the six side operations in the shipped data", () => {
  it("exist, are optional, and need only story missions", () => {
    for (const id of NEW) {
      const m = by(id);
      expect(m.role, id).toBe("side_operation");
      for (const r of m.unlock_requires) expect(STORY, `${id} requires ${r}`).toContain(r);
      expect(MISSION_NARRATIVE[id], id).toBeTruthy();
      expect(OPERATIONS[id], id).toBeTruthy();
      expect(CAST[MISSION_NARRATIVE[id].speaker]).toBeTruthy();
      expect(miniGame(m).name.length).toBeGreaterThan(3);
    }
    for (const kind of ["triage", "portfolio"]) { expect(KIND_MATH[kind]).toBeTruthy(); expect(HOW_TO[kind]).toBeTruthy(); }
  });

  it("D7: the TypeScript triage rule gives the same verdicts as the Python rule", () => {
    const truth = { a: "real", b: "phantom", c: "inconsistent" };
    expect(evaluateTriage(truth, { ...truth }).success).toBe(true);
    const r = evaluateTriage(truth, { a: "real", b: "real", c: "inconsistent" });
    expect(r).toMatchObject({ success: false, wrong: ["b"], correct: 2, total: 3, score: 66.7 });
    expect(evaluateTriage(truth, { a: "real" }).unlabelled).toEqual(["b", "c"]);
    expect(() => evaluateTriage(truth, { zzz: "real" })).toThrow();
    expect(() => evaluateTriage(truth, { a: "maybe" })).toThrow();
    const m = by("D7");
    expect(evaluateTriage(m.reference.labels, m.reference.labels).success).toBe(true);
    expect(new Set(Object.values(m.reference.labels))).toEqual(new Set(["inconsistent", "real", "phantom"]));
    expect(m.ui.candidates).toHaveLength(8);
  });

  it("O5: only designs that fit the 5 physical qubits can win; the one winner is the best that fits", () => {
    const m = by("O5");
    const n = m.config_public.payload.n, cap = m.config_public.cap_physical;
    const fits = Object.entries<any>(m.outcomes).filter(([, o]) => o.feasible !== false && n + o.ancilla_qubits <= cap);
    const best = fits.reduce((a, b) => (b[1].postselected_fidelity > a[1].postselected_fidelity ? b : a));
    expect(m.reference.winning_keys).toEqual([best[0]]); // the best fitting design is the unique winner in this scenario
    for (const [, o] of Object.entries<any>(m.outcomes)) if (o.feasible !== false && n + o.ancilla_qubits > cap) expect(o.success).toBe(false);
    expect(outcomeUnits(m, m.outcomes[best[0]])).toEqual({ physical_qubits: 5, extra_two_qubit_gates: best[1].extra_two_qubit_gates });
    expect(m.ui.shortage.free_fidelity).toBeGreaterThan(m.ui.shortage.best_fit_fidelity);
  });

  it("O7: winners are exactly the efficient minimal-overhead designs inside the spec", () => {
    const m = by("O7");
    const spec = m.config_public.spec;
    const rows = Object.entries<any>(m.outcomes).filter(([, o]) => o.feasible !== false);
    const inside = rows.filter(([, o]) => o.postselected_fidelity >= spec.min_fidelity && o.acceptance >= spec.min_acceptance);
    const lex = (o: any) => o.ancilla_qubits * 1000 + o.extra_two_qubit_gates;
    const best = Math.min(...inside.map(([, o]) => lex(o)));
    const dom = (a: any, b: any) => a.postselected_fidelity >= b.postselected_fidelity && a.acceptance >= b.acceptance && a.extra_two_qubit_gates <= b.extra_two_qubit_gates && a.ancilla_qubits <= b.ancilla_qubits
      && (a.postselected_fidelity > b.postselected_fidelity || a.acceptance > b.acceptance || a.extra_two_qubit_gates < b.extra_two_qubit_gates || a.ancilla_qubits < b.ancilla_qubits);
    const expected = inside.filter(([k, o]) => lex(o) === best && !inside.some(([k2, r]) => k2 !== k && dom(r, o))).map(([k]) => k).sort();
    expect(m.reference.winning_keys).toEqual(expected);
    expect(expected.length).toBeGreaterThan(0);
  });

  it("D12: every plan's totals are the products and sums of the per-grid options, and success follows the stated targets", () => {
    const m = by("D12");
    const { systems, caps, targets, base_shots } = m.ui;
    let wins = 0;
    for (const [key, row] of Object.entries<any>(m.outcomes)) {
      const picks = key.split("#").map((o, i) => systems[i].options[o]);
      const F = picks.reduce((a: number, p: any) => a * p.fidelity, 1), K = picks.reduce((a: number, p: any) => a * p.acceptance, 1);
      const anc = picks.reduce((a: number, p: any) => a + p.ancillas, 0), g = picks.reduce((a: number, p: any) => a + p.extra_two_qubit_gates, 0);
      expect(anc).toBeLessThanOrEqual(caps.ancillas); expect(g).toBeLessThanOrEqual(caps.extra_gates); // over-budget plans are not in the table
      expect(row.totals.fidelity).toBeCloseTo(F, 5); expect(row.totals.acceptance).toBeCloseTo(K, 5);
      const credits = creditCost({ ancilla_qubits: anc, extra_two_qubit_gates: g, shots: Math.ceil(base_shots / K) });
      expect(row.success).toBe(F >= targets.fidelity && K >= targets.acceptance && credits <= targets.credits + 1e-9);
      expect(creditCost(outcomeUnits(m, row))).toBeCloseTo(credits, 6);
      if (row.success) wins++;
    }
    expect(wins).toBe(m.reference.winning_keys.length);
    expect(wins).toBeGreaterThan(0);
    expect(m.reference.baselines.one_sentinel_per_grid.success).toBe(false);
  });

  it("M11: the winning method on each day follows the stated rule (accurate, then least QPU time, then fewest calibration shots)", () => {
    const m = by("M11");
    const correct: Record<string, string[]> = {};
    for (const s of m.ui.systems) {
      const acc = Object.entries<any>(s.table).filter(([, e]) => e.mse_ratio_to_best <= m.ui.tolerance);
      const cost = (e: any) => [Math.round(e.qpu_time * 1e4), e.calibration_shots];
      const lean = acc.map(([, e]) => cost(e)).sort((x, y) => x[0] - y[0] || x[1] - y[1])[0];
      correct[s.id] = acc.filter(([, e]) => cost(e)[0] === lean[0] && cost(e)[1] === lean[1]).map(([n]) => n);
      expect(correct[s.id].sort()).toEqual(Object.entries<any>(s.table).filter(([, e]) => e.correct).map(([n]) => n).sort());
    }
    expect(correct.quiet).toEqual(["raw"]); // doing nothing is the right answer on the quiet day
    expect(m.reference.winning_keys).toEqual(["raw#ro5#both5"]);
    for (const [key, row] of Object.entries<any>(m.outcomes)) {
      const ok = key.split("#").every((meth, i) => correct[m.ui.systems[i].id].includes(meth));
      expect(row.success, key).toBe(ok);
    }
  });

  it("M12: success means every station is under its RMSE target; the wallet allows a few executions and no more", () => {
    const m = by("M12");
    let wins = 0;
    for (const [key, row] of Object.entries<any>(m.outcomes)) {
      const parts = key.split("#").map((p) => p.split("|"));
      expect(parts.reduce((a, [sh]) => a + Number(sh), 0)).toBeLessThanOrEqual(m.ui.cap_total);
      const ok = parts.every(([sh, me], i) => m.ui.systems[i].table[`${sh}|${me}`].rmse <= m.ui.systems[i].target_rmse);
      expect(row.success, key).toBe(ok);
      if (ok) wins++;
    }
    expect(wins).toBe(m.reference.winning_keys.length);
    let w = newWallet(m);
    const k = m.reference.winning_keys[0];
    const u = outcomeUnits(m, m.outcomes[k]);
    let runs = 0;
    while (canAfford(w, u, creditCost(u)) === null && runs < 20) { w = { ...w, usedCredits: w.usedCredits + creditCost(u), used: { ...w.used, shots: (w.used.shots ?? 0) + u.shots } }; runs++; }
    expect(runs).toBeGreaterThanOrEqual(2); // a player can try again after a miss
  });
});

describe("playing the side operations in the app", () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); window.history.replaceState(null, "", "/#/city"); });
  const open = async (id: string, title: RegExp) => {
    localStorage.setItem(SAVE_KEY, JSON.stringify(doneSave(STORY)));
    window.history.replaceState(null, "", `/#/mission/${id}`); // the deep link opens the briefing (the map shows one district at a time)
    render(<App initialData={data} skipIntro />);
    await screen.findByRole("heading", { name: title });
    fireEvent.click(await screen.findByRole("button", { name: /Begin mission/ }));
  };

  it("O5 Hardware Shortage: a second sentinel is refused for lack of hardware, and the one that fits wins", async () => {
    await open("O5", /Hardware Shortage/);
    const m = by("O5");
    const wk = m.reference.winning_keys[0];
    const targets: number[] = m.outcomes[wk].targets;
    expect(screen.getByText(/Physical qubits/)).toBeInTheDocument();
    for (const q of targets) fireEvent.click(screen.getByRole("button", { name: new RegExp(`^q${q}: toggle sentinel`) }));
    const other = [0, 1, 2, 3].find((q) => !targets.includes(q))!;
    fireEvent.click(screen.getByRole("button", { name: new RegExp(`^q${other}: toggle sentinel`) }));
    expect(await screen.findByText(/only 5 physical qubits/)).toBeInTheDocument(); // refused: the hardware cannot host a second sentinel
    fireEvent.click(screen.getByRole("button", { name: /Execute/ }));
    await screen.findByText(/Goal met/);
  });

  it("D12 Operation Silent Circuit: an over-budget plan cannot be run, the winning plan can", async () => {
    await open("D12", /Operation Silent Circuit/);
    const m = by("D12");
    const sel = (i: number) => screen.getByLabelText("Sentinel placement", { selector: `#opt-${m.ui.systems[i].id}` });
    fireEvent.change(sel(0), { target: { value: "7" } }); fireEvent.change(sel(1), { target: { value: "7" } });
    expect(screen.getByText(/over the shared budget/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Execute plan/ })).toBeDisabled();
    const win = m.reference.winning_keys[0].split("#");
    win.forEach((o: string, i: number) => fireEvent.change(sel(i), { target: { value: o } }));
    expect(screen.getByRole("button", { name: /Execute plan/ })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: /Execute plan/ }));
    await screen.findByText(/Goal met/);
    expect(within(screen.getByRole("region", { name: /Per-system results/ })).getAllByRole("row")).toHaveLength(4); // header + three grids
  });

  it("M11 The Perfect Estimate: ZNE everywhere fails with a reason per day; the right method per day wins", async () => {
    await open("M11", /The Perfect Estimate/);
    const m = by("M11");
    const sel = (i: number) => screen.getByLabelText("Method", { selector: `#m-${m.ui.systems[i].id}` });
    for (let i = 0; i < 3; i++) fireEvent.change(sel(i), { target: { value: "zne3" } });
    fireEvent.click(screen.getByRole("button", { name: /Execute plan/ }));
    await screen.findByText(/Goal not met/);
    expect(screen.getAllByText(/too inaccurate/).length).toBeGreaterThanOrEqual(2);
    fireEvent.click(screen.getByRole("button", { name: "Adjust strategy" }));
    m.reference.winning_keys[0].split("#").forEach((meth: string, i: number) => fireEvent.change(sel(i), { target: { value: meth } }));
    fireEvent.click(screen.getByRole("button", { name: /Execute plan/ }));
    await screen.findByText(/Goal met/);
  });

  it("M12 Operation Lost Frequencies: shares above the night's limit disable the button", async () => {
    await open("M12", /Operation Lost Frequencies/);
    const m = by("M12");
    for (const s of m.ui.systems) fireEvent.change(screen.getByLabelText("Shots", { selector: `#sh-${s.id}` }), { target: { value: "8000" } });
    expect(screen.getByText(/shares add up to 24000/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Execute plan/ })).toBeDisabled();
    const [a, b, c] = m.reference.winning_keys[0].split("#").map((p: string) => p.split("|"));
    [a, b, c].forEach(([sh, me], i) => {
      fireEvent.change(screen.getByLabelText("Shots", { selector: `#sh-${m.ui.systems[i].id}` }), { target: { value: sh } });
      fireEvent.change(screen.getByLabelText("Calibration and method", { selector: `#me-${m.ui.systems[i].id}` }), { target: { value: me } });
    });
    fireEvent.click(screen.getByRole("button", { name: /Execute plan/ }));
    await screen.findByText(/Goal met/);
  });

  it("D7 Phantom Signal: a wrong labelling explains why, the exact labelling completes the mission", async () => {
    await open("D7", /Phantom Signal/);
    const m = by("D7");
    const label = (id: string, kind: string) => fireEvent.click(within(screen.getByRole("radiogroup", { name: `Label for suspect ${Number(id.slice(1)) + 1}` })).getByRole("radio", { name: new RegExp(`^${kind === "real" ? "Real fault" : kind === "phantom" ? "Phantom" : "Not consistent"}`) }));
    expect(screen.getByRole("button", { name: /Submit triage/ })).toBeDisabled();
    for (const c of m.ui.candidates) label(c.id, "real"); // label everything "real": wrong unless every suspect is real
    fireEvent.click(screen.getByRole("button", { name: /Submit triage/ }));
    await screen.findByText(/Goal not met/);
    expect(screen.getAllByText(/Not quite/).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Adjust strategy" }));
    fireEvent.click(screen.getByRole("button", { name: /Triage again/ }));
    for (const c of m.ui.candidates) label(c.id, m.reference.labels[c.id]);
    fireEvent.click(screen.getByRole("button", { name: /Submit triage/ }));
    await screen.findByText(/Goal met/);
    fireEvent.click(await screen.findByRole("button", { name: /Complete mission/ }));
    await screen.findByText(/MISSION COMPLETE/);
    expect(JSON.parse(localStorage.getItem(SAVE_KEY)!).completed.D7).toBeTruthy();
  });

  it("is locked until the story prerequisite is done (links cannot skip it)", async () => {
    window.history.replaceState(null, "", "/#/mission/D12");
    localStorage.setItem(SAVE_KEY, JSON.stringify(doneSave(["A1", "A2", "A3", "A4"])));
    render(<App initialData={data} skipIntro />);
    expect((await screen.findAllByText(/locked/i)).length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: /Begin mission/ })).not.toBeInTheDocument();
  });
});
