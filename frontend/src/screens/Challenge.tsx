import { useMemo } from "react";
import { Icon } from "../art";
import { Panel } from "../components/common";
import { safeStorage } from "../engine";
import { PUZZLES } from "../qsim";
import { useGame } from "../store";
import { useUi } from "../ui";

const LAB_KEY = "qta6.lab";
const CRISIS_KEY = "qta6.crisis.best"; // written by the Crisis mode screen
/** Challenge Mode: skill challenges that are independent of the story. Records are LOCAL to this browser (there is no server, so there is no leaderboard and none is
 *  pretended). The Minimal Circuit Challenge and Crisis Mode exist; the other five are listed honestly as not built. */
export function Challenge({ onClose }: { onClose: () => void }) {
  const { open } = useUi();
  const { campaignProgress } = useGame();
  const records = useMemo<Record<string, number>>(() => { try { return JSON.parse(safeStorage()?.getItem(LAB_KEY) ?? "{}"); } catch { return {}; } }, []);
  const timed = Object.values(campaignProgress.completed).filter((r) => r.challenge).length;
  const stars = PUZZLES.reduce((a, p) => a + (records[p.id] ?? 0), 0);
  const crisisBest = useMemo(() => { try { return Number(safeStorage()?.getItem(CRISIS_KEY) ?? 0) || 0; } catch { return 0; } }, []);
  return (
    <div>
      <div className="row"><button onClick={onClose}>← Back</button><h2 style={{ margin: 0 }}>Challenge Mode</h2></div>
      <p className="muted small">Skill challenges outside the story, with exact simulation and no time pressure unless you ask for it. Your records are <strong>local to this browser</strong>: there is no server, so there is no global leaderboard.</p>
      <Panel title="Minimal Circuit Challenge" accent="purple">
        <p>Reach a target quantum state with as few gates as possible. Every check is an exact state-vector simulation; par is the true minimum number of gates.</p>
        <div className="metrics">
          <div className="metric"><div className="mv">{stars} / {3 * PUZZLES.length}</div><div className="ml">stars on {PUZZLES.length} circuit puzzles (3 stars = at or under par)</div></div>
          <div className="metric"><div className="mv">{timed}</div><div className="ml">missions finished inside their optional timed challenge</div></div>
        </div>
        <ul className="small">{PUZZLES.map((p) => <li key={p.id}>{p.title}: {"★".repeat(records[p.id] ?? 0)}{"☆".repeat(3 - (records[p.id] ?? 0))} <span className="muted">par {p.par}</span></li>)}</ul>
        <div className="row"><button className="primary" onClick={() => open("lab")}><Icon name="chip" /> Open the Circuit Lab puzzles</button></div>
      </Panel>
      <Panel title="Crisis Mode" accent="purple">
        <p>Keep three districts running for several rounds on one shared pool of qubits and shots. The noise drifts every round and the calibration ages; every outcome is the engine's precomputed result under the true noise of that round.</p>
        <div className="metrics">
          <div className="metric"><div className="mv">{crisisBest}</div><div className="ml">best number of district-rounds kept running</div></div>
        </div>
        <div className="row"><button className="primary" onClick={() => open("crisis")}><Icon name="warn" /> Start Crisis Mode</button></div>
      </Panel>
      <Panel title="Other challenges">
        <ul className="small">
          {["Precision Challenge (best statistical precision on a fixed measurement budget)", "Error Hunter Challenge (consistent error hypotheses from syndrome patterns)", "Surface Code Challenge (decoding at several lattice sizes)", "Resource Master Challenge (multi-objective optimisation)", "Quantum Engineer Challenge (detection, mitigation and correction together)"]
            .map((t) => <li key={t}>{t}: <strong>not built yet</strong></li>)}
        </ul>
        <p className="muted small">Each of them needs validated scenarios with fixed seeds before it can be offered; they are listed so that nothing here is mistaken for a finished feature.</p>
      </Panel>
    </div>
  );
}
