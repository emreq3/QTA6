"""Circuit-puzzle missions (Phase VI): targets, minimal solutions and mission data computed with Qiskit.

These missions are *exact*: the browser checks a player's circuit against a target state with an exact state-vector simulation (``frontend/src/qsim.ts``),
and the targets, the reference solutions and the **par** (the true minimum number of gates) are produced here with ``qiskit.quantum_info.Statevector`` and an
exhaustive breadth-first search over the allowed gate set. Nothing is sampled, nothing is hand-typed: the numbers in the mission data are the output of this module,
and ``tests/physics/test_puzzles.py`` re-verifies them independently.

Convention (Qiskit): qubit 0 is the least significant bit; amplitude index ``i`` is the basis state ``q(n-1)...q1q0``.
"""
from __future__ import annotations

import itertools
from dataclasses import dataclass

import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector, state_fidelity

GATES_1Q = ("H", "X", "Y", "Z", "S", "T")
FIDELITY_THRESHOLD = 0.9999  # the same threshold the game uses (src/qsim.ts): |<target|state>|^2 >= 0.9999

Op = tuple  # ("H", q) | ("CNOT", control, target)


def circuit_of(n: int, ops: list[Op]) -> QuantumCircuit:
    qc = QuantumCircuit(n)
    for op in ops:
        if op[0] == "CNOT":
            qc.cx(op[1], op[2])
        else:
            getattr(qc, op[0].lower())(op[1])
    return qc


def state_of(n: int, ops: list[Op]) -> Statevector:
    return Statevector.from_instruction(circuit_of(n, ops))


def alphabet(n: int) -> list[Op]:
    ops: list[Op] = [(g, q) for g in GATES_1Q for q in range(n)]
    ops += [("CNOT", c, t) for c in range(n) for t in range(n) if c != t]
    return ops


def minimal_solution(n: int, target: Statevector, max_len: int = 6) -> list[Op]:
    """The shortest gate sequence (over H X Y Z S T CNOT) whose output has fidelity >= 0.9999 with `target`, by exhaustive breadth-first search."""
    alpha = alphabet(n)
    for length in range(0, max_len + 1):
        for ops in itertools.product(alpha, repeat=length):
            if state_fidelity(state_of(n, list(ops)), target) >= FIDELITY_THRESHOLD:
                return list(ops)
    raise ValueError(f"no solution of length <= {max_len}")


def shortest_length(n: int, target: Statevector, max_len: int = 6) -> int:
    return len(minimal_solution(n, target, max_len))


@dataclass(frozen=True)
class Instance:
    id: str
    title: str
    goal: str
    why: str
    n: int
    recipe: tuple  # a (not necessarily shortest) circuit that DEFINES the target state


# The target of each instance is defined by a recipe circuit; the game never sees the recipe, only the target amplitudes, and the par is searched, not assumed.
A5_INSTANCES = (
    Instance("minus", "Minus sign", "Put the qubit into |−⟩ = (|0⟩ − |1⟩)/√2.", "|+⟩ and |−⟩ give the same Z statistics; only the relative phase differs. Z flips it.", 1, (("H", 0), ("Z", 0))),
    Instance("quarter", "Quarter turn", "Put the qubit into |+i⟩ = (|0⟩ + i|1⟩)/√2.", "S is a quarter turn about the Z axis: it moves the Bloch vector from X to Y.", 1, (("H", 0), ("S", 0))),
    Instance("eighth", "Eighth turn", "Put the qubit into (|0⟩ + e^{iπ/4}|1⟩)/√2.", "T is an eighth of a turn about Z; T and H together are universal for single-qubit rotations.", 1, (("H", 0), ("T", 0))),
    Instance("anti_quarter", "The other quarter turn", "Put the qubit into |−i⟩ = (|0⟩ − i|1⟩)/√2.", "Three quarter turns (S S S) equal one turn backwards; a smarter gate sequence reaches it in fewer steps.", 1, (("H", 0), ("S", 0), ("S", 0), ("S", 0))),
)
A7_INSTANCES = (
    Instance("bell_plus", "Entangle", "Make the Bell state (|00⟩ + |11⟩)/√2.", "H then CNOT entangles the qubits: neither is predictable alone, yet they always agree.", 2, (("H", 0), ("CNOT", 0, 1))),
    Instance("bell_psi", "The other Bell state", "Make (|01⟩ + |10⟩)/√2.", "Same entanglement, but the qubits always DISAGREE.", 2, (("H", 0), ("CNOT", 0, 1), ("X", 0))),
    Instance("bell_minus", "A sign in the link", "Make (|00⟩ − |11⟩)/√2.", "The ZZ correlation is the same as for the first Bell state; the XX correlation has the opposite sign: a different basis tells them apart.", 2, (("H", 0), ("CNOT", 0, 1), ("Z", 0))),
)


