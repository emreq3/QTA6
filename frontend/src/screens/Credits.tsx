import { Panel } from "../components/common";
import { REPO_OWNER, REPO_URL, STUDIO_NAME, TEAM_MEMBERS } from "../config";
import { WORLD } from "../content/narrative";

const LIBS: [string, string, string][] = [
  ["Qiskit", "Apache-2.0", "circuits, transpilation"], ["Qiskit Aer", "Apache-2.0", "density-matrix and sampling simulation"], ["qiskit-paulice", "Apache-2.0", "spacetime Pauli checks"],
  ["Stim", "Apache-2.0", "stabilizer circuits and detector error models"], ["PyMatching", "Apache-2.0", "minimum-weight perfect matching"], ["NumPy / SciPy", "BSD-3-Clause", "numerics"],
  ["FastAPI / Pydantic / Uvicorn", "MIT / MIT / BSD-3-Clause", "optional live API"], ["React", "MIT", "interface"], ["Vite / Vitest / TypeScript", "MIT / MIT / Apache-2.0", "build and tests"],
];

export function Credits({ onClose }: { onClose: () => void }) {
  return (
    <div>
      <div className="row"><button onClick={onClose}>← Back</button><h2 style={{ margin: 0 }}>Credits</h2></div>
      <Panel title="QTA6 — Quantum City" accent="pink">
        <p>Built for <strong>QuantumGrad Qiskit Fall Fest 2026</strong> — Track: Beyond (Advanced) — <strong>McGill University Advanced Challenge</strong>: <em>Gamifying Quantum Error Detection, Mitigation and Correction</em>.</p>
        <p><img className="studio-emblem" src={`${import.meta.env.BASE_URL}brand/gtu-qos-games-emblem.svg`} alt="GTU QOS GAMES" width="56" height="56" /> <strong>QTA6: Quantum City — Created by {STUDIO_NAME}</strong></p>
        <h3>Developers and creators</h3>
        <ul>{TEAM_MEMBERS.map((name) => <li key={name}>{name}</li>)}</ul>
        <p>Gebze Technical University — Department of Physics, Türkiye</p>
        <p>Repository: <a href={REPO_URL} target="_blank" rel="noreferrer">{REPO_OWNER}/QTA6</a></p>
        <p className="muted small">QTA6 is an independent, original project. It is not affiliated with, endorsed by or derived from Rockstar Games, Take-Two Interactive or any Grand Theft Auto title; no assets, names, logos, typography or music from those works are used.</p>
      </Panel>
      <Panel title="Fiction and science">
        <p className="small">{WORLD.disclaimer}</p>
      </Panel>
      <Panel title="AI assistance disclosure" accent="orange">
        <p className="small">The team provided the game concept, creative direction, story and mission goals, UI/UX decisions, technical requirements and project management. An AI coding assistant contributed substantially to implementation, procedural artwork, sound synthesis, debugging, documentation, test automation and numerical/browser validation. These automated checks do not constitute independent scientific peer review. No quantum-hardware execution is reported. See the README and docs/ai_assistance.md for attribution and evidence limits.</p>
      </Panel>
      <Panel title="Scientific libraries and licenses">
        <div className="tbl-wrap" tabIndex={0} role="region" aria-label="Libraries and licenses (scrollable)"><table className="tbl"><thead><tr><th>Library</th><th>License</th><th>Used for</th></tr></thead><tbody>{LIBS.map(([a, b, c]) => <tr key={a}><td>{a}</td><td>{b}</td><td>{c}</td></tr>)}</tbody></table></div>
      </Panel>
      <Panel title="Assets">
        <ul className="small">
          <li><strong>Artwork:</strong> original procedural SVG generated for this project (logo, skylines, district scenes, city map, character portraits, icons).</li>
          <li><strong>Opening sequence:</strong> four original stylized illustrations of historical physicists (Niels Bohr, Richard Feynman, John Stewart Bell, Peter Shor) with backdrops of their ideas, drawn as vector art. No photograph is embedded or traced; public-domain and Creative-Commons reference photographs were looked at for likeness only (provenance in <code>docs/portrait_provenance.md</code>). The portraits are artistic interpretations; the scientists and their institutions have not endorsed this game.</li>
          <li><strong>Audio:</strong> original music and sounds synthesised at runtime with the Web Audio API; no samples. The 90 BPM opening and menu track is an original funk-inspired composition and does not reproduce any existing piece.</li>
          <li><strong>Fonts:</strong> Orbitron, Rajdhani, Inter and JetBrains Mono, bundled under the SIL Open Font License 1.1 (via the <code>@fontsource</code> packages).</li>
          <li><strong>Project license:</strong> no license has been chosen for this repository yet; until one is added, all rights are reserved by the project owner. See <code>docs/asset_manifest.md</code>.</li>
        </ul>
      </Panel>
    </div>
  );
}
