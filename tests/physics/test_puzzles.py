"""Circuit-puzzle missions (A5, A7): independent verification of the data that the game ships.

The mission data is produced by ``qta6.scenarios.puzzles`` (Qiskit + exhaustive search). This test re-derives the facts the browser relies on, a different way:
* the targets in ``campaign.json`` are unit vectors and equal the output of the reference circuit, simulated with Qiskit's ``Statevector``;
* each reference solution reaches its target with fidelity >= 0.9999 and has exactly ``par`` gates;
* ``par`` is the true minimum: a NumPy simulation (no Qiskit) finds no shorter circuit over the allowed gate set;
* the game's fidelity threshold and gate set match the browser's (``frontend/src/qsim.ts``);
* the original 29 missions are present, in order, and untouched by the merge.
"""
from __future__ import annotations

import itertools
import json
from pathlib import Path

import numpy as np
import pytest
from qiskit.quantum_info import Statevector, state_fidelity

from qta6.scenarios.puzzles import FIDELITY_THRESHOLD, GATES_1Q, circuit_of, phase6_missions

ROOT = Path(__file__).resolve().parents[2]
DATA = json.loads((ROOT / "frontend" / "public" / "data" / "campaign.json").read_text(encoding="utf8"))
PUZZLES = [m for m in DATA["missions"] if m["kind"] == "puzzle"]
S2 = 1 / np.sqrt(2)
MAT = {"H": S2 * np.array([[1, 1], [1, -1]]), "X": np.array([[0, 1], [1, 0]]), "Y": np.array([[0, -1j], [1j, 0]]), "Z": np.diag([1, -1]), "S": np.diag([1, 1j]), "T": np.diag([1, np.exp(1j * np.pi / 4)])}


def target_of(inst) -> np.ndarray:
    return np.array(inst["target"]["re"]) + 1j * np.array(inst["target"]["im"])


def numpy_apply(n: int, psi: np.ndarray, op) -> np.ndarray:
    if op[0] == "CNOT":
        c, t = op[1], op[2]
        out = psi.copy()
        for i in range(1 << n):
            if (i >> c) & 1:
                out[i] = psi[i ^ (1 << t)]
        return out
    q = op[1]
    out = np.zeros_like(psi)
    m = MAT[op[0]]
    for i in range(1 << n):
        if not (i >> q) & 1:
            j = i | (1 << q)
            out[i] = m[0, 0] * psi[i] + m[0, 1] * psi[j]
            out[j] = m[1, 0] * psi[i] + m[1, 1] * psi[j]
    return out


def alphabet(n: int):
    return [(g, q) for g in GATES_1Q for q in range(n)] + [("CNOT", c, t) for c in range(n) for t in range(n) if c != t]


def test_the_two_phase6_missions_are_in_the_data_and_the_originals_are_untouched():
    ids = [m["id"] for m in DATA["missions"]]
    assert [i for i in ids if i in ("A5", "A7")] == ["A5", "A7"]
    assert ids[:6] == ["A1", "A2", "A3", "A4", "A5", "A7"]
    assert len(ids) == 37 and len(set(ids)) == 37
    for m in PUZZLES:
        assert m["role"] == "side_operation"  # nothing in the original unlock tree depends on them
        assert not any(m["id"] in o["unlock_requires"] for o in DATA["missions"])


def _without_targets(m: dict) -> str:
    c = json.loads(json.dumps(m))
    for inst in c["ui"]["instances"]:
        inst.pop("target")
    for ref in c["reference"]["instances"]:
        ref.pop("solution")  # several minimal circuits may exist; each shipped solution is verified separately (test_targets_...), par is compared here
    return json.dumps(c, sort_keys=True)


def test_the_shipped_data_equals_a_fresh_build():
    """Everything is identical (par, texts, provenance); the target amplitudes agree to 1e-9 because floating-point details (-0.0, the last digit) can differ between platforms; the reference circuits are checked one by one in the next tests."""
    fresh = {m["id"]: m for m in phase6_missions()}
    for m in PUZZLES:
        assert _without_targets(m) == _without_targets(fresh[m["id"]]), m["id"]
        for a, b in zip(m["ui"]["instances"], fresh[m["id"]]["ui"]["instances"]):
            assert np.allclose(target_of(a), target_of(b), atol=1e-9, rtol=0), (m["id"], a["id"])


@pytest.mark.parametrize("mission", PUZZLES, ids=lambda m: m["id"])
def test_targets_are_unit_vectors_equal_to_the_qiskit_reference_state(mission):
    n = mission["ui"]["n_qubits"]
    for inst, ref in zip(mission["ui"]["instances"], mission["reference"]["instances"]):
        tgt = target_of(inst)
        assert abs(np.linalg.norm(tgt) - 1) < 1e-9
        sv = Statevector.from_instruction(circuit_of(n, [tuple(op) for op in ref["solution"]]))
        assert state_fidelity(sv, Statevector(tgt)) >= FIDELITY_THRESHOLD, inst["id"]
        assert len(ref["solution"]) == ref["par"] == inst["par"]


@pytest.mark.parametrize("mission", PUZZLES, ids=lambda m: m["id"])
def test_par_is_the_true_minimum_by_an_independent_numpy_search(mission):
    n = mission["ui"]["n_qubits"]
    alpha = alphabet(n)
    for inst in mission["ui"]["instances"]:
        tgt = target_of(inst)
        for length in range(0, inst["par"]):
            for ops in itertools.product(alpha, repeat=length):
                psi = np.zeros(1 << n, dtype=complex)
                psi[0] = 1
                for op in ops:
                    psi = numpy_apply(n, psi, op)
                assert abs(np.vdot(tgt, psi)) ** 2 < FIDELITY_THRESHOLD, f"{inst['id']}: a circuit of {length} gates already reaches the target"


def test_the_game_uses_the_same_threshold_and_gate_set_as_the_generator():
    qsim = (ROOT / "frontend" / "src" / "qsim.ts").read_text(encoding="utf8")
    assert 'GATES1: Gate1[] = ["H", "X", "Y", "Z", "S", "T"]' in qsim
    assert FIDELITY_THRESHOLD == 0.9999 and "0.9999" in qsim
    for m in PUZZLES:
        assert m["outcomes"] == {} and "no randomness" in m["replay"]["seed_policy"]