def _amplitudes(sv: Statevector) -> dict:
    # a global phase is unobservable: fix it so that the first non-zero amplitude is real and positive (the game compares |<target|state>|^2, which ignores it)
    data = np.asarray(sv.data, dtype=complex)
    k = int(np.argmax(np.abs(data) > 1e-12))
    data = data * (abs(data[k]) / data[k])
    return {"re": [round(float(z.real), 12) for z in data], "im": [round(float(z.imag), 12) for z in data]}


def instance_data(inst: Instance) -> dict:
    target = state_of(inst.n, list(inst.recipe))
    sol = minimal_solution(inst.n, target)
    amps = _amplitudes(target)
    return {
        "ui": {"id": inst.id, "title": inst.title, "goal": inst.goal, "why": inst.why, "required": True, "par": len(sol), "target": amps},
        "reference": {"id": inst.id, "solution": [list(op) for op in sol], "par": len(sol), "par_is_exhaustive_minimum": True},
    }


def _mission(id_: str, order: int, title: str, difficulty: str, n: int, story: str, objective: str, allowed: list[str], success: list[str],
             unlock: list[str], insts: tuple[Instance, ...]) -> dict:
    data = [instance_data(i) for i in insts]
    import qiskit

    return {
        "id": id_, "district": "academy", "role": "side_operation", "order": order, "title": title, "difficulty": difficulty, "pillar": "tutorial", "kind": "puzzle",
        "story": story, "learning_objective": objective,
        "noise_profile": "noiseless_logic",
        "resources": {"credits": 60, "caps": {}},
        "allowed_actions": allowed,
        "constraints": ["Gates: H, X, Y, Z, S, T" + (", CNOT" if n > 1 else ""), r"Success needs fidelity $F \ge 0.9999$ with the target (exact state vector)"],
        "success_conditions": success,
        "unlock_requires": unlock,
        "replay": {"seed_policy": "no randomness: every check is an exact state-vector simulation", "allowed": True},
        "noise": {"profile": "noiseless_logic", "category": "analytically derived", "description": "Exact noiseless state vector; there is no noise in this mission.",
                  "provenance": "exact simulation; targets, reference solutions and par computed with Qiskit (qiskit.quantum_info.Statevector)"},
        "provenance": {"kind": "precomputed", "result_kinds": ["exact_numerical"], "build_profile": "phase6", "engine": f"qiskit {qiskit.__version__}", "note": "targets, reference solutions and par are precomputed with Qiskit; the player's circuit is simulated live and exactly in the browser", "par": "exhaustive breadth-first search over the allowed gate set",
                       "n_outcomes": 0},
        "ui": {"n_qubits": n, "gates": list(GATES_1Q) + (["CNOT"] if n > 1 else []), "columns": 6, "instances": [d["ui"] for d in data]},
        "outcomes": {},
        "reference": {"instances": [d["reference"] for d in data]},
        "config_public": {"n_qubits": n, "instances": [i.id for i in insts], "fidelity_threshold": FIDELITY_THRESHOLD},
    }


def phase6_missions() -> list[dict]:
    return [
        _mission("A5", 5, "Spin the Sphere", "beginner", 1,
                 "The beach station's control qubit must be set to exact target states before the relay can start. Each target is a point on the Bloch sphere.",
                 "Reach a target single-qubit state with as few gates as possible; see how each gate turns the Bloch vector.",
                 ["Place H, X, Y, Z, S, T gates on the qubit wire", "Run the circuit (exact simulation)"],
                 [r"Reach every target with fidelity $F \ge 0.9999$"], ["A2"], A5_INSTANCES),
        _mission("A7", 7, "Quantum Link", "beginner", 2,
                 "Two beach-relay nodes need an entangled link. Build the exact Bell state each link protocol asks for.",
                 "Build Bell states with H, CNOT and single-qubit gates; correlations in different bases tell the four Bell states apart.",
                 ["Place gates on two qubit wires (CNOT on the target wire)", "Run the circuit (exact simulation)"],
                 [r"Reach every target with fidelity $F \ge 0.9999$"], ["A3"], A7_INSTANCES),
    ]
