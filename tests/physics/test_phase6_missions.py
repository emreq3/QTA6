"""Phase VI side operations D7, D12, M11, M12, O5, O7: independent verification of the data that the game ships.

The data is produced by ``qta6.scenarios.phase6``. This test re-derives the facts the game relies on, in a different way:

* O5/O7/D12 numbers: the post-selected fidelity and acceptance of protected circuits are recomputed from an Aer density matrix with an independent projection code;
* D12's composition rule (fidelity and acceptance of three independent grids are products) is checked on a combined circuit that is simulated as ONE density matrix;
* M11/M12: single table entries are re-run with ``evaluate_strategy`` and the winning plans are recomputed by brute force from the shipped tables;
* D7: the real / phantom / inconsistent labels are recomputed with a Qiskit ``DensityMatrix`` of the faulty circuit (the generator uses a statevector);
* the shipped data equals a fresh build (exactly for the exact missions' structure, within tolerance for floating-point values and Monte-Carlo results);
* every original mission (29 story + A5/A7) is untouched, and no story mission depends on an optional one.
"""
from __future__ import annotations

import itertools
import json
import math
from functools import lru_cache
from pathlib import Path

import numpy as np
import pytest
from qiskit import QuantumCircuit
from qiskit.quantum_info import DensityMatrix, Statevector
from qiskit_aer import AerSimulator

from qta6.circuits.clifford import PayloadSpec, random_clifford_payload
from qta6.detection.evaluate import build_protected
from qta6.detection.faults import FaultLocation, _with_fault, syndrome_of_fault
from qta6.game.triage import evaluate_triage
from qta6.noise.aer_builder import build_aer_noise_model
from qta6.noise.profiles import PROFILES
from qta6.scenarios import build as B
from qta6.scenarios.phase6 import DEFS, METHODS, phase6_missions

ROOT = Path(__file__).resolve().parents[2]
DATA = json.loads((ROOT / "frontend" / "public" / "data" / "campaign.json").read_text(encoding="utf8"))
BY_ID = {m["id"]: m for m in DATA["missions"]}
NEW = ["D7", "D12", "M11", "M12", "O5", "O7"]
STORY = ["A1", "A2", "A3", "A4", "D1", "D2", "D3", "D4", "D5", "D6", "M1", "M2", "M3", "M4", "M5", "M6", "C1", "C2", "C3", "C4", "C5", "C6", "C7", "C8", "O1", "O2", "O3", "O4", "N1"]


@lru_cache(maxsize=None)
def fresh(mid: str) -> dict:
    return phase6_missions([mid])[0]


# ------------------------------------------------------------------------------------------------ structure and the original missions

def test_the_new_missions_are_optional_and_the_originals_are_in_place():
    assert [m["id"] for m in DATA["missions"] if m["id"] in STORY] == STORY
    for mid in NEW:
        m = BY_ID[mid]
        assert m["role"] == "side_operation" and m["provenance"]["kind"] == "precomputed"
        assert not any(mid in o["unlock_requires"] for o in DATA["missions"] if o.get("role") != "side_operation")
    # unlock rules of the 29 story missions are the original ones (no new dependency anywhere)
    for m in DATA["missions"]:
        if m["id"] in STORY:
            assert set(m["unlock_requires"]) <= set(STORY)


def test_prerequisites_and_districts():
    exp = {"D7": ("neon_labs", ["D3"]), "D12": ("neon_labs", ["D6"]), "M11": ("sunset_bay", ["M4"]), "M12": ("sunset_bay", ["M6"]),
           "O5": ("circuit_harbor", ["O1"]), "O7": ("circuit_harbor", ["O3"])}
    for mid, (district, req) in exp.items():
        assert BY_ID[mid]["district"] == district and BY_ID[mid]["unlock_requires"] == req


def _close(a, b, rtol, path=""):
    if isinstance(a, dict):
        assert set(a) == set(b), f"{path}: keys differ"
        for k in a:
            if k in ("seconds",):
                continue
            _close(a[k], b[k], rtol, f"{path}/{k}")
    elif isinstance(a, list):
        assert len(a) == len(b), f"{path}: lengths differ"
        for i, (x, y) in enumerate(zip(a, b)):
            _close(x, y, rtol, f"{path}[{i}]")
    elif isinstance(a, float) and not isinstance(a, bool):
        assert b == pytest.approx(a, rel=rtol, abs=1e-9), f"{path}: {a} vs {b}"
    else:
        assert a == b, f"{path}: {a!r} vs {b!r}"


