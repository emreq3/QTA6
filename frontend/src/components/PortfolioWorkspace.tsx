import { useMemo, useState } from "react";
import type { Json } from "../engine";
import { Icon } from "../art";
import { ScientificText } from "../math";
import { useGame } from "../store";
import { CircuitView } from "./CircuitView";
import { Details, Metric, Panel, ResultPanel, f3 } from "./common";

// Portfolio missions (D12 Operation Silent Circuit, M11 The Perfect Estimate, M12 Operation Lost Frequencies): one execution runs a plan that spans several independent
// systems under one shared budget. Every plan was precomputed from engine results (see qta6.scenarios.phase6); the rows of `outcomes` hold only the plan's totals and
// verdicts, the per-system numbers live once in `ui.systems[*]`.
type Sel = Record<string, { option?: string; method?: string; shots?: number }>;

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

function initial(ui: Json): Sel {
  const s: Sel = {};
  for (const sys of ui.systems as Json[]) {
    if (ui.plan_kind === "detection") s[sys.id] = { option: "0" };
    else if (ui.plan_kind === "mitigation") s[sys.id] = { method: Object.keys(ui.methods)[0] };
    else s[sys.id] = { shots: ui.shares[0], method: Object.keys(ui.methods)[0] };
  }
  return s;
}

const keyOf = (ui: Json, sel: Sel) => (ui.systems as Json[]).map((s) => (ui.plan_kind === "detection" ? sel[s.id].option : ui.plan_kind === "mitigation" ? sel[s.id].method : `${sel[s.id].shots}|${sel[s.id].method}`)).join("#");

