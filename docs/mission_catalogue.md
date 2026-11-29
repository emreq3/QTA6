# Current mission catalogue

Verified against `frontend/public/data/campaign.json`: 6 districts, 29 main-story missions, 8 optional side operations, 37 total. Mission names, district membership, types and learning targets below follow the shipped data. No planned/unbuilt mission is counted.

| Mission ID | Mission name | District | Quantum physics concept | Gameplay objective (source learning target) | Mission type |
|---|---|---|---|---|---|
| A1 | The First Qubit | Ocean District | Finite-shot estimation and bit flips | Measure a qubit repeatedly; see that probabilities are estimated from finite samples and need enough shots. | Main story · experiment |
| A2 | The Invisible Phase | Ocean District | Phase errors and X-basis measurement | A phase error is invisible in the computational basis; measuring in the X basis reveals it. | Main story · experiment |
| A3 | Entanglement Failure | Ocean District | Bell-state correlations | Compare ideal Bell-state correlations with simulated noisy ones; different bases reveal different errors. | Main story · experiment |
| A4 | Protect the Message | Ocean District | Three-qubit repetition code | The three-qubit repetition code corrects any single bit-flip but not phase errors. | Main story · repetition |
| A5 | Spin the Sphere | Ocean District | Bloch-sphere rotations | Reach a target single-qubit state with as few gates as possible; see how each gate turns the Bloch vector. | Optional side operation · puzzle |
| A7 | Quantum Link | Ocean District | Bell-state preparation | Build Bell states with H, CNOT and single-qubit gates; correlations in different bases tell the four Bell states apart. | Optional side operation · puzzle |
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
| O1 | Limited Qubits | Circuit Harbor | Constrained protection design | Constrained optimization over an enumerated action space. | Main story · optimization |
| O2 | Calibration Drift | Circuit Harbor | Calibration drift and regret | Strategies tuned to stale noise estimates can lose to robust choices when the true noise has drifted. | Main story · drift |
| O3 | Pareto Challenge | Circuit Harbor | Pareto dominance | Pareto dominance: no free lunch between fidelity, acceptance, gates and ancillas. | Main story · optimization |
| O4 | Resource Crisis | Circuit Harbor | Shared detection/mitigation/correction budget | Allocate a shared budget across tasks while keeping their scientific metrics separate. | Main story · joint |
| O5 | Hardware Shortage | Circuit Harbor | Physical-qubit constraints | A hardware limit counts physical qubits, not just ancillas. The best protection that fits is often far from the best protection that exists. | Optional side operation · optimization |
| O7 | Efficient Factory | Circuit Harbor | Cost-efficient Pareto design | Multi-objective optimisation: fidelity, acceptance, extra gates and ancillas trade off; the best design inside a specification is the cheapest efficient one. | Optional side operation · optimization |
| N1 | City-Wide Blackout | Nexus Downtown | Integrated quantum error budget | Allocate qubits, shots, rounds and credits across detection, mitigation and correction; each task keeps its own metric. | Main story · integrated |