@pytest.mark.parametrize("mid", ["O5", "O7", "D12", "D7"])
def test_exact_missions_equal_a_fresh_build(mid):
    _close(json.loads(json.dumps(fresh(mid))), BY_ID[mid], rtol=1e-6)


@pytest.mark.parametrize("mid", ["M11", "M12"])
def test_monte_carlo_missions_equal_a_fresh_build_up_to_sampling_details(mid):
    new, old = fresh(mid), BY_ID[mid]
    assert new["reference"]["winning_keys"] == old["reference"]["winning_keys"]
    assert sorted(new["outcomes"]) == sorted(old["outcomes"])
    for k, o in old["outcomes"].items():
        assert new["outcomes"][k]["success"] == o["success"] and new["outcomes"][k]["units"] == o["units"]
    for sn, so in zip(new["ui"]["systems"], old["ui"]["systems"]):
        for opt, e in so["table"].items():
            assert sn["table"][opt]["rmse"] == pytest.approx(e["rmse"], rel=0.02)


# ------------------------------------------------------------------------------------------------ O5, O7: independent post-selection

def independent_fps_kappa(payload_spec: dict, mask: int, profile_name: str) -> tuple[float, float, int]:
    """Re-derive F_ps and kappa from an Aer density matrix with a separate projection code (no ``evaluate_protected``)."""
    prof = B.profile_obj(profile_name)
    payload = random_clifford_payload(PayloadSpec(**payload_spec))
    targets = [q for q in range(payload_spec["n"]) if (mask >> q) & 1]
    pc = build_protected(payload, len(targets), prof, targets=targets or None) if targets else build_protected(payload, 0, prof)
    qc = pc.circuit.copy()
    qc.save_density_matrix()
    sim = AerSimulator(method="density_matrix", noise_model=build_aer_noise_model(prof, readout=False))
    rho = np.asarray(sim.run(qc, shots=1).result().data()["density_matrix"])
    n, m = pc.n_data, len(pc.ancillas)
    assert tuple(pc.ancillas) == tuple(range(n, n + m))
    psi = Statevector.from_instruction(pc.data_circuit).data
    acc = np.zeros((2**n, 2**n), dtype=complex)
    for s in range(2**m):
        idx = (s << n) + np.arange(2**n)
        w = 1.0
        for j in range(m):  # probability that the RECORDED syndrome is all zero when the true syndrome bit j is (s >> j) & 1
            w *= prof.ro10 if (s >> j) & 1 else 1 - prof.ro01
        acc += w * rho[np.ix_(idx, idx)]
    kappa = float(np.trace(acc).real)
    return float(np.vdot(psi, acc @ psi).real / kappa), kappa, m


@pytest.mark.parametrize("mid,mask", [("O5", 0), ("O5", 2), ("O5", 8), ("O5", 15), ("O7", 10), ("O7", 12), ("O7", 6), ("O7", 15)])
def test_optimization_outcomes_match_an_independent_density_matrix_projection(mid, mask):
    cfg = next(d for d in DEFS if d["id"] == mid)["config"]
    f, k, m = independent_fps_kappa(cfg["payload"], mask, cfg["profile"])
    o = BY_ID[mid]["outcomes"][f"{mask}|none"]
    assert o["postselected_fidelity"] == pytest.approx(f, abs=1e-9) and o["acceptance"] == pytest.approx(k, abs=1e-9) and o["ancilla_qubits"] == m


def test_o5_the_hardware_limit_decides_and_only_one_design_wins():
    m = BY_ID["O5"]
    n = m["config_public"]["payload"]["n"]
    cap = m["config_public"]["cap_physical"]
    assert cap == 5 and m["reference"]["winning_keys"] == ["2|none"]
    for k, o in m["outcomes"].items():
        if o["success"]:
            assert n + o["ancilla_qubits"] <= cap
        if n + o["ancilla_qubits"] > cap:
            assert not o["success"] and not o["conditions"][0]["met"]  # an over-budget design never wins, however good it is
        assert o["units"]["physical_qubits"] == n + o["ancilla_qubits"]
    sh = m["ui"]["shortage"]
    assert sh["free_fidelity"] > sh["best_fit_fidelity"] + 0.03 and sh["free_physical_qubits"] > cap  # the shortage has a real cost


