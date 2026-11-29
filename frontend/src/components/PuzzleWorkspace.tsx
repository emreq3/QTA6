import { useMemo, useState } from "react";
import { Icon } from "../art";
import { BlochSphere } from "./BlochSphere";
import { LiveHistogram } from "./LiveHistogram";
import { Panel, ResultPanel } from "./common";
import type { Json } from "../engine";
import { type Cell, emptyGrid, evaluatePuzzle, gridToOps } from "../puzzle";
import { bits, bloch, probabilities, run } from "../qsim";
import { useGame } from "../store";

/** Circuit-puzzle workspace (Quantum Circuit Puzzle): the circuit board and the live Bloch sphere(s) fill the screen. The state after the player's gates is computed
 *  LIVE by the exact state-vector simulator, so the fidelity, the Bloch vectors and the correlations are always the true values; only "Run" counts as an attempt. */
export function PuzzleWorkspace() {
  const { mission, submitCircuit, last, state, solved } = useGame();
  const ui = mission!.ui as Json;
  const n: number = ui.n_qubits, cols: number = ui.columns;
  const instances: Json[] = ui.instances;
  const [idx, setIdx] = useState(0);
  const [grids, setGrids] = useState<Record<string, Cell[][]>>({});
  const [past, setPast] = useState<Record<string, Cell[][][]>>({});
  const [armed, setArmed] = useState<string | null>(null);
  const inst = instances[idx];
  const grid = grids[inst.id] ?? emptyGrid(n, cols);
  const ops = useMemo(() => gridToOps(grid), [grid]);
  const st = useMemo(() => run(n, ops), [n, ops]);
  const live = useMemo(() => evaluatePuzzle(n, ops, inst), [n, ops, inst]);
  const probs = useMemo(() => probabilities(st), [st]);
  const exact: Record<string, number> = Object.fromEntries(probs.map((p, i) => [bits(i, n), Math.round(p * 10000)]));
  const playing = state === "strategy_configuration";
  const targetVec = useMemo(() => { // the Bloch vector of a one-qubit target, from its amplitudes
    if (n !== 1) return null;
    const a = { re: inst.target.re[0], im: inst.target.im[0] }, b = { re: inst.target.re[1], im: inst.target.im[1] };
    return { x: 2 * (a.re * b.re + a.im * b.im), y: 2 * (a.re * b.im - a.im * b.re), z: a.re * a.re + a.im * a.im - b.re * b.re - b.im * b.im };
  }, [n, inst]);

  const commit = (g: Cell[][]) => { setPast((p) => ({ ...p, [inst.id]: [...(p[inst.id] ?? []), grid] })); setGrids((x) => ({ ...x, [inst.id]: g })); };
  const place = (r: number, c: number, gate: string) => {
    const g = grid.map((row) => [...row]);
    if (gate === "CNOT") { if (n < 2 || g[0][c] || g[1][c]) return; g[r][c] = "⊕"; g[1 - r][c] = "•"; }
    else { if (g[r][c] || g.some((row) => row[c] === "•")) return; g[r][c] = gate; }
    commit(g);
  };
  const remove = (r: number, c: number) => { const g = grid.map((row) => [...row]); if (g[r][c] === "•" || g[r][c] === "⊕") g.forEach((row) => { row[c] = null; }); else g[r][c] = null; commit(g); };
  const onCell = (r: number, c: number) => { if (grid[r][c]) remove(r, c); else if (armed) place(r, c, armed); };
  const undo = () => { const h = past[inst.id] ?? []; if (!h.length) return; setGrids((x) => ({ ...x, [inst.id]: h[h.length - 1] })); setPast((p) => ({ ...p, [inst.id]: h.slice(0, -1) })); };
  const clear = () => commit(emptyGrid(n, cols));
  const cellLabel = (r: number, c: number) => `qubit ${r}, step ${c + 1}: ${grid[r][c] === "•" ? "CNOT control" : grid[r][c] === "⊕" ? "CNOT target" : grid[r][c] ?? "empty"}`;
  const out: Json | null = last && last.instance !== undefined ? last : null;

  return (
    <div>
      <div role="tablist" aria-label="Targets" className="district-tabs">
        {instances.map((i, k) => <button key={i.id} role="tab" aria-selected={idx === k} className={`tab ${idx === k ? "on" : ""}`} onClick={() => setIdx(k)}>{k + 1}. {i.title}{solved[i.id] ? " ✓" : ""}</button>)}
      </div>
      <div className="puzzle-stage">
        <Panel title={`Target ${idx + 1} of ${instances.length}: ${inst.title}`} accent="purple" className="puzzle-main">
          <p><strong>Goal.</strong> {inst.goal}</p>
          <p className="muted small">{inst.why}</p>
          <div className="puzzle-spheres" role="group" aria-label="Quantum state">
            {Array.from({ length: n }, (_, q) => <div key={q}><BlochSphere label={n === 1 ? "Your qubit (arrow) and the target (blue)" : `Qubit ${q}`} vec={bloch(st, q)} ideal={q === 0 ? targetVec : null} radius={0} /></div>)}
          </div>
          <div className="metrics">
            <div className="metric"><div className="mv">{(100 * live.fidelity).toFixed(2)} %</div><div className="ml">fidelity with the target (live, exact)</div></div>
            <div className="metric"><div className="mv">{live.gates} / {inst.par}</div><div className="ml">gates / par</div></div>
            {live.correlations && <div className="metric"><div className="mv">{live.correlations.ZZ.toFixed(2)} · {live.correlations.XX.toFixed(2)}</div><div className="ml">⟨ZZ⟩ · ⟨XX⟩ correlations</div></div>}
          </div>
          <div className="bar" role="progressbar" aria-label="Fidelity with the target" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(100 * live.fidelity)}><i style={{ width: `${100 * live.fidelity}%` }} /></div>
          <p role="status" className={live.solved ? "ok" : "muted"}>{live.solved ? `This circuit reaches the target${live.gates <= inst.par ? " at par" : `, ${live.gates - inst.par} over par`}. Press Run to check it.` : "Not at the target yet."}{live.redundant > 0 && ` ${live.redundant} gate pair${live.redundant === 1 ? "" : "s"} cancel${live.redundant === 1 ? "s" : ""} itself.`}</p>
        </Panel>
        <Panel title="Circuit board" accent="cyan" className="puzzle-board">
          <div className="row" role="group" aria-label="Gate palette">
            {(ui.gates as string[]).map((g) => (
              <button key={g} className={`tab ${armed === g ? "on" : ""}`} aria-pressed={armed === g} disabled={!playing} draggable onDragStart={(e) => { e.dataTransfer.setData("text/plain", g); setArmed(g); }} onClick={() => setArmed(armed === g ? null : g)}>{g}</button>))}
          </div>
          <div className="lab-grid" role="group" aria-label={`Circuit: ${n} qubit wire${n === 1 ? "" : "s"}, ${cols} steps from left to right`}>
            {Array.from({ length: n }, (_, r) => (
              <div key={r} className="lab-wire"><span className="mono lab-q">q{r}</span>
                {Array.from({ length: cols }, (_, c) => (
                  <button key={c} className={`lab-cell ${grid[r][c] ? "full" : ""}`} aria-label={cellLabel(r, c)} disabled={!playing} onClick={() => onCell(r, c)}
                    onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const g = e.dataTransfer.getData("text/plain"); if (g) place(r, c, g); }}>{grid[r][c] ?? ""}</button>))}
              </div>))}
          </div>
          <p className="muted small">Drag a gate onto a wire, or click a gate and then an empty spot (this also works with a keyboard and on touch screens). Click a placed gate to remove it.{n > 1 ? " CNOT: place it on the target wire; the control appears on the other wire." : ""}</p>
          <div className="row">
            <button className="primary" disabled={!playing || ops.length === 0} onClick={() => submitCircuit(inst.id, ops)}><Icon name="play" /> Run</button>
            <button disabled={!playing || !(past[inst.id] ?? []).length} onClick={undo}><Icon name="undo" /> Undo</button>
            <button disabled={!playing} onClick={clear}><Icon name="reset" /> Clear</button>
          </div>
        </Panel>
        {n > 1 && <Panel title="Measurement probabilities (exact)" accent="pink"><LiveHistogram counts={exact} order={Array.from({ length: 1 << n }, (_, i) => bits(i, n))} caption="Exact probabilities (per 10000)" note="from the state vector; no sampling" /></Panel>}
      </div>
      {out && <ResultPanel outcome={out} />}
    </div>
  );
}
