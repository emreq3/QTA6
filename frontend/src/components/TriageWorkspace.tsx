import { useState } from "react";
import type { Json } from "../engine";
import { Icon } from "../art";
import { useGame } from "../store";
import { CircuitView, type FaultMarker } from "./CircuitView";
import { Details, Metric, Panel, ResultPanel, f3 } from "./common";

// D7 Phantom Signal: one alarm, several suspect faults. The player labels every suspect as "not consistent with the alarm", a "real fault" (the data is damaged)
// or a "phantom" (the alarm is raised but the data is intact). The truth comes from exact noiseless fault injection computed with Qiskit ahead of time.
const TONE: Record<string, FaultMarker["tone"]> = { inconsistent: "inconsistent", real: "real", phantom: "phantom" };

export function TriageWorkspace() {
  const { mission, submitTriage, last, state } = useGame();
  const ui = mission!.ui as Json;
  const cands: Json[] = ui.candidates;
  const choices: { id: string; label: string }[] = ui.choices;
  const [labels, setLabels] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const fired = (ui.observed_syndrome as number[]).map((b, i) => (b ? i : -1)).filter((i) => i >= 0);
  const res: Json | null = last && last.revealed?.labels ? last : null;
  const canSubmit = state === "strategy_configuration" && cands.every((c) => labels[c.id]);
  const markers: FaultMarker[] = cands.map((c, i) => ({ id: c.id, n: i + 1, qubit: c.qubit, after: c.after_instruction, label: `Suspect ${i + 1}: ${c.label}`,
    tone: done && res ? TONE[res.revealed.labels[c.id]] : "none" }));
  const answered = Object.keys(labels).length;
  return (
    <div className="grid2">
      <div>
        <Panel title="Protected circuit — an alarm has fired" accent="purple">
          <CircuitView gates={ui.circuit_gates} nData={ui.n_data} nAncilla={ui.ancillas.length} fired={fired} markers={markers} />
          <p>Observed syndrome: {ui.observed_syndrome.map((b: number, i: number) => <span key={i} className={b ? "chip hot" : "chip"} style={{ marginRight: 6 }}>{b ? "▲" : "·"} check {i}: {b ? "FIRED" : "quiet"}</span>)}</p>
          <p className="muted small">The numbered diamonds mark where each suspect fault would strike. Colours appear only after you submit: green = phantom, red = real, grey = not consistent.</p>
        </Panel>
        <Details title="Scientific details: how often is an alarm a phantom?">
          <p className="muted small">Exact noisy simulation (Qiskit Aer density matrix) of this protected circuit under three synthetic noise scenarios. “Phantom share” is the probability that the data qubits of a <em>discarded</em> shot were still in the intended state.</p>
          <div className="tbl-wrap" tabIndex={0} role="region" aria-label="Alarm statistics per noise scenario (scrollable)"><table className="tbl"><thead><tr><th>scenario</th><th>shots discarded</th><th>phantom share of discarded shots</th></tr></thead>
            <tbody>{ui.scenarios.map((s: Json) => <tr key={s.profile}><td>{s.profile.replace(/_/g, " ")}</td><td>{f3(100 * s.rejected, 1)} %</td><td>{f3(100 * s.phantom_share, 1)} %</td></tr>)}</tbody></table></div>
          <p className="muted small">Of the {ui.all_consistent.total} single faults that can raise exactly this alarm, {ui.all_consistent.real} damage the data and {ui.all_consistent.phantom} do not ({ui.all_consistent.phantom_from_check} of those are faults of the checking circuitry itself; {ui.all_consistent.real_from_check} faults of the checking circuitry damage the data).</p>
        </Details>
      </div>
      <div>
        <Panel title={`Triage the suspects (${answered} of ${cands.length} labelled)`}>
          <ol className="suspects" style={{ paddingLeft: 0, listStyle: "none" }}>
            {cands.map((c, i) => {
              const truth: string | undefined = done && res ? res.revealed.labels[c.id] : undefined;
              const wrong = truth !== undefined && labels[c.id] !== truth;
              return (
                <li key={c.id} style={{ marginBottom: 10 }}>
                  <fieldset disabled={done} style={{ border: "1px solid #D9CFF7", borderRadius: 8, padding: "6px 10px" }}>
                    <legend><strong>Suspect {i + 1}</strong>: <span className="mono small">{c.label}</span></legend>
                    <div className="row" role="radiogroup" aria-label={`Label for suspect ${i + 1}`}>
                      {choices.map((ch) => (
                        <label key={ch.id} className="radio"><input type="radio" name={`s-${c.id}`} checked={labels[c.id] === ch.id} onChange={() => setLabels((l) => ({ ...l, [c.id]: ch.id }))} /> {ch.label}</label>
                      ))}
                    </div>
                    {truth !== undefined && (
                      <p className={wrong ? "bad small" : "ok small"} role="status"><Icon name={wrong ? "cross" : "check"} /> {wrong ? `Not quite: this one is “${choices.find((x) => x.id === truth)?.label}”. ` : "Correct. "}{res!.revealed.reasons[c.id]}</p>
                    )}
                  </fieldset>
                </li>
              );
            })}
          </ol>
          <div className="row">
            <button className="primary" disabled={!canSubmit || done} onClick={() => { const r = submitTriage(labels); if (r) setDone(true); }}><Icon name="play" /> Submit triage</button>
            {done && state === "strategy_configuration" && <button onClick={() => { setDone(false); setLabels({}); }}><Icon name="reset" /> Triage again</button>}
          </div>
          {res && <div className="metrics three"><Metric label="labels right" value={`${res.correct} / ${res.total}`} tone={res.success ? "good" : "warn"} /><Metric label="score" value={res.score} /></div>}
        </Panel>
        {res && <ResultPanel outcome={res} />}
      </div>
    </div>
  );
}