def test_o7_winners_are_exactly_the_efficient_minimal_overhead_designs_inside_the_spec():
    m = BY_ID["O7"]
    spec = m["config_public"]["spec"]
    rows = {k: o for k, o in m["outcomes"].items() if o.get("feasible")}
    inside = {k: o for k, o in rows.items() if o["postselected_fidelity"] >= spec["min_fidelity"] and o["acceptance"] >= spec["min_acceptance"]}
    assert inside, "the spec must be satisfiable"
    best = min((o["ancilla_qubits"], o["extra_two_qubit_gates"]) for o in inside.values())

    def dom(a, b):
        return (a["postselected_fidelity"] >= b["postselected_fidelity"] and a["acceptance"] >= b["acceptance"] and a["extra_two_qubit_gates"] <= b["extra_two_qubit_gates"]
                and a["ancilla_qubits"] <= b["ancilla_qubits"] and (a["postselected_fidelity"] > b["postselected_fidelity"] or a["acceptance"] > b["acceptance"]
                                                                    or a["extra_two_qubit_gates"] < b["extra_two_qubit_gates"] or a["ancilla_qubits"] < b["ancilla_qubits"]))
    expected = sorted(k for k, o in inside.items() if (o["ancilla_qubits"], o["extra_two_qubit_gates"]) == best and not any(dom(r, o) for kk, r in inside.items() if kk != k))
    assert expected == m["reference"]["winning_keys"] and len(expected) >= 1
    # the failure modes are physical: too many sentinels lose acceptance, too few miss the fidelity, a dominated design wastes quality
    assert not rows["15|none"]["success"] and rows["15|none"]["acceptance"] < spec["min_acceptance"]
    assert not rows["4|none"]["success"] and rows["4|none"]["postselected_fidelity"] < spec["min_fidelity"]
    assert not rows["6|none"]["success"] and rows["6|none"]["conditions"][-1]["met"] is False


# ------------------------------------------------------------------------------------------------ D12: product rule and exhaustive winners

