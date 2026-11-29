# Mission catalogue

**Story missions: 29. Phase VI side operations built and validated: 8 (A5, A7, D7, D12, M11, M12, O5, O7). Not built: 23 of the 31 new missions.** Only the first table and the eight rows marked built in the second table are in the game.

## 1. The 29 missions in the game today

Generated from `frontend/public/data/campaign.json` (the exported campaign). Their scientific content is protected by golden digests (`frontend/tests/scientific_regression.test.ts`, see [`scientific_regression_phase6.md`](scientific_regression_phase6.md)). District names are the ones the game shows (the six Phase VI names; the district ids in the data did not change).

| ID | Title | District | Kind | Difficulty | Requires |
|---|---|---|---|---|---|
| A1 | The First Qubit | Ocean District | experiment | beginner | — |
| A2 | The Invisible Phase | Ocean District | experiment | beginner | A1 |
| A3 | Entanglement Failure | Ocean District | experiment | beginner | A2 |
| A4 | Protect the Message | Ocean District | repetition | beginner | A3 |
| D1 | Sentinel Deployment | Neon Heights | detection | beginner | A4 |
| D2 | The Ancilla Budget | Neon Heights | detection | intermediate | D1 |
| D3 | Hidden Fault | Neon Heights | diagnosis | intermediate | D1 |
| D4 | T-Gate Crisis | Neon Heights | detection | advanced | D2 |
| D5 | Protection Paradox | Neon Heights | detection | intermediate | D2 |
| D6 | Fidelity Under Pressure | Neon Heights | detection | advanced | D3, D4 |
| M1 | Corrupted Readout | Sunset Keys | mitigation | beginner | A4 |
| M2 | Shot Budget | Sunset Keys | mitigation | intermediate | M1 |
| M3 | Zero Noise | Sunset Keys | mitigation | intermediate | M1 |
| M4 | The Variance Trap | Sunset Keys | mitigation | advanced | M3 |
| M5 | Adaptive Calibration | Sunset Keys | mitigation | advanced | M3 |
| M6 | Precision Under Pressure | Sunset Keys | mitigation | advanced | M4, M5 |
| C1 | Syndrome Initiation | Crystal Heights | repetition | beginner | A4 |
| C2 | Surface Code Grid | Crystal Heights | decoding | beginner | C1 |
| C3 | Connect the Defects | Crystal Heights | decoding | intermediate | C2 |
| C4 | Boundary Escape | Crystal Heights | decoding | intermediate | C3 |
| C5 | The Logical Trap | Crystal Heights | decoding | intermediate | C3 |
| C6 | Distance Decision | Crystal Heights | distance | advanced | C3 |
| C7 | Time Is a Resource | Crystal Heights | decoding | advanced | C5 |
| C8 | Human vs MWPM | Crystal Heights | decoding | advanced | C5 |
| O1 | Limited Qubits | Circuit Harbor | optimization | intermediate | D2 |
| O2 | Calibration Drift | Circuit Harbor | drift | advanced | M4 |
| O3 | Pareto Challenge | Circuit Harbor | optimization | advanced | D6 |
| O4 | Resource Crisis | Circuit Harbor | joint | advanced | O1 |
| N1 | City-Wide Blackout | Nexus Downtown | integrated | advanced | O3, O4 |

## 2. The 31 new missions of Phase VI

**Built and validated: 8 (A5, A7, D7, D12, M11, M12, O5, O7). Not built: 23.** The titles and concepts below are those of the Phase VI brief. A mission is counted only when its data comes from the project's engines, its success strategy has been shown to exist, and the validation protocol in [`new_mission_validation.md`](new_mission_validation.md) has been completed; nothing else is counted.

