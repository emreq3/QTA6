<p align="center"><img src="frontend/public/brand/gtu-qos-games-logo.svg" alt="GTU QOS GAMES" width="220" /></p>

# QTA6: Quantum City

**Created by GTU QOS GAMES · Gebze Technical University, Department of Physics, Türkiye**

[**Play Now**](https://emreq3.github.io/QTA6/) · [**Quick Demo**](https://emreq3.github.io/QTA6/#/demo) · [Project report](submission/project_writeup.pdf) · [Competition presentation](submission/presentation/QTA6_presentation.pdf)

## Project Overview

QTA6 is a browser-based quantum strategy game set in Quantum City in 2046. As engineer Alex Morgan, the player restores a fictional city's failing systems by detecting, mitigating and correcting quantum errors within qubit, shot, round and credit budgets. Its campaign contains **6 districts, 37 main-story missions and 8 optional side operations: 45 implemented missions in total**. A separate **6-mission Quick Demo** introduces the core ideas without changing the campaign save.

The campaign replays scientifically labelled, precomputed simulation results. Circuit Lab and circuit puzzles additionally run exact state-vector calculations in the browser. The fictional city is not a claim about present-day quantum infrastructure. **No quantum-hardware execution is claimed.**

## Play Now

- **Game:** https://emreq3.github.io/QTA6/
- **Quick Demo:** https://emreq3.github.io/QTA6/#/demo
- No installation, terminal, account or Python is needed to play the online campaign. Progress is stored locally; Settings offers save-file export/import.
- The optional live-science Sandbox requires the Python API; GitHub Pages does not run that backend. The game explains this distinction.

GitHub Pages deployment and its Chromium/Firefox/WebKit live checks passed for the UI release in [this workflow run](https://github.com/emreq3/QTA6/actions/runs/46274137998). This is deployment evidence, not an availability guarantee. Direct live-site requests from the current documentation workspace are blocked by its network policy; the linked run supplies the recorded live verification. Deployment state is recorded by the linked Actions runs; local checks alone do not publish an update.

| Play | Quick Demo |
|---|---|
| ![Game QR](frontend/public/brand/qr-game.png) | ![Demo QR](frontend/public/brand/qr-demo.png) |

Both PNG and SVG QR codes are decoded back to the exact game/demo URLs during documentation verification. [QR verification](results/documentation/qr_verification.json).

## Gameplay Preview

**[▶ Watch the one-minute gameplay trailer](https://emreq3.github.io/QTA6/video.html)** — English captions, original game music and real footage of the current 45-mission build.

[![QTA6: Quantum City gameplay trailer](frontend/public/media/QTA6_teaser.webp)](https://emreq3.github.io/QTA6/video.html)

**[▶ Full walkthrough demo (2:44)](submission/demo/QTA6_walkthrough.mp4)**: the updated interface, Quick Demo missions, Crisis Mode, Fault Lab, Circuit Lab and the Codex, with English captions.

[Download MP4](submission/demo/QTA6_teaser.mp4) · [English captions](submission/demo/QTA6_teaser.srt) · [Capture and editing notes](submission/demo/README.md) · [Archival branch demo (2:08)](submission/demo/QTA6_demo.mp4)


The following are **real captures of the current local production build**, not mock-ups or screenshots claimed to be from the live site. [Capture manifest](docs/screenshots/current/manifest.json).

| Screen | Current production capture |
|---|---|
| Studio ident — original GTU QOS GAMES PRESENTS, 2.5-second fade | ![Studio](docs/screenshots/current/intro-studio.webp) |
| Niels Bohr — 25% | ![Bohr](docs/screenshots/current/intro.webp) |
| Richard Feynman — 50% | ![Feynman](docs/screenshots/current/intro-feynman.webp) |
| John Bell — 75% | ![Bell](docs/screenshots/current/intro-bell.webp) |
| Peter Shor — 100% | ![Shor](docs/screenshots/current/intro-shor.webp) |
| Main menu | ![Main menu](docs/screenshots/current/menu.webp) |
| Six-district city map | ![City map](docs/screenshots/current/city.webp) |
| Q-PHONE | ![Q-PHONE](docs/screenshots/current/qphone.webp) |
| Detection mission | ![Detection mission](docs/screenshots/current/detection.webp) |
| Fixed-budget mitigation | ![Mitigation mission](docs/screenshots/current/mitigation.webp) |
| Corrected Result panel | ![Result panel](docs/screenshots/current/result.webp) |
| Circuit Lab | ![Circuit Lab](docs/screenshots/current/lab.webp) |
| N1: City-Wide Blackout | ![Final mission](docs/screenshots/current/final.webp) |
| Development team and separate AI disclosure | ![Credits](docs/screenshots/current/credits.webp) |

The opening starts on black with the original **GTU QOS GAMES PRESENTS** logo, fading in and out over **2.5 seconds**. The original scientist portraits, formulas, backdrops and cinematic effects then appear in order: **Niels Bohr → Richard Feynman → John Bell → Peter Shor**, approximately one 90-BPM bar (2.67 seconds) each. **One fixed-position progress bar** marks 25%, 50%, 75% and 100%; these are scene milestones, while pending resource loads are reported separately. The original opt-in music continues into the main menu. Reduced motion uses still scenes and a shorter scientist sequence. The existing palette is retained. Skip Intro is available from the very first studio frame, keyboard accessible and save-neutral. [Current cinematic validation](docs/cinematic_intro.md). Q-PHONE provides messages, missions, contacts, city status and a research log; game progression awards stars, Quantum XP and badges from executed results.

## Mission Catalogue

| Mission ID | Mission name | District | Quantum physics concept | Gameplay objective (source learning target) | Mission type |
|---|---|---|---|---|---|
| A1 | The First Qubit | Ocean District | Finite-shot estimation and bit flips | Measure a qubit repeatedly; see that probabilities are estimated from finite samples and need enough shots. | Main story · experiment |
| A2 | The Invisible Phase | Ocean District | Phase errors and X-basis measurement | A phase error is invisible in the computational basis; measuring in the X basis reveals it. | Main story · experiment |
| A3 | Entanglement Failure | Ocean District | Bell-state correlations | Compare ideal Bell-state correlations with simulated noisy ones; different bases reveal different errors. | Main story · experiment |
| A4 | Protect the Message | Ocean District | Three-qubit repetition code | The three-qubit repetition code corrects any single bit-flip but not phase errors. | Main story · repetition |
| A5 | Spin the Sphere | Ocean District | Bloch-sphere rotations | Reach a target single-qubit state with as few gates as possible; see how each gate turns the Bloch vector. | Optional side operation · puzzle |
| A7 | Quantum Link | Ocean District | Bell-state preparation | Build Bell states with H, CNOT and single-qubit gates; correlations in different bases tell the four Bell states apart. | Optional side operation · puzzle |
| A8 | Circuit Workshop | Ocean District | Exact circuit state-vector simulation | Gates are operations: H makes a superposition, CNOT copies a bit into entanglement, X and Z flip a bit or a sign. | Main story · circuit |
| A9 | Decoherence Control Room | Ocean District | Relaxation, dephasing and echo control | A slow frequency offset dephases a qubit (T2*); echo pulses refocus it, but cannot undo T1/T2 decay and add their own errors. | Main story · choice |
| D1 | Sentinel Deployment | Neon Heights | Spacetime Pauli checks | Spacetime Pauli checks detect faults on the wires they monitor; post-selection keeps only quiet shots. | Main story · detection |
| D2 | The Ancilla Budget | Neon Heights | Detection overhead and acceptance | Detection shows diminishing returns: each extra check adds gates that add faults and removes accepted shots. | Main story · detection |
| D3 | Hidden Fault | Neon Heights | Syndrome-based fault diagnosis | A syndrome is consistent with many fault locations; only locations whose flow anticommutes with the fired checks qualify. | Main story · diagnosis |
| D4 | T-Gate Crisis | Neon Heights | Clifford+T check compatibility | T gates commute with Z-type flow but not with X/Y-type flow, so check validity limits where T gates can go. | Main story · detection |
| D5 | Protection Paradox | Neon Heights | Noisy checks and post-selection | Maximal protection is not always optimal: when the checks' own faults exceed what they catch, fidelity falls. | Main story · detection |
| D6 | Fidelity Under Pressure | Neon Heights | Fidelity–acceptance trade-off | Multi-objective constraints: fidelity, acceptance and resource cost trade off; some targets are infeasible. | Main story · detection |
| D7 | Phantom Signal | Neon Heights | False-positive sentinel alarms | A sentinel alarm does not prove that the data is damaged. Faults in the checking circuitry can raise an alarm while the data stays intact, and some of them still corrupt it. | Optional side operation · triage |
| D12 | Operation Silent Circuit | Neon Heights | Joint fidelity/acceptance budgeting | Protection under one shared budget: the city runs as one shot, so its fidelity and acceptance are products over the grids; the best plan is not the best plan per grid. | Optional side operation · portfolio |
| M1 | Corrupted Readout | Sunset Keys | Readout confusion matrices | Readout error is a classical confusion matrix that can be estimated and inverted - at the price of calibration shots. | Main story · mitigation |
| M2 | Shot Budget | Sunset Keys | Calibration versus signal shot allocation | Calibration noise and signal noise compete for the same budget. | Main story · mitigation |
| M3 | Zero Noise | Sunset Keys | Zero-noise extrapolation | Zero-noise extrapolation trades a lower bias for a higher variance. | Main story · mitigation |
| M4 | The Variance Trap | Sunset Keys | Bias–variance trade-off | With few shots, a high-order extrapolation can increase total error because it amplifies statistical noise. | Main story · mitigation |
| M5 | Adaptive Calibration | Sunset Keys | Neyman/adaptive allocation | Neyman allocation gives more shots to the terms that contribute most variance; pilot shots are an overhead. | Main story · mitigation |
| M6 | Precision Under Pressure | Sunset Keys | Joint mitigation optimisation | Compose readout mitigation, ZNE and allocation under a fixed shot budget and compare against the Pareto front. | Main story · mitigation |
| M7 | Coherent Build-up | Sunset Keys | Coherent error and Pauli twirling | Coherent errors add in amplitude and grow like the square of the depth; Pauli twirling turns them into random flips that add in probability. | Main story · choice |
| M8 | PEC Budget | Sunset Keys | Probabilistic error cancellation and sampling variance | PEC is unbiased with the right noise model, but its variance grows exponentially with the number of noisy layers; a stale noise model leaves a bias no shot budget removes. | Main story · choice |
| M11 | The Perfect Estimate | Sunset Keys | Noise-dependent mitigation portfolios | Compare no mitigation, readout calibration, zero-noise extrapolation and their combination by accuracy and by QPU time. On a quiet day, doing nothing can be the best answer. | Optional side operation · portfolio |
| M12 | Operation Lost Frequencies | Sunset Keys | Multi-system shot allocation | Limited shots must be allocated across systems with different noise: calibration and extrapolation pay off only where the noise is, and only with enough shots to afford them. | Optional side operation · portfolio |
| C1 | Syndrome Initiation | Crystal Heights | Repetition-code recovery | Syndromes locate single bit flips; a correct recovery restores the logical state exactly. | Main story · repetition |
| C2 | Surface Code Grid | Crystal Heights | Surface-code stabilizers | Data qubits, Z-stabilizers, boundaries: a flip fires the one or two stabilizers that touch it. | Main story · decoding |
| C3 | Connect the Defects | Crystal Heights | Defect matching and logical recovery | Decoding pairs up defects; success means the logical state survives, not that your path matches the injected error. | Main story · decoding |
| C4 | Boundary Escape | Crystal Heights | Matching-graph boundaries | Matching graphs have boundaries; an unpaired defect connects to one. | Main story · decoding |
| C5 | The Logical Trap | Crystal Heights | Logical operators and syndrome ambiguity | Syndrome cancellation does not imply logical success: corrections differing by a logical operator are indistinguishable to the stabilizers. | Main story · decoding |
| C6 | Distance Decision | Crystal Heights | Code distance and qubit overhead | Larger distance needs more qubits; below the crossover noise level it suppresses logical errors, above it it does not. | Main story · distance |
| C7 | Time Is a Resource | Crystal Heights | Space–time decoding | Repeated rounds expose measurement errors as time-like edges; the decoder must match in space-time. | Main story · decoding |
| C8 | Human vs MWPM | Crystal Heights | Minimum-weight perfect matching | Compare validity, path cost and logical outcome; alternative corrections can be equally valid. | Main story · decoding |
| C9 | Decoder Duel | Crystal Heights | MWPM versus union-find decoding | Decoders trade accuracy for computation: compare exact logical failure rates with the cost of each decoder. | Main story · choice |
| C10 | Ambiguous Syndrome | Crystal Heights | Degeneracy and maximum-likelihood logical classes | The most likely single error is not always in the most likely logical class: decoding is about classes of errors (degeneracy). | Main story · choice |
| C11 | Correlations Matter | Crystal Heights | Correlated matching in circuit-level noise | Correlated matching uses the decomposition of X-and-Z errors; better noise knowledge buys a lower logical failure at the same distance. | Main story · choice |
| C12 | Twin Errors | Crystal Heights | Correlated pair errors and decoding assumptions | Equal single-qubit error rates do not mean equal noise: correlations show up in checks that compare qubits, and a decoder must know them. | Main story · choice |
| O1 | Limited Qubits | Circuit Harbor | Constrained protection design | Constrained optimization over an enumerated action space. | Main story · optimization |
| O2 | Calibration Drift | Circuit Harbor | Calibration drift and regret | Strategies tuned to stale noise estimates can lose to robust choices when the true noise has drifted. | Main story · drift |
| O3 | Pareto Challenge | Circuit Harbor | Pareto dominance | Pareto dominance: no free lunch between fidelity, acceptance, gates and ancillas. | Main story · optimization |
| O4 | Resource Crisis | Circuit Harbor | Shared detection/mitigation/correction budget | Allocate a shared budget across tasks while keeping their scientific metrics separate. | Main story · joint |
| O5 | Hardware Shortage | Circuit Harbor | Physical-qubit constraints | A hardware limit counts physical qubits, not just ancillas. The best protection that fits is often far from the best protection that exists. | Optional side operation · optimization |
| O7 | Efficient Factory | Circuit Harbor | Cost-efficient Pareto design | Multi-objective optimisation: fidelity, acceptance, extra gates and ancillas trade off; the best design inside a specification is the cheapest efficient one. | Optional side operation · optimization |
| N1 | Quantum Meltdown | Nexus Downtown | Integrated quantum error budget | Allocate qubits, shots, rounds and credits across detection, mitigation and correction; each task keeps its own metric. N1 judges three separate scientific tasks that share one budget: it does not apply detection, mitigation and correction one after another to the same circuit, which would be a research extension that has not been designed or validated here. | Main story · integrated |

Names, district membership, mission kinds and objectives are verified against [the shipped campaign data](frontend/public/data/campaign.json). The table uses each mission's source learning target; pass/fail predicates and resource caps remain in the game data. Optional operations are not required to complete the 37-mission story.

The Quick Demo uses **A2, D1, M2, C3, C6 and N1** as six guided steps with isolated progress. Planned content in design documents is excluded from the implemented totals. [Standalone catalogue](docs/mission_catalogue.md).

## Integrated features from mnoxu-features

The existing intro, GTU QOS GAMES identity, team credits and text-containment fixes are retained. The catalogue now includes eight additional story missions (A8, A9, M7, M8, C9–C12), with **45 missions total**. The existing 37 missions remain present.

- **70 verified variants across 14 missions**, loaded by district; the Quick Demo keeps the original scenarios.
- **Crisis Mode** is available from the main menu and city map: four rounds of drifting noise, shared shots/qubits, calibration decisions and carried credits. Its records are separate from campaign progression.
- **Fault Lab** traces X/Y/Z propagation and sentinel checks. Residual-operator comparisons distinguish a cleared syndrome from logical recovery.
- **Lesson links** in Settings open a selected mission/variant/sample without overwriting campaign progress.
- **Grading separates success and efficiency:** new attempts missing a goal score 0; passing attempts score 60–100 by relative efficiency. Existing save records/best scores are retained, not retroactively regraded. This is a pedagogical game rule, not a physical observable.
- **Scientific Sandbox** adds charts, same-budget comparisons and exports; it still requires the optional local API. New campaign tasks replay executed model results or clearly labelled exact browser calculations.
- **Typed data validation** checks generated Python/JSON Schema/TypeScript contracts and rejects invalid missions with a reason.

Screenshots from the verified integrated production build (original intro images above are retained):

| Crisis Mode | Fault Lab |
| --- | --- |
| ![Four-round crisis result](docs/screenshots/integration/crisis.webp) | ![Interactive fault propagation](docs/screenshots/integration/fault-lab.webp) |
| Circuit Workshop result | Correlations Matter result |
| ![Circuit Workshop metrics and result](docs/screenshots/integration/circuit-result.webp) | ![Correlated matching result and rendered mathematics](docs/screenshots/integration/correlation-result.webp) |

Models and limits are stated per mission: toy PEC/twirling examples, simplified decoder comparisons and circuit-level correlated matching are not claims of hardware advantage. [Integration evidence and limitations](docs/mnoxu_integration.md).

## Scientific Foundations

| Pillar | Implemented scope and limitation |
|---|---|
| Detection | Spacetime Pauli checks; exact density-matrix post-selection; fidelity, acceptance and ancilla/gate overhead. Protection may reduce performance when its own faults dominate. |
| Mitigation | Readout calibration/inversion and global-folding ZNE; uniform, Neyman and adaptive allocation with calibration/pilot shots charged to a fixed total budget. Negative quasi-probabilities are not silently clipped. |
| Correction | Repetition-code recovery; rotated surface-code memory with Stim and PyMatching; code-capacity/phenomenological manual decoding; logical failure is distinguished from syndrome cancellation. |
| Optimisation | Exact Pareto fronts in enumerated action spaces, shared resource ledgers, calibration drift and relative regret. Game scores are pedagogical weights, not physical observables. |

[Scientific engine](docs/scientific_engine.md) · [Validation](docs/scientific_validation.md) · [Claims register](docs/scientific_claims_register.md) · [Research corrections](docs/research_corrections.md).

## Simulation Engine

Python uses **Qiskit, Qiskit Aer, qiskit-paulice, Stim and PyMatching** for executed simulations and decoding. All benchmark noise models are synthetic; they are not measured IQM/IBM calibration data. Campaign outputs carry exact/Monte Carlo/rule provenance. Browser circuit simulation is exact state-vector evolution of small circuits; it is not a quantum-hardware service. The [executed notebook](notebooks/qta6_scientific_demo.ipynb) and [benchmark methodology](docs/benchmark_methodology.md) expose reproducible examples and limitations.

## Key Scientific Results

* **Detection** (n = 4, depth 6, p₂ = 1 %, 4 checks, 1 % ancilla readout error, mean over 5 payload seeds — one documented configuration, not a guarantee): post-selected fidelity 0.9126 → 0.9583 while acceptance falls to 0.82. At shallow depth the checks do not help (in 9 of 215 protected runs the fidelity was not above the unprotected one). Blindly placed T gates invalidate the checks (3 checks, 8 T gates: 0.291 against 0.906 unprotected).
* **Mitigation** (fixed total shots): in **77 of 252** benchmark cells the mitigated estimate was *worse* than doing nothing. Gate-dominated, 2000 shots: unmitigated MSE 1.85 × 10⁻³, uniform 3-point Richardson 5.92 × 10⁻³, adaptive 1.22 × 10⁻². Richardson weights for scales (1,3,5) are (15/8, −5/4, 3/8): Σγ² = 167/32 ≈ 5.22 against one level with the same shots per point, and k·Σγ² = 501/32 ≈ 15.7 against spending the whole budget at the native noise level.
* **Correction** (logical failure per memory experiment, p = 0.001, rounds = d): 8.5 × 10⁻⁴ (d = 3, 51/60 000), 1.8 × 10⁻⁴ (d = 5, 11 failures), 1.7 × 10⁻⁵ (d = 7, **one** failure — not a precise suppression factor). Where distances cross over depends on the round policy: **no threshold is claimed**.
* **Optimization:** under calibration drift a strategy chosen on stale knowledge showed 129 % regret, a robust choice 0 %. Final mission N1: 768 executed plans, 512 feasible, 36 successful.

Tables, figures and negative results: [`docs/benchmark_results.md`](docs/benchmark_results.md), [`results/`](results).


## Technical Architecture

```mermaid
flowchart LR
  A[Python scientific engine] --> B[Schema-validated campaign JSON]
  B --> C[React and TypeScript game]
  C --> D[Browser-local saves]
  E[Exact browser circuit simulator] --> C
  F[Optional FastAPI Sandbox] -. local live computations .-> C
  C --> G[Vite static build / GitHub Pages]
```

The precomputed campaign runs without a backend. React/TypeScript handle play, KaTeX renders mathematics, procedural SVG supplies the artwork, and Web Audio synthesizes music/effects. [Architecture](docs/architecture.md) · [API](docs/frontend_and_api.md) · [Data contract](docs/game_data_contract.md).

## Testing and Validation

The mnoxu integration passed **393 Python tests and 356 frontend tests**, the generated-contract check and production build. A fresh-save browser run completed **45/45 missions** with no raw LaTeX across 157 campaign screen states. The preserved intro and new Crisis/Fault Lab/lesson-link flows are covered separately; [current integration evidence](docs/mnoxu_integration.md) distinguishes initial failures and final checks.

The UI release recorded **330 passing Python tests**, **326 passing frontend tests**, a successful production build, a fresh-save **37/37 mission** browser playthrough and **792 screen/viewport checks** with zero reported geometry/raw-LaTeX issues. The latter cover 640×360, 1280×720, 1920×1080, 2560×1440, 3840×2160 and a 360×800 phone viewport. Local axe scans reported zero violations in 68 game screens and the mobile intro; automated scans do not establish full accessibility compliance.

[UI/UX evidence and initial failures](docs/uiux_report.md) · [Current documentation verification](docs/documentation_update.md). Local UI testing used system Chromium; local Firefox/WebKit installs were network-blocked. The published Pages workflow separately completed its three-engine live checks. No human educational-effectiveness study, independently documented human scientific review, physical-device test or listening evaluation is claimed.

```bash
# Development (Python 3.12; Node 22 in CI)
python3.12 -m venv .venv
.venv/bin/pip install -r requirements-lock.txt
.venv/bin/pytest
cd frontend
npm ci
npm test
npm run build
npm run verify:dist
npm run preview
# For installed Playwright browsers: npm run e2e
```

## Development Team — GTU QOS GAMES

**QTA6: Quantum City — Created by GTU QOS GAMES**

Developers and creators:

- Emre Yücel
- Atakan Berkan Karadeniz
- Mert Efe Sakaroğlu
- Kadir Korkut

**Gebze Technical University — Department of Physics, Türkiye**

Developed for the **QuantumGrad Qiskit Fall Fest 2026 — McGill University Advanced Challenge**.

The four members are credited collectively; no undocumented individual role allocation is implied.

## Team Contributions

The project owner confirmed collective team contributions to the **original game concept and creative direction; gameplay mechanics; Quantum City universe, storyline and districts; quantum-physics mission concepts and targets; UI/UX decisions, palette and identity; technical requirements and development goals; and project management and final design decisions**.

These are design and decision-making credits. They do not imply undocumented independent human implementation of the architecture, simulation methodology or validation. No individual responsibility allocation is invented. [Contribution provenance](docs/ai_assistance.md).

## AI Assistance

An AI coding assistant contributed substantially to software implementation, procedural SVG artwork, Web Audio sound synthesis, debugging, documentation, test automation, and execution of numerical and browser-based validation. The team provided the game concept, creative direction, narrative and mission goals, UI/UX decisions, technical requirements, and project management. AI-assisted checks support reproducibility but do not constitute independent scientific peer review or establish educational effectiveness. No quantum-hardware execution is reported. Detailed attribution, evidence limits, and the historical assistance record are documented in [AI Assistance](docs/ai_assistance.md).

## References

1. A. Javadi-Abhari et al., *Quantum computing with Qiskit*, [arXiv:2405.08810](https://arxiv.org/abs/2405.08810).
2. S. Martiel and A. Javadi-Abhari, *Low-overhead error detection with spacetime codes*, [arXiv:2504.15725](https://arxiv.org/abs/2504.15725).
3. C. Gidney, *Stim: a fast stabilizer circuit simulator*, Quantum 5, 497 (2021), [doi:10.22331/q-2021-07-06-497](https://doi.org/10.22331/q-2021-07-06-497).
4. O. Higgott, *PyMatching: A Python Package for Decoding Quantum Codes with Minimum-Weight Perfect Matching*, [arXiv:2105.13082](https://arxiv.org/abs/2105.13082).
5. K. Temme, S. Bravyi and J. M. Gambetta, *Error Mitigation for Short-Depth Quantum Circuits*, [doi:10.1103/PhysRevLett.119.180509](https://doi.org/10.1103/PhysRevLett.119.180509).

[Full bibliography and source-verification notes](research/README.md) · [Competition report references](submission/project_writeup.md#references).

## Future Work

Priorities are an independent human scientific review, a structured learner playtest, human audio/accessibility review, and physical-device checks. Further hardware integration, correlated noise and decoder/mitigation extensions remain future work, not completed capabilities.

## Attribution, licensing and retained evidence

Existing third-party license/telif notices, [asset manifest](docs/asset_manifest.md), [portrait provenance](docs/portrait_provenance.md) and AI history are retained. Python package metadata declares Apache-2.0, while historical asset documentation says no repository-wide licence has been chosen and a standalone LICENSE is absent. This unresolved discrepancy must be reviewed by the owner; no new licence or copyright ownership is asserted here.

QTA6 is independent and is not affiliated with or endorsed by Rockstar Games, Take-Two Interactive or any Grand Theft Auto title; it uses none of their assets or music. Historical screenshots, the original [release archive](submission/release), and demo video remain archival artifacts rather than evidence of the current UI. [Migration report](docs/migration_report.md) · [Submission instructions](submission/SUBMIT_THIS.md).