def test_the_city_composition_rule_is_exact_on_a_combined_circuit():
    """Two disjoint grids simulated as ONE density matrix: fidelity and acceptance are the products of the single-grid values."""
    prof = PROFILES["gate_dominated"].with_(p2=0.02)
    specs = [({"n": 2, "depth": 3, "seed": 1}, [0]), ({"n": 2, "depth": 5, "seed": 4}, [1])]
    pcs = [build_protected(random_clifford_payload(PayloadSpec(**sp)), 1, prof, targets=t) for sp, t in specs]
    singles = []
    for pc in pcs:
        qc = pc.circuit.copy()
        qc.save_density_matrix()
        rho = np.asarray(AerSimulator(method="density_matrix", noise_model=build_aer_noise_model(prof, readout=False)).run(qc, shots=1).result().data()["density_matrix"])
        n, m = pc.n_data, len(pc.ancillas)
        psi = Statevector.from_instruction(pc.data_circuit).data
        acc = np.zeros((2**n, 2**n), dtype=complex)
        for s in range(2**m):
            idx = (s << n) + np.arange(2**n)
            w = np.prod([prof.ro10 if (s >> j) & 1 else 1 - prof.ro01 for j in range(m)])
            acc += w * rho[np.ix_(idx, idx)]
        kappa = float(np.trace(acc).real)
        singles.append((float(np.vdot(psi, acc @ psi).real / kappa), kappa))
    # combined circuit: qubits of grid 1 first, then grid 2 (data qubits and sentinels of each stay together)
    a, b = pcs
    qc = QuantumCircuit(a.circuit.num_qubits + b.circuit.num_qubits)
    qc.compose(a.circuit, qubits=list(range(a.circuit.num_qubits)), inplace=True)
    qc.compose(b.circuit, qubits=list(range(a.circuit.num_qubits, qc.num_qubits)), inplace=True)
    qc.save_density_matrix()
    rho = np.asarray(AerSimulator(method="density_matrix", noise_model=build_aer_noise_model(prof, readout=False)).run(qc, shots=1).result().data()["density_matrix"])
    n_tot = qc.num_qubits
    data_q = list(range(a.n_data)) + [a.circuit.num_qubits + i for i in range(b.n_data)]
    anc_q = [q for q in a.ancillas] + [a.circuit.num_qubits + q for q in b.ancillas]
    psi_a, psi_b = Statevector.from_instruction(a.data_circuit), Statevector.from_instruction(b.data_circuit)
    ideal = psi_a.tensor(psi_b)  # qiskit: tensor puts the argument on the lower qubits -> data qubits of grid 2 are the low bits
    dm = DensityMatrix(rho)
    # accept: all four... (here two) sentinels read 0 given the readout errors; keep sentinels in a fixed order
    probs_f, probs_k = 0.0, 0.0
    order_anc = anc_q
    for pattern in itertools.product([0, 1], repeat=len(order_anc)):
        w = np.prod([prof.ro10 if bit else 1 - prof.ro01 for bit in pattern])
        proj_idx = [i for i in range(2**n_tot) if all(((i >> q) & 1) == bit for q, bit in zip(order_anc, pattern))]
        sub = np.asarray(dm.data)[np.ix_(proj_idx, proj_idx)]
        probs_k += w * float(np.trace(sub).real)
        # data state of this branch: order of the remaining qubits is ascending, i.e. grid-1 data (low), then grid-2 data
        probs_f += w * float(np.vdot(ideal.data.reshape(2, 2, 2, 2).transpose(2, 3, 0, 1).reshape(-1), sub @ ideal.data.reshape(2, 2, 2, 2).transpose(2, 3, 0, 1).reshape(-1)).real)
    f_comb, k_comb = probs_f / probs_k, probs_k
    assert k_comb == pytest.approx(singles[0][1] * singles[1][1], abs=1e-9)
    assert f_comb == pytest.approx(singles[0][0] * singles[1][0], abs=1e-9)


def test_d12_rows_are_products_and_the_winners_are_exhaustive():
    m = BY_ID["D12"]
    ids = [s["id"] for s in m["ui"]["systems"]]
    tg, caps = m["ui"]["targets"], m["ui"]["caps"]
    opts = {s["id"]: s["options"] for s in m["ui"]["systems"]}
    winners = []
    for combo in itertools.product(*[sorted(opts[i], key=int) for i in ids]):
        picks = [opts[i][c] for i, c in zip(ids, combo)]
        anc, g = sum(p["ancillas"] for p in picks), sum(p["extra_two_qubit_gates"] for p in picks)
        key = "#".join(combo)
        if anc > caps["ancillas"] or g > caps["extra_gates"]:
            assert key not in m["outcomes"]
            continue
        F, K = math.prod(p["fidelity"] for p in picks), math.prod(p["acceptance"] for p in picks)
        row = m["outcomes"][key]
        assert row["totals"]["fidelity"] == pytest.approx(F, abs=1e-5) and row["totals"]["acceptance"] == pytest.approx(K, abs=1e-5)
        credits = 4.0 * anc + 0.5 * g + 0.002 * math.ceil(m["ui"]["base_shots"] / K)
        ok = F >= tg["fidelity"] and K >= tg["acceptance"] and credits <= tg["credits"]
        assert row["success"] == ok
        if ok:
            winners.append(key)
    assert sorted(winners) == m["reference"]["winning_keys"] and 1 <= len(winners) <= 8
    b = m["reference"]["baselines"]
    assert not b["one_sentinel_per_grid"]["success"] and not b["greedy_per_ancilla"]["success"]  # the obvious plans fail for a physical reason
    assert b["no_budget_best_fidelity"]["within_budget"] is False and b["no_budget_best_fidelity"]["acceptance"] < tg["acceptance"]


# ------------------------------------------------------------------------------------------------ M11, M12