| ID | District (Phase VI name) | Title | Status | Concept | Engine source / evidence |
|---|---|---|---|---|---|
| A5 | Ocean District | Spin the Sphere | **built and validated** | reach target single-qubit states on the Bloch sphere with as few gates as possible (4 targets) | targets, solutions and par from Qiskit `Statevector` plus an exhaustive search; `tests/physics/test_puzzles.py`, `frontend/tests/puzzle.test.tsx`; played in three browsers |
| A6 | Ocean District | The Broken Compass | not built | infer the accessible state information from a limited measurement budget; only valid inferences | needs Aer sampling data and an inference-validity rule |
| A7 | Ocean District | Quantum Link | **built and validated** | build the Bell states with H, CNOT and single-qubit gates; compare ZZ and XX correlations (3 targets) | as A5 |
| A8 | Ocean District | Operation First Light | not built | chapter finale: measurement, phase diagnosis and a repetition-code problem chained in three stages | composition of A1–A4 engines |
| D7 | Neon Heights | Phantom Signal | **built and validated** | one alarm, eight suspect single faults: label each as not consistent with the alarm, a **real** fault (the data is damaged) or a **phantom** (alarm raised, data intact); the details table gives the exact share of discarded shots whose data was still ideal under three noise scenarios | exact single-fault injection with Qiskit `Statevector` (`qta6.scenarios.phase6`), discarded-shot statistics from Aer density matrices; independent re-derivation with a Qiskit `DensityMatrix`: `tests/physics/test_phase6_missions.py` |
| D8 | Neon Heights | Sentinel Overload | not built | compare sentinel configurations by extra gate error, acceptance and cost; more is not automatically better | existing detection engine |
| D9 | Neon Heights | Circuit Forensics | not built | pick the fault hypotheses consistent with an alarm pattern on a circuit timeline | exact Pauli propagation |
| D10 | Neon Heights | The Rejected Runs | not built | post-selection: retained shots against fidelity, acceptance required | existing detection benchmark |
| D11 | Neon Heights | Clifford Breakdown | not built | gate placements that make a check strategy valid or invalid; only engine-supported configurations | existing Clifford+T analysis |
| D12 | Neon Heights | Operation Silent Circuit | **built and validated** | three grids, one shot, one budget (at most 4 ancillas, 10 extra gates, 30 credits): combined fidelity ≥ 0.85 and combined acceptance ≥ 0.72; 256 plans fit the budget, 4 of them win; one sentinel per grid and a per-ancilla greedy plan both fail | per-grid exact Aer tables; the product rule is verified on a combined circuit simulated as ONE density matrix; exhaustive enumeration re-done in Python and TypeScript |
| M7 | Sunset Keys | The Noisy Lighthouse | not built | compare calibration-matrix strategies across readout error levels | Aer readout noise |
| M8 | Sunset Keys | Calibration Drift | not built | reuse old calibration or recalibrate | existing drift engine |
| M9 | Sunset Keys | Noise Amplifier | not built | supported noise-scaling levels and their effect on extrapolation | global folding ZNE |
| M10 | Sunset Keys | Statistical Storm | not built | the same strategy gives different results on independent samples; judge by repeated-trial MSE | existing MSE-over-trials code |
| M11 | Sunset Keys | The Perfect Estimate | **built and validated** | three measurement days (quiet, readout storm, gate fog), five methods: pick the least QPU time among the methods with MSE ≤ 1.5× the best; **no mitigation is the unique right answer on the quiet day**, ZNE is a variance trap on two of the three days | seeded Monte-Carlo (600 trials per method and day) with `evaluate_strategy`; entries re-run independently in `tests/physics/test_phase6_missions.py` |
| M12 | Sunset Keys | Operation Lost Frequencies | **built and validated** | three stations with different noise share 16000 shots (4000 or 8000 each) and choose calibration share and method; RMSE targets per station; 500 plans, 6 winners, all of which give the 8000-shot share to the gate-noise station; an equal split cannot win | same engine; exhaustive enumeration re-done in Python and TypeScript |
| C9 | Crystal Heights | Double Trouble | not built | surface-code puzzles with several defect pairs | Stim + PyMatching |
| C10 | Crystal Heights | Broken Boundary | not built | boundary connections and their effect on the logical outcome | Stim |
| C11 | Crystal Heights | The Logical Ghost | not built | logical errors invisible to the syndrome; a clean syndrome is not success | Stim exact logical check |
| C12 | Crystal Heights | Distance Seven | not built | distance-7 lattice with zoom and pan tools | Stim + PyMatching at d=7 |
| C13 | Crystal Heights | Memory Under Siege | not built | logical memory over several syndrome rounds | Stim phenomenological/circuit-level model |
| C14 | Crystal Heights | Operation Quantum Shield | not built | chapter finale combining repetition code, surface code, distance and memory | composition |
| O5 | Circuit Harbor | Hardware Shortage | **built and validated** | five physical qubits for a four-qubit core: one sentinel fits; a single design wins (fidelity ≥ 0.94, acceptance ≥ 0.9, Pareto-efficient among designs that fit); the result states what unlimited hardware would have reached | exact Aer tables (the O1/O3 pipeline); independent density-matrix projection test |
| O6 | Circuit Harbor | The Ancilla Warehouse | not built | ancillas across several circuits; over-protecting one hurts the others | resource ledger |
| O7 | Circuit Harbor | Efficient Factory | **built and validated** | production spec (fidelity ≥ 0.955, acceptance ≥ 0.88): the winner meets it with the fewest ancillas and extra gates and is not dominated by another design inside the spec (2 winners); too many sentinels fail the acceptance, too few the fidelity, and a dominated design wastes quality | exact Aer tables; independent density-matrix projection test; brute-force winner set recomputed in Python and TypeScript |
| O8 | Circuit Harbor | Uncertain Tomorrow | not built | robust against nominal strategies under drift | existing drift and regret code |
| O9 | Circuit Harbor | The Quantum Contract | not built | the cheapest configuration that meets scientific targets | existing engines |
| O10 | Circuit Harbor | Operation Supply Chain | not built | chapter finale: shared resources across detection, mitigation and correction | composition |
| N2 | Nexus Downtown | The Blackout Protocol | not built | diagnose which subsystem needs detection, mitigation or correction (optional prep) | existing N1 generator |
| N3 | Nexus Downtown | The Last Calibration | not built | evaluate stale calibration of the central processor (optional prep) | existing drift engine |
| N4 | Nexus Downtown | Network Restoration | not built | prepare several regional systems and verify each target (optional prep) | N1 generator |

New missions never become prerequisites of existing ones, and none requires another new mission: A5 requires A2, A7 requires A3, D7 requires D3, D12 requires D6, M11 requires M4, M12 requires M6, O5 requires O1 and O7 requires O3; no original mission requires any of them, so every existing save keeps working. They are optional side operations (`role: "side_operation"`); the campaign is complete when the 29 story missions are. (The city-restoration percentage is computed over every mission in the data, so each added side operation lowers the percentage of an existing save until it is played: see `known_limitations.md`.)

Order and unlocks of the others are not fixed here: they would be set when each is built, keeping every existing ID, prerequisite and save compatible, and N1 the final mission (N2–N4 optional preparation).