export function PortfolioWorkspace() {
  const { mission, run, last, state, wallet } = useGame();
  const ui = mission!.ui as Json;
  const systems: Json[] = ui.systems;
  const [sel, setSel] = useState<Sel>(() => initial(ui));
  const key = keyOf(ui, sel);
  const row: Json | undefined = mission!.outcomes[key];
  const out: Json | null = last && last.per_system ? last : null;
  const set = (id: string, patch: Sel[string]) => setSel((s) => ({ ...s, [id]: { ...s[id], ...patch } }));
  const canRun = state === "strategy_configuration" && !!wallet;

  // what the plan would use, computed from the per-system options (exact sums of precomputed numbers)
  const preview = useMemo(() => {
    if (ui.plan_kind === "detection") {
      const picks = systems.map((s) => s.options[sel[s.id].option!]);
      return { ancillas: picks.reduce((a, p) => a + p.ancillas, 0), gates: picks.reduce((a, p) => a + p.extra_two_qubit_gates, 0) };
    }
    if (ui.plan_kind === "allocation") return { shots: systems.reduce((a, s) => a + sel[s.id].shots!, 0) };
    return { shots: ui.total_shots };
  }, [sel, ui, systems]);
  const over = ui.plan_kind === "detection" ? preview.ancillas! > ui.caps.ancillas || preview.gates! > ui.caps.extra_gates : ui.plan_kind === "allocation" ? preview.shots! > ui.cap_total : false;
  const afford = !row ? false : !wallet || !(() => { // the wallet stays the single source of truth; this only pre-checks to disable the button with a reason
    const u = row.units as Record<string, number>;
    return Object.entries(u).some(([k, v]) => k in wallet.caps && (wallet.used[k] ?? 0) + v > wallet.caps[k] + 1e-9);
  })();

  const result: Json | null = out && { ...out, conditions: out.conditions.map((c: Json) => ({ ...c, text: ui.condition_text[c.id] })), explanation: { ...ui.explanation, plain: out.explanation.plain } };

  return (
    <div className="grid2">
      <div>
        <Panel title={ui.plan_kind === "detection" ? "Repair three grids under one budget" : ui.plan_kind === "mitigation" ? "One method per measurement day" : "Allocate the night's shots across the stations"} accent="purple">
          {ui.plan_kind === "detection" && (
            <p className="budget-line" aria-live="polite"><strong>Shared budget</strong> sentinels {preview.ancillas} / {ui.caps.ancillas} · extra two-qubit gates {preview.gates} / {ui.caps.extra_gates}</p>
          )}
          {ui.plan_kind === "allocation" && <p className="budget-line" aria-live="polite"><strong>Shots tonight</strong> {preview.shots} / {ui.cap_total}</p>}
          {ui.plan_kind === "mitigation" && <p className="budget-line"><strong>Shots per execution</strong> {ui.total_shots} (the shot allowance covers a few executions)</p>}
          {systems.map((s) => (
            <fieldset key={s.id} className="sys-card" style={{ border: "1px solid #D9CFF7", borderRadius: 10, padding: "8px 12px", marginBottom: 10 }}>
              <legend><strong>{s.name}</strong></legend>
              <p className="muted small">{s.blurb} <span className="mono">{s.noise}</span></p>
              {ui.plan_kind === "detection" && (
                <>
                  <CircuitView gates={s.payload_gates} nData={s.n} selected={s.options[sel[s.id].option!].targets} />
                  <div className="ctl"><label htmlFor={`opt-${s.id}`}>Sentinel placement</label>
                    <select id={`opt-${s.id}`} value={sel[s.id].option} onChange={(e) => set(s.id, { option: e.target.value })}>
                      {Object.keys(s.options).sort((a, b) => Number(a) - Number(b)).map((k) => <option key={k} value={k}>{s.options[k].label} ({plural(s.options[k].ancillas, "ancilla")})</option>)}
                    </select></div>
                  <p className="small">With this choice: fidelity {f3(s.options[sel[s.id].option!].fidelity)}, acceptance {f3(s.options[sel[s.id].option!].acceptance, 3)}, +{s.options[sel[s.id].option!].extra_two_qubit_gates} two-qubit gates.</p>
                </>
              )}
              {ui.plan_kind === "mitigation" && (
                <>
                  <p className="small">{s.total} shots today · readout error {f3(s.readout_error.p01, 3)} / {f3(s.readout_error.p10, 3)} · two-qubit gate error {f3(s.gate_error_p2, 3)}</p>
                  <div className="ctl"><label htmlFor={`m-${s.id}`}>Method</label>
                    <select id={`m-${s.id}`} value={sel[s.id].method} onChange={(e) => set(s.id, { method: e.target.value })}>
                      {Object.entries<string>(ui.methods).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                    </select></div>
                </>
              )}
              {ui.plan_kind === "allocation" && (
                <>
                  <p className="small">Precision target: RMSE ≤ {s.target_rmse} · readout error {f3(s.readout_error.p01, 3)} / {f3(s.readout_error.p10, 3)} · two-qubit gate error {f3(s.gate_error_p2, 3)}</p>
                  <div className="row">
                    <div className="ctl"><label htmlFor={`sh-${s.id}`}>Shots</label>
                      <select id={`sh-${s.id}`} value={sel[s.id].shots} onChange={(e) => set(s.id, { shots: Number(e.target.value) })}>
                        {ui.shares.map((x: number) => <option key={x} value={x}>{x} shots</option>)}
                      </select></div>
                    <div className="ctl"><label htmlFor={`me-${s.id}`}>Calibration and method</label>
                      <select id={`me-${s.id}`} value={sel[s.id].method} onChange={(e) => set(s.id, { method: e.target.value })}>
                        {Object.entries<string>(ui.methods).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                      </select></div>
                  </div>
                </>
              )}
            </fieldset>
          ))}
          {over && <p className="bad" role="status"><Icon name="cross" /> {ui.plan_kind === "detection" ? "This plan is over the shared budget: use fewer sentinels or fewer extra gates." : `The shares add up to ${preview.shots} shots; the night allows ${ui.cap_total}.`}</p>}
          {!over && row && !afford && <p className="bad" role="status"><Icon name="cross" /> Not enough of the mission's resources left for this plan.</p>}
          <button className="primary" disabled={!canRun || over || !row || !afford} onClick={() => run(key)}><Icon name="play" /> Execute plan</button>
        </Panel>
      </div>
      <div>
        {out ? (
          <Panel title="Outcome: each system judged against its own target" accent="cyan">
            {ui.plan_kind === "detection" && (
              <div className="metrics three">
                <Metric label="city fidelity $F_{\mathrm{city}}$" value={f3(out.totals.fidelity, 4)} tone={out.conditions.find((c: Json) => c.id === "fidelity")?.met ? "good" : "bad"} hint={`target ${ui.targets.fidelity}`} />
                <Metric label="city acceptance $\kappa_{\mathrm{city}}$" value={f3(out.totals.acceptance, 4)} tone={out.conditions.find((c: Json) => c.id === "acceptance")?.met ? "good" : "bad"} hint={`target ${ui.targets.acceptance}`} />
                <Metric label="plan cost" value={`${f3(out.totals.credits, 1)} credits`} tone={out.conditions.find((c: Json) => c.id === "credits")?.met ? "good" : "bad"} hint={`allowance ${ui.targets.credits}`} />
              </div>
            )}
            {ui.plan_kind === "mitigation" && (
              <div className="metrics three">
                <Metric label="days handled well" value={`${out.conditions.filter((c: Json) => c.met).length} / ${out.conditions.length}`} tone={out.success ? "good" : "warn"} />
                <Metric label="mean QPU time" value={`${f3(out.totals.qpu_time, 2)}×`} hint="relative to one unmitigated run" />
                <Metric label="shots used" value={out.totals.shots} />
              </div>
            )}
            {ui.plan_kind === "allocation" && (
              <div className="metrics three">
                <Metric label="stations on target" value={`${out.conditions.filter((c: Json) => c.met).length} / ${out.conditions.length}`} tone={out.success ? "good" : "warn"} />
                <Metric label="shots used" value={`${out.totals.shots} / ${out.totals.cap}`} />
                <Metric label="score" value={out.score} />
              </div>
            )}
            <div className="tbl-wrap" tabIndex={0} role="region" aria-label="Per-system results (scrollable)"><table className="tbl">
              <thead>{ui.plan_kind === "detection" ? <tr><th>grid</th><th>sentinels</th><th>fidelity</th><th>acceptance</th><th>extra gates</th></tr>
                : ui.plan_kind === "mitigation" ? <tr><th>day</th><th>method</th><th>RMSE</th><th>best RMSE</th><th>× best MSE</th><th>QPU time</th><th>verdict</th></tr>
                  : <tr><th>station</th><th>shots · method</th><th>RMSE</th><th>target</th><th>on target</th></tr>}</thead>
              <tbody>
                {out.per_system.map((p: Json) => {
                  const s = systems.find((x) => x.id === p.id)!;
                  if (ui.plan_kind === "detection") {
                    const o = s.options[p.option];
                    return <tr key={p.id}><td>{s.name}</td><td>{o.label}</td><td>{f3(o.fidelity)}</td><td>{f3(o.acceptance)}</td><td>{o.extra_two_qubit_gates}</td></tr>;
                  }
                  if (ui.plan_kind === "mitigation") {
                    const e = s.table[p.method];
                    return <tr key={p.id}><td>{s.name}</td><td>{e.label}</td><td>{f3(e.rmse, 4)}</td><td>{f3(s.best_rmse, 4)}</td><td>{f3(e.mse_ratio_to_best, 2)}</td><td>{f3(e.qpu_time, 2)}×</td>
                      <td>{e.correct ? <><Icon name="check" /> accurate and lean</> : e.accurate ? <><Icon name="cross" /> accurate, not lean</> : <><Icon name="cross" /> too inaccurate</>}</td></tr>;
                  }
                  const e = s.table[`${p.shots}|${p.method}`];
                  return <tr key={p.id}><td>{s.name}</td><td>{e.label}</td><td>{f3(e.rmse, 4)}</td><td>{s.target_rmse}</td><td>{e.met ? <><Icon name="check" /> yes</> : <><Icon name="cross" /> no</>}</td></tr>;
                })}
              </tbody></table></div>
            <Details>
              {ui.plan_kind === "detection" && <p className="muted small">Combined values are exact products (see the explanation): ancillas {out.totals.ancillas}, extra gates {out.totals.extra_gates}, raw shots for 2000 accepted {out.totals.shots}. Reference plans (all evaluated exhaustively): one sentinel on every grid reaches F = {f3(mission!.reference.baselines.one_sentinel_per_grid.fidelity, 4)} (misses the target), a per-ancilla greedy plan reaches F = {f3(mission!.reference.baselines.greedy_per_ancilla.fidelity, 4)}, and the best fidelity with no budget at all is {f3(mission!.reference.baselines.no_budget_best_fidelity.fidelity, 4)} at acceptance {f3(mission!.reference.baselines.no_budget_best_fidelity.acceptance, 3)}.</p>}
              {ui.plan_kind === "mitigation" && <p className="muted small"><ScientificText text={`Every number comes from ${mission!.reference.trials} seeded Monte-Carlo trials per method and day. A method is “accurate” if its MSE is within ${ui.tolerance}× of the best of the five; among the accurate ones the leanest has the least QPU time, then the fewest calibration shots. Monte-Carlo noise of the MSE estimate is about ±6%, well inside the tolerance.`} /></p>}
              {ui.plan_kind === "allocation" && <p className="muted small">Every entry is a seeded Monte-Carlo estimate ({mission!.reference.trials} trials). Reference: no equal split of the shots reaches all three targets ({mission!.reference.baselines.equal_split.note}).</p>}
            </Details>
          </Panel>
        ) : (
          <Panel title="Outcome"><p className="muted">Choose a setting for every system and press Execute plan. Results are precomputed from the scientific engine; plans you have not run are not shown.</p></Panel>
        )}
        {result && <ResultPanel outcome={result} />}
      </div>
    </div>
  );
}