def _rerun(task, profile_base, override, total, method, trials):
    prof = PROFILES[profile_base].with_(**override)
    from qta6.mitigation.experiments import evaluate_strategy, make_task, prepare_task_data

    td = prepare_task_data(make_task(task["n"], task["depth"], task["seed"]), prof)
    ch = {k: METHODS[method][k] for k in ("readout", "cal", "scales", "extrap", "alloc")}
    return evaluate_strategy(td, B._strategy_from_choice(ch, total), total, trials, 1).summary


@pytest.mark.parametrize("mid,sys_i,option", [("M11", 0, "raw"), ("M11", 1, "ro5"), ("M11", 2, "both5"), ("M12", 0, "4000|ro20"), ("M12", 1, "8000|zne2"), ("M12", 2, "4000|raw")])
def test_a_table_entry_is_reproduced_by_the_mitigation_engine(mid, sys_i, option):
    m = BY_ID[mid]
    cfg = next(d for d in DEFS if d["id"] == mid)["config"]
    entry = (cfg["conditions"] if mid == "M11" else cfg["stations"])[sys_i]
    sysd = m["ui"]["systems"][sys_i]
    if mid == "M11":
        total, method, shipped = entry["total"], option, sysd["table"][option]["rmse"]
    else:
        shots, method = option.split("|")
        total, shipped = int(shots), sysd["table"][option]["rmse"]
    s = _rerun(cfg["task"], entry["base"], entry["override"], total, method, 2 * B.PROFILE_SIZES["standard"]["trials"])
    assert math.sqrt(s.mse) == pytest.approx(shipped, rel=0.02)


def test_m11_winners_follow_the_stated_rule_and_doing_nothing_wins_on_the_quiet_day():
    m = BY_ID["M11"]
    tol = m["ui"]["tolerance"]
    systems = m["ui"]["systems"]
    correct = {}
    for sd in systems:
        t = sd["table"]
        best = min(e["mse_ratio_to_best"] for e in t.values())
        assert best == pytest.approx(1.0)
        acc = [n for n, e in t.items() if e["mse_ratio_to_best"] <= tol]
        cost = {n: (round(t[n]["qpu_time"], 6), t[n]["calibration_shots"]) for n in acc}
        lean = min(cost.values())
        correct[sd["id"]] = sorted(n for n in acc if cost[n] == lean)
        assert correct[sd["id"]] == sorted(n for n, e in t.items() if e["correct"])
    assert correct["quiet"] == ["raw"]  # not mitigating is the best answer when noise is tiny
    assert correct["storm"] == ["ro5"] and correct["fog"] == ["both5"]
    # ZNE is a variance trap on the quiet and readout days
    for day in ("quiet", "storm"):
        sd = next(s for s in systems if s["id"] == day)
        assert sd["table"]["zne3"]["mse_ratio_to_best"] > 3 and sd["table"]["zne2"]["mse_ratio_to_best"] > 3
    expected = ["#".join(c) for c in itertools.product(*[correct[s["id"]] for s in systems])]
    assert m["reference"]["winning_keys"] == expected == ["raw#ro5#both5"]
    # the QPU-time column is physical: ZNE with scales 1,3 doubles the circuit time, 1,3,5 triples it
    fog = next(s for s in systems if s["id"] == "fog")
    assert fog["table"]["zne2"]["qpu_time"] == pytest.approx(2.0, abs=0.01) and fog["table"]["zne3"]["qpu_time"] == pytest.approx(3.0, abs=0.01)


def test_m12_winners_are_exhaustive_and_the_equal_split_fails():
    m = BY_ID["M12"]
    ui = m["ui"]
    cap, shares = ui["cap_total"], ui["shares"]
    methods = list(ui["methods"])
    winners, n_rows = [], 0
    for sc in itertools.product(shares, repeat=3):
        if sum(sc) > cap:
            continue
        for mc in itertools.product(methods, repeat=3):
            key = "#".join(f"{s}|{x}" for s, x in zip(sc, mc))
            n_rows += 1
            ok = all(sysd["table"][f"{s}|{x}"]["rmse"] <= sysd["target_rmse"] for sysd, s, x in zip(ui["systems"], sc, mc))
            assert m["outcomes"][key]["success"] == ok and m["outcomes"][key]["units"]["shots"] == sum(sc)
            if ok:
                winners.append(key)
    assert n_rows == len(m["outcomes"]) and sorted(winners) == m["reference"]["winning_keys"] and winners
    assert not m["reference"]["baselines"]["equal_split"]["any_success"]
    # every winner gives the extra shots to the station that needs them (the gate-noise station)
    for k in winners:
        shots = [int(p.split("|")[0]) for p in k.split("#")]
        assert shots == [4000, 8000, 4000]
    # the limits are not trivial: no plan under the cap reaches every target with only 4000 shots at the gate-noise station
    reef = ui["systems"][1]["table"]
    assert all(not e["met"] for k, e in reef.items() if k.startswith("4000|"))


# ------------------------------------------------------------------------------------------------ D7

def test_d7_labels_match_an_independent_density_matrix_calculation():
    m = BY_ID["D7"]
    cfg = next(d for d in DEFS if d["id"] == "D7")["config"]
    prof = B.profile_obj(cfg["profile"])
    pc = build_protected(random_clifford_payload(PayloadSpec(**cfg["payload"])), cfg["k"], prof)
    alarm = tuple(cfg["alarm"])
    assert tuple(m["ui"]["observed_syndrome"]) == alarm
    psi = Statevector.from_instruction(pc.data_circuit).data
    n, k = pc.n_data, len(pc.ancillas)
    counts = {"real": 0, "phantom": 0, "inconsistent": 0}
    for c in m["ui"]["candidates"]:
        loc = FaultLocation(c["qubit"], c["after_instruction"], c["pauli"], "x")
        rho = DensityMatrix(_with_fault(pc.circuit, loc)).data  # a DIFFERENT simulator path from the generator (density matrix, not statevector)
        probs = {s: float(np.trace(rho[np.ix_((s << n) + np.arange(2**n), (s << n) + np.arange(2**n))]).real) for s in range(2**k)}
        s_obs = max(probs, key=probs.get)  # a single Pauli fault in a Clifford circuit produces ONE syndrome with certainty
        assert probs[s_obs] == pytest.approx(1.0, abs=1e-9)
        synd = tuple((s_obs >> j) & 1 for j in range(k))
        assert list(synd) == m["reference"]["syndromes"][c["id"]]
        idx = (s_obs << n) + np.arange(2**n)
        fid = float(np.vdot(psi, rho[np.ix_(idx, idx)] @ psi).real)
        truth = "inconsistent" if synd != alarm else ("phantom" if fid > 1 - 1e-8 else "real")
        assert m["reference"]["labels"][c["id"]] == truth, c
        counts[truth] += 1
    assert all(v >= 1 for v in counts.values()) and sum(counts.values()) == len(m["ui"]["candidates"])
    # syndromes from the independent Pauli-propagation code agree too
    for c in m["ui"]["candidates"]:
        assert list(syndrome_of_fault(pc, FaultLocation(c["qubit"], c["after_instruction"], c["pauli"], "x"))) == m["reference"]["syndromes"][c["id"]]


def test_d7_alarm_statistics_are_probabilities_and_readout_noise_makes_phantoms_dominate():
    sc = {s["profile"]: s for s in BY_ID["D7"]["ui"]["scenarios"]}
    for s in sc.values():
        assert 0 < s["rejected"] < 1 and s["phantom_share"] + s["real_share"] == pytest.approx(1.0)
    assert sc["readout_dominated"]["phantom_share"] > 0.5 > sc["gate_dominated"]["phantom_share"]  # readout errors create alarms without damage


def test_triage_evaluation_rule():
    truth = {"a": "real", "b": "phantom", "c": "inconsistent"}
    assert evaluate_triage(truth, dict(truth))["success"]
    r = evaluate_triage(truth, {"a": "real", "b": "real", "c": "inconsistent"})
    assert not r["success"] and r["wrong"] == ["b"] and r["score"] == pytest.approx(66.7)
    assert evaluate_triage(truth, {"a": "real"})["unlabelled"] == ["b", "c"]
    with pytest.raises(ValueError):
        evaluate_triage(truth, {"zzz": "real"})
    with pytest.raises(ValueError):
        evaluate_triage(truth, {"a": "maybe"})
