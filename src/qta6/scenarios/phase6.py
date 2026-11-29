"""Phase VI side operations built on the scientific engine: D7, D12, M11, M12, O5, O7.

These missions are *optional* (``role: "side_operation"``): no unlock rule of the 29 story missions depends on them, and the original
mission data is never touched (``scripts/add_phase6_missions.py`` merges them into ``frontend/public/data/campaign.json`` and refuses to
write if any original mission would change).

Every number comes from an engine run: exact Aer density matrices (detection, protection optimisation), seeded Monte-Carlo trials of the
mitigation estimators, exact noiseless statevector fault injection (D7). Portfolio missions (D12, M11, M12) compose per-system results from
those runs with exact composition rules documented in ``docs/new_mission_validation.md``.
"""

from __future__ import annotations

import itertools
import math
from typing import Any

import numpy as np

from ..circuits.clifford import PayloadSpec, random_clifford_payload
from ..core.rng import stream
from ..detection.evaluate import build_protected, simulate_density_matrix, _syndrome_blocks, readout_accept_weights
from ..detection.faults import FaultLocation, enumerate_locations, syndrome_of_fault, _with_fault
from ..game import feedback as fb
from ..game.economy import credit_cost
from ..game.engine import _units
from ..game.grading import grade_table
from ..game.missions import DET_PAYLOAD, _m
from ..game.scoring import Component, lower_better, higher_better, score_from_components
from ..mitigation.experiments import Strategy, evaluate_strategy, make_task, prepare_task_data
from . import build as B

# ---------------------------------------------------------------------------------------------------------------------------------
# definitions
# ---------------------------------------------------------------------------------------------------------------------------------

O5_PAYLOAD = {"n": 4, "depth": 8, "seed": 8}
O7_PAYLOAD = {"n": 4, "depth": 6, "seed": 4}

DEFS: list[dict] = [
    _m("O5", "circuit_harbor", 5, "Hardware Shortage", "advanced", "optimization", "optimization",
       "A storm took half of the harbor's processors offline. Only five physical qubits are left for a four-qubit core: you can afford one sentinel, not four.",
       "A hardware limit counts physical qubits, not just ancillas. The best protection that fits is often far from the best protection that exists.",
       "gate_dominated", 40, {},
       ["Pick one protection candidate that fits the hardware"], [r"At most 5 physical qubits (4 core + 1 sentinel)"],
       [r"Fits the hardware", "Pareto-efficient among the designs that fit", r"Fidelity $\ge 0.94$", r"Acceptance $\kappa\ge 0.9$"], ["O1"],
       {"source": "detection", "payload": O5_PAYLOAD, "profile": "gate_dominated", "cap_physical": 5, "min_fidelity": 0.94, "min_acceptance": 0.9}),
    _m("O7", "circuit_harbor", 7, "Efficient Factory", "advanced", "optimization", "optimization",
       "The harbor factory has a production spec. Every extra sentinel costs a qubit, extra gates and accepted shots. Build the leanest design that still meets the spec.",
       "Multi-objective optimisation: fidelity, acceptance, extra gates and ancillas trade off; the best design inside a specification is the cheapest efficient one.",
       "gate_dominated", 70, {"ancilla_qubits": 4},
       ["Pick one protection candidate"], [r"At most 4 ancillas"],
       [r"Fidelity $\ge 0.955$", r"Acceptance $\kappa\ge 0.88$", "Lowest overhead inside the spec", "Not dominated inside the spec"], ["O3"],
       {"source": "detection", "payload": O7_PAYLOAD, "profile": "gate_dominated", "cap_ancilla": 4,
        "spec": {"min_fidelity": 0.955, "min_acceptance": 0.88}}),
]


# --- shared descriptions -----------------------------------------------------------------------------------------------------------
D7_SCENARIOS = ["gate_dominated", "readout_dominated", "gate_dominated_noisy"]

DEFS += [
    _m("D7", "neon_labs", 7, "Phantom Signal", "advanced", "detection", "triage",
       "A sentinel fired, but the city's data may be perfectly fine: the alarm itself can be the fault. Sort the suspects into real faults and phantoms.",
       "A sentinel alarm does not prove that the data is damaged. Faults in the checking circuitry can raise an alarm while the data stays intact, and some of them still corrupt it.",
       "clean", 70, {},
       ["For every suspect choose: not consistent with the alarm / real fault (data damaged) / phantom (data intact)", "Submit the triage"],
       ["The triage is judged against exact noiseless fault injection (Qiskit statevector)"],
       ["Label every suspect correctly"], ["D3"],
       {"payload": DET_PAYLOAD, "k": 2, "profile": "clean", "alarm": [1, 0], "seed": 11,
        "quota": {"real_payload": 2, "real_check": 1, "phantom_check": 2, "phantom_payload": 1, "inconsistent": 2}}),
    _m("D12", "neon_labs", 12, "Operation Silent Circuit", "advanced", "detection", "portfolio",
       "Three city grids failed their self-checks at once. You have four spare ancilla qubits, ten extra gates and a fixed credit allowance for all three: repair the whole city, not one grid.",
       "Protection under one shared budget: the city runs as one shot, so its fidelity and acceptance are products over the grids; the best plan is not the best plan per grid.",
       "gate_dominated", 90, {},
       ["Choose a sentinel placement for each of the three grids", "Execute the plan"],
       [r"Shared budget: at most 4 ancillas and 10 extra two-qubit gates in total"],
       [r"Combined fidelity $F_{\mathrm{city}}\ge 0.85$", r"Combined acceptance $\kappa_{\mathrm{city}}\ge 0.72$", "Within the shared budget and credit allowance"], ["D6"],
       {"zones": [{"id": "A", "name": "Harbor Grid", "profile": "gate_dominated", "payload": {"n": 3, "depth": 7, "seed": 3},
                   "blurb": "Cleanest grid: low noise, shallow wiring."},
                  {"id": "B", "name": "Tunnel Grid", "profile": "gate_dominated_noisy", "payload": {"n": 3, "depth": 7, "seed": 5},
                   "blurb": "Noisy two-qubit gates: each fault costs more here."},
                  {"id": "C", "name": "Tower Grid", "profile": "gate_dominated_noisy", "payload": {"n": 3, "depth": 7, "seed": 8},
                   "blurb": "Noisy, with wires that are cheap to guard on some qubits and expensive on others."}],
        "caps": {"ancillas": 4, "extra_gates": 10}, "targets": {"fidelity": 0.85, "acceptance": 0.72, "credits": 30.0}, "base_shots": 2000}),
    _m("M11", "sunset_bay", 11, "The Perfect Estimate", "advanced", "mitigation", "portfolio",
       "Three measurement days, three kinds of noise. A precise estimate is not the one with the most mitigation: it is the leanest method that is accurate enough.",
       "Compare no mitigation, readout calibration, zero-noise extrapolation and their combination by accuracy and by QPU time. On a quiet day, doing nothing can be the best answer.",
       "gate_dominated", 180, {"shots": 84000},
       ["Choose a method for each measurement day", "Execute the plan (it uses 28000 shots; the allowance is 84000)"],
       [r"Shot allowance 84000 for the whole mission"],
       [r"Each day: $\mathrm{MSE}\le 1.5\times$ the best of the five methods", "Each day: the least QPU time among the accurate methods"], ["M4"],
       {"task": {"n": 3, "depth": 2, "seed": 4}, "tolerance": 1.5,
        "conditions": [{"id": "quiet", "name": "Quiet morning", "base": "gate_dominated", "override": {"p1": 0.0001, "p2": 0.001, "ro01": 0.001, "ro10": 0.001}, "total": 4000,
                        "blurb": "Gate and readout errors are both tiny."},
                       {"id": "storm", "name": "Readout storm", "base": "readout_dominated", "override": {}, "total": 4000,
                        "blurb": "The detectors misread asymmetrically; gates are fine."},
                       {"id": "fog", "name": "Gate fog", "base": "gate_dominated", "override": {"p2": 0.02}, "total": 20000,
                        "blurb": "Two-qubit gates are noisy and there are plenty of shots."}]}),
    _m("M12", "sunset_bay", 12, "Operation Lost Frequencies", "advanced", "mitigation", "portfolio",
       "Three island sensor stations report on the same frequency, each with its own noise. You have 16000 shots for the night: decide where the shots go and how much of each station's share is spent on calibration.",
       "Limited shots must be allocated across systems with different noise: calibration and extrapolation pay off only where the noise is, and only with enough shots to afford them.",
       "gate_dominated", 140, {"shots": 48000},
       ["Choose each station's shot share (4000 or 8000), its calibration and its method", "Execute the plan (shares total at most 16000)"],
       [r"At most 16000 shots per night; shot allowance 48000 for the whole mission"],
       [r"Cape Station RMSE $\le 0.028$", r"Reef Station RMSE $\le 0.033$", r"Lagoon Station RMSE $\le 0.02$"], ["M6"],
       {"task": {"n": 3, "depth": 2, "seed": 4}, "cap_total": 16000, "shares": [4000, 8000],
        "stations": [{"id": "cape", "name": "Cape Station", "base": "readout_dominated", "override": {}, "target_rmse": 0.028,
                      "blurb": "Strong asymmetric readout error."},
                     {"id": "reef", "name": "Reef Station", "base": "gate_dominated", "override": {"p2": 0.02}, "target_rmse": 0.033,
                      "blurb": "Strong gate noise on a deep-water cable."},
                     {"id": "lagoon", "name": "Lagoon Station", "base": "gate_dominated", "override": {"p1": 0.0001, "p2": 0.001, "ro01": 0.001, "ro10": 0.001}, "target_rmse": 0.02,
                      "blurb": "A calm station with tiny errors."}]}),
]

# Method menu shared by M11 and M12 (the choice dicts are the existing mitigation strategy dimensions)
METHODS: dict[str, dict] = {
    "raw": {"label": "No mitigation", "readout": "none", "cal": "5", "scales": "1", "extrap": "richardson", "alloc": "uniform"},
    "ro5": {"label": "Readout calibration (5% of shots)", "readout": "tensor", "cal": "5", "scales": "1", "extrap": "richardson", "alloc": "uniform"},
    "ro20": {"label": "Readout calibration (20% of shots)", "readout": "tensor", "cal": "20", "scales": "1", "extrap": "richardson", "alloc": "uniform"},
    "zne2": {"label": "ZNE, scales 1 and 3 (linear)", "readout": "none", "cal": "5", "scales": "1,3", "extrap": "linear", "alloc": "uniform"},
    "both5": {"label": "Readout (5%) + ZNE scales 1 and 3", "readout": "tensor", "cal": "5", "scales": "1,3", "extrap": "linear", "alloc": "uniform"},
}
M11_METHODS = ["raw", "ro5", "zne2", "zne3", "both5"]
METHODS["zne3"] = {"label": "ZNE, scales 1, 3, 5 (Richardson)", "readout": "none", "cal": "5", "scales": "1,3,5", "extrap": "richardson", "alloc": "uniform"}



# ---------------------------------------------------------------------------------------------------------------------------------
# D7 Phantom Signal: exact triage of single faults that explain one alarm
# ---------------------------------------------------------------------------------------------------------------------------------

def data_given_alarm(pc, loc: FaultLocation) -> tuple[tuple[int, ...], float, float | None]:
    """Exact (noiseless statevector) result of one Pauli fault in a Clifford protected circuit.

    Returns ``(syndrome, probability of that syndrome, fidelity of the data state with the ideal one given that syndrome)``.
    For a Clifford circuit and a single Pauli fault the syndrome is deterministic, so the probability is 1.
    """
    from qiskit.quantum_info import Statevector

    psi = Statevector.from_instruction(pc.data_circuit).data
    sv = Statevector.from_instruction(_with_fault(pc.circuit, loc)).data
    m = len(pc.ancillas)
    amp = sv.reshape(2**m, 2**pc.n_data)  # row = ancilla pattern, column = data basis state
    synd = syndrome_of_fault(pc, loc)
    row = amp[sum(b << j for j, b in enumerate(synd))]
    p = float(np.vdot(row, row).real)
    fid = float(abs(np.vdot(psi, row)) ** 2 / p) if p > 1e-12 else None
    return synd, p, fid


def _checks_text(synd) -> str:
    fired = [j for j, b in enumerate(synd) if b]
    return "no check" if not fired else ("check " + ", ".join(map(str, fired)) if len(fired) == 1 else "checks " + " and ".join(map(str, fired)))


def _location_text(pc, loc: FaultLocation) -> str:
    wire = f"core qubit {loc.qubit}" if loc.qubit < pc.n_data else f"sentinel qubit {loc.qubit - pc.n_data}"
    when = "at the start of the run" if loc.after_instruction is None else f"after gate #{loc.after_instruction}"
    return f"{loc.pauli} on {wire}, {when}"


def alarm_statistics(payload_spec: dict, k: int, profile_name: str) -> dict:
    """Exact noisy statistics of the discarded shots (Aer density matrix): how many rejected shots held data that was still ideal.

    ``phantom_share`` = <psi| rho_rej |psi> / tr(rho_rej), where rho_rej collects every syndrome block weighted by the probability that the recorded syndrome is non-zero
    (readout errors included). It is the exact probability that a discarded shot's data qubits were in the intended state.
    """
    from qiskit.quantum_info import Statevector

    prof = B.profile_obj(profile_name)
    payload = random_clifford_payload(PayloadSpec(**payload_spec))
    pc = build_protected(payload, k, prof)
    rho = simulate_density_matrix(pc.circuit, prof)
    m = len(pc.ancillas)
    blocks = _syndrome_blocks(rho, pc.n_data, m)
    w = readout_accept_weights(m, prof.ro01, prof.ro10)
    psi = Statevector.from_instruction(pc.data_circuit).data
    rej = sum((1 - wi) * b for wi, b in zip(w, blocks))
    p_rej = float(np.trace(rej).real)
    intact = float(np.vdot(psi, rej @ psi).real / p_rej)
    return {"profile": profile_name, "rejected": p_rej, "phantom_share": intact, "real_share": 1 - intact,
            "description": B.MISSION_NOISE[profile_name]["description"]}


def build_triage_mission(m: dict, size: dict) -> tuple[dict, dict, dict]:
    cfg = m["config"]
    prof = B.profile_obj(cfg["profile"])
    payload = random_clifford_payload(PayloadSpec(**cfg["payload"]))
    pc = build_protected(payload, cfg["k"], prof)
    rng = stream(cfg["seed"], "triage")
    alarm = tuple(cfg["alarm"])
    locs = [l for l in enumerate_locations(pc) if l.after_instruction is not None]
    classified = []
    for l in locs:
        synd, p, fid = data_given_alarm(pc, l)
        if synd == alarm and fid is not None:
            kind = "phantom" if fid > 1 - 1e-8 else "real"
            classified.append((l, kind))
    pools = {"real_payload": [l for l, k in classified if k == "real" and l.origin == "payload"],
             "real_check": [l for l, k in classified if k == "real" and l.origin == "check"],
             "phantom_check": [l for l, k in classified if k == "phantom" and l.origin == "check"],
             "phantom_payload": [l for l, k in classified if k == "phantom" and l.origin == "payload"]}
    inconsistent_pool = [l for l in locs if syndrome_of_fault(pc, l) != alarm and any(syndrome_of_fault(pc, l))]
    picks: list[tuple[FaultLocation, str]] = []
    for name, n in cfg["quota"].items():
        if name == "inconsistent":
            pool = inconsistent_pool
        else:
            pool = pools[name]
        if len(pool) < n:
            raise ValueError(f"not enough '{name}' fault locations for the quota ({len(pool)} < {n})")
        idx = rng.choice(len(pool), size=n, replace=False)
        for i in idx:
            truth = "inconsistent" if name == "inconsistent" else ("real" if name.startswith("real") else "phantom")
            picks.append((pool[int(i)], truth))
    order = rng.permutation(len(picks))
    picks = [picks[int(i)] for i in order]
    cands, labels, reasons, synds = [], {}, {}, {}
    for i, (l, truth) in enumerate(picks):
        cid = f"c{i}"
        synd, p, fid = data_given_alarm(pc, l)
        cands.append({"id": cid, "qubit": l.qubit, "after_instruction": l.after_instruction, "pauli": l.pauli, "label": _location_text(pc, l)})
        labels[cid] = truth
        synds[cid] = list(synd)
        if truth == "inconsistent":
            reasons[cid] = (f"This fault flips {_checks_text(synd)}, but the alarm shows {_checks_text(alarm)}: it cannot have caused this alarm.")
        elif truth == "real":
            reasons[cid] = (f"The alarm matches and the data is damaged: the data state overlaps the intended state only with fidelity {fid:.3f}. "
                            f"{'The fault sits in the checking circuitry but it propagates into the data.' if l.origin == 'check' else 'It is a genuine fault of the core circuit that the sentinels caught.'}")
        else:
            reasons[cid] = (f"The alarm matches but the data is intact (fidelity {fid:.3f} with the intended state): "
                            f"{'the fault is in the checking circuitry and flips only the sentinel.' if l.origin == 'check' else 'the sentinel sees this core fault, but the rest of the circuit turns it into an operator that leaves the intended output state unchanged (the state is its eigenstate).'} A false alarm.")
    ui = {"circuit_gates": B.gates_of(pc.circuit), "n_data": pc.n_data, "ancillas": list(pc.ancillas), "observed_syndrome": list(alarm), "candidates": cands,
          "choices": [{"id": "inconsistent", "label": "Not consistent with the alarm"}, {"id": "real", "label": "Real fault: the data is damaged"},
                      {"id": "phantom", "label": "Phantom: false alarm, data intact"}],
          "scenarios": [alarm_statistics(cfg["payload"], cfg["k"], name) for name in D7_SCENARIOS],
          "all_consistent": {"total": len(classified), "real": sum(1 for _, k in classified if k == "real"), "phantom": sum(1 for _, k in classified if k == "phantom"),
                             "phantom_from_check": len(pools["phantom_check"]), "real_from_check": len(pools["real_check"])}}
    ref = {"labels": labels, "reasons": reasons, "syndromes": synds,
           "method": "noiseless Qiskit statevector with one inserted Pauli fault; data fidelity measured in the ancilla pattern that the fault produces"}
    return ui, {}, ref


# ---------------------------------------------------------------------------------------------------------------------------------
# portfolio missions (D12, M11, M12): one run executes a plan that spans several independent systems
# ---------------------------------------------------------------------------------------------------------------------------------

def _score(parts: list[Component]) -> dict:
    return score_from_components(parts)


def _r(x: float, nd: int = 6) -> float:
    return round(float(x), nd)


def _row(conds: list[dict], success: bool, score: float, plain: str, units: dict, totals: dict, per: list[dict], kind: str) -> dict:
    """Compact portfolio row: texts shared by all rows (condition wording, scientific/math/reference explanation) live once in ``ui``."""
    return {"units": units, "totals": totals, "per_system": per, "conditions": [{"id": c["id"], "met": c["met"]} for c in conds],
            "success": success, "score": score, "explanation": {"plain": plain}, "result_kind": kind}


D12_EXPLANATION = {
    "scientific": "The three grids occupy disjoint qubits and the noise model has no crosstalk, so the city state is a product state: its fidelity is the product of the grid fidelities, and a shot is kept only if every grid's sentinels are quiet.",
    "math": r"$F_{\mathrm{city}}=\prod_i F_i,\quad \kappa_{\mathrm{city}}=\prod_i \kappa_i,\quad \text{raw shots}=\lceil 2000/\kappa_{\mathrm{city}}\rceil$",
    "refs": ["research/03_error_detection.md"]}
M11_EXPLANATION = {
    "scientific": "Each day is an independent seeded Monte-Carlo comparison of the five methods with the same total shots. ZNE lowers bias but multiplies the variance and the QPU time; readout calibration pays only when readout error is large.",
    "math": r"$\mathrm{MSE}=\mathrm{bias}^2+\mathrm{Var},\qquad \text{QPU time}=\big(\sum_k n_k\lambda_k+n_{\mathrm{cal}}\big)/n_{\mathrm{total}}$, where $n_k$ shots run at noise scale $\lambda_k$ and $n_{\mathrm{cal}}$ shots calibrate.",
    "refs": ["research/05_error_mitigation.md"]}
M12_EXPLANATION = {
    "scientific": "Every station is an independent seeded Monte-Carlo estimate. More shots shrink the variance as 1/N; calibration moves shots away from the signal but removes readout bias; extrapolation removes gate bias at the price of variance, so it needs shots to be worth it.",
    "math": r"$\mathrm{RMSE}=\sqrt{\mathrm{bias}^2+\sigma^2/N_{\mathrm{eff}}}$, with $N_{\mathrm{eff}}$ the shots left for the signal",
    "refs": ["research/05_error_mitigation.md", "research/06_shot_allocation.md"]}


def build_d12(m: dict, size: dict) -> tuple[dict, dict, dict]:
    cfg = m["config"]
    zones, caps, tg, base_shots = cfg["zones"], cfg["caps"], cfg["targets"], cfg["base_shots"]
    tables: dict[str, dict[str, dict]] = {}
    systems = []
    for z in zones:
        dcfg = {"payload": z["payload"], "profile": z["profile"], "t_count": 0, "modes": ["none"], "min_gain": 0.0, "min_acceptance": 0.0}
        ui_z, out_z, _ = B.detection_table(dcfg, {"resources": {"caps": {"ancilla_qubits": z["payload"]["n"]}}})
        opts: dict[str, dict] = {}
        for key, o in out_z.items():
            if o.get("feasible") and o["validity"]["checks_valid"] and o["accepted"]:
                k = len(o["targets"])
                label = "no sentinels" if k == 0 else f"{k} sentinel{'s' if k > 1 else ''} on core qubit{'s' if k > 1 else ''} {', '.join(map(str, o['targets']))}"
                opts[str(o["mask"])] = {"label": label, "targets": o["targets"], "ancillas": o["ancilla_qubits"], "extra_two_qubit_gates": o["extra_two_qubit_gates"],
                                        "fidelity": _r(o["postselected_fidelity"]), "acceptance": _r(o["acceptance"])}
        tables[z["id"]] = opts
        systems.append({"id": z["id"], "name": z["name"], "blurb": z["blurb"], "profile": z["profile"], "n": z["payload"]["n"], "payload_gates": ui_z["payload_gates"],
                        "options": opts, "noise": B.MISSION_NOISE[z["profile"]]["description"]})
    ids = [z["id"] for z in zones]
    keys_by_zone = [sorted(tables[i], key=int) for i in ids]
    f_base = math.prod(tables[i]["0"]["fidelity"] for i in ids)
    cond_text = {"budget": rf"Shared budget: at most {caps['ancillas']} ancillas and {caps['extra_gates']} extra two-qubit gates in total",
                 "fidelity": rf"Combined fidelity $F_{{\mathrm{{city}}}}\ge {tg['fidelity']}$",
                 "acceptance": rf"Combined acceptance $\kappa_{{\mathrm{{city}}}}\ge {tg['acceptance']}$",
                 "credits": rf"Credit cost of the plan $\le {tg['credits']}$"}
    rows: dict[str, dict] = {}
    all_plans: dict[str, dict] = {}
    for combo in itertools.product(*keys_by_zone):
        picks = [tables[i][c] for i, c in zip(ids, combo)]
        F = math.prod(p["fidelity"] for p in picks)
        K = math.prod(p["acceptance"] for p in picks)
        anc = sum(p["ancillas"] for p in picks)
        g = sum(p["extra_two_qubit_gates"] for p in picks)
        shots = math.ceil(base_shots / K)
        units = {"ancilla_qubits": anc, "extra_two_qubit_gates": g, "shots": shots}
        credits = credit_cost(units)
        within = anc <= caps["ancillas"] and g <= caps["extra_gates"]
        key = "#".join(combo)
        all_plans[key] = {"F": F, "K": K, "anc": anc, "g": g, "credits": credits, "within": within}
        if not within:
            continue
        conds = [B.cond("budget", cond_text["budget"], True), B.cond("fidelity", cond_text["fidelity"], F >= tg["fidelity"]),
                 B.cond("acceptance", cond_text["acceptance"], K >= tg["acceptance"]), B.cond("credits", cond_text["credits"], credits <= tg["credits"] + 1e-9)]
        comps = [Component("combined fidelity", F, higher_better(F, f_base, 0.93), 0.5, "exact", "product of the three post-selected fidelities"),
                 Component("combined acceptance", K, higher_better(K, tg["acceptance"] - 0.2, 1.0), 0.3, "exact", "product of the three acceptance probabilities"),
                 Component("credit cost", credits, lower_better(credits, 0.0, tg["credits"] * 1.5), 0.2, "deterministic rule")]
        sc = _score(comps)
        unmet = [cond_text[c["id"]] for c in conds if not c["met"]]
        plain = ("All targets are met: the whole city is protected inside the shared budget." if not unmet else
                 f"{len(conds) - len(unmet)} of {len(conds)} goals met. Not met: {'; '.join(unmet)}.")
        rows[key] = _row(conds, all(c["met"] for c in conds), sc["score"], plain, units,
                         {"ancillas": anc, "extra_gates": g, "fidelity": _r(F), "acceptance": _r(K), "shots": shots, "credits": _r(credits, 4)},
                         [{"id": i, "option": c} for i, c in zip(ids, combo)], "exact_numerical")
    winners = sorted(k for k, r in rows.items() if r["success"])

    def greedy() -> str:
        cur = ["0"] * len(ids)

        def metric(plan): return math.prod(tables[i][c]["fidelity"] for i, c in zip(ids, plan))
        while True:
            best, best_gain = None, 0.0
            for zi in range(len(ids)):
                for c in keys_by_zone[zi]:
                    if c == cur[zi]:
                        continue
                    trial = cur.copy(); trial[zi] = c
                    key = "#".join(trial)
                    if key not in all_plans or not all_plans[key]["within"]:
                        continue
                    d_anc = all_plans[key]["anc"] - all_plans["#".join(cur)]["anc"]
                    if d_anc <= 0:
                        continue
                    gain = (metric(trial) - metric(cur)) / d_anc
                    if gain > best_gain:
                        best, best_gain = trial, gain
            if best is None:
                return "#".join(cur)
            cur = best
    greedy_key = greedy()
    one_each = max((k for k, p in all_plans.items() if p["within"] and p["anc"] == len(ids)), key=lambda k: all_plans[k]["F"])
    free = max(all_plans, key=lambda k: all_plans[k]["F"])
    ref = {"winning_keys": winners, "n_plans": len(all_plans), "n_within_budget": len(rows),
           "baselines": {"greedy_per_ancilla": {"key": greedy_key, "success": rows[greedy_key]["success"] if greedy_key in rows else False,
                                                "fidelity": _r(all_plans[greedy_key]["F"]), "acceptance": _r(all_plans[greedy_key]["K"])},
                         "one_sentinel_per_grid": {"key": one_each, "success": rows[one_each]["success"], "fidelity": _r(all_plans[one_each]["F"]), "acceptance": _r(all_plans[one_each]["K"])},
                         "no_budget_best_fidelity": {"key": free, "fidelity": _r(all_plans[free]["F"]), "acceptance": _r(all_plans[free]["K"]), "ancillas": all_plans[free]["anc"],
                                                     "extra_gates": all_plans[free]["g"], "within_budget": all_plans[free]["within"]}},
           "optimality_scope": "exhaustive over all sentinel placements of the three grids (every plan was evaluated)"}
    ui = {"systems": systems, "caps": caps, "targets": tg, "base_shots": base_shots, "dims": [{"id": "option", "label": "Sentinel placement"}],
          "condition_text": cond_text, "explanation": D12_EXPLANATION, "plan_kind": "detection", "baseline_fidelity": _r(f_base)}
    return ui, rows, ref


def _method_table(task_cfg: dict, prof, total: int, trials: int, methods: list[str]) -> dict[str, dict]:
    """Per-method results (Monte-Carlo, seeded) for one profile and one total shot budget."""
    dims = {k: sorted({METHODS[n][k] for n in methods}) for k in ("readout", "cal", "scales", "extrap", "alloc")}
    out, meta = B.mitigation_table(task_cfg, prof, total, dims, trials)
    base = meta["unmitigated"]
    res: dict[str, dict] = {}
    for name in methods:
        ch = {k: METHODS[name][k] for k in ("readout", "cal", "scales", "extrap", "alloc")}
        key = "|".join(ch[k] for k in dims)
        o = out[key]
        s = o["summary"]
        scales = o["scales"]
        alloc = o["example_allocation"]
        qpu = (sum(n * sc for n, sc in zip(alloc, scales)) + o["resources"]["calibration_shots"] + o["resources"]["pilot_shots"]) / total
        res[name] = {"label": METHODS[name]["label"], "mse": s["mse"], "rmse": math.sqrt(s["mse"]), "bias": s["bias"], "variance": s["variance"],
                     "mse_ratio": s["mse"] / base["mse"], "qpu_time": qpu, "calibration_shots": o["resources"]["calibration_shots"], "total": total, "scales": scales}
    res["_unmitigated"] = {"mse": base["mse"], "rmse": math.sqrt(base["mse"]), "bias": base["bias"], "variance": base["variance"], "ideal": meta["ideal"]}
    return res


def _profile_for(c: dict):
    return B.PROFILES[c["base"]].with_(**c["override"])


def build_m11(m: dict, size: dict) -> tuple[dict, dict, dict]:
    cfg = m["config"]
    trials = 2 * size["trials"]
    conds_cfg = cfg["conditions"]
    tol = cfg["tolerance"]
    tabs, systems = {}, []
    for c in conds_cfg:
        prof = _profile_for(c)
        t = _method_table(cfg["task"], prof, c["total"], trials, M11_METHODS)
        tabs[c["id"]] = t
        best = min(t[n]["mse"] for n in M11_METHODS)
        accurate = [n for n in M11_METHODS if t[n]["mse"] <= tol * best]
        cost = lambda n: (round(t[n]["qpu_time"], 6), t[n]["calibration_shots"])  # noqa: E731  (least QPU time first, then least calibration)
        leanest = min(cost(n) for n in accurate)
        correct = [n for n in accurate if cost(n) == leanest]
        table = {n: {"label": METHODS[n]["label"], "mse": _r(t[n]["mse"], 8), "rmse": _r(t[n]["rmse"], 6), "mse_ratio_to_best": _r(t[n]["mse"] / best, 4),
                     "mse_ratio_to_unmitigated": _r(t[n]["mse_ratio"], 4), "qpu_time": _r(t[n]["qpu_time"], 4), "calibration_shots": t[n]["calibration_shots"],
                     "accurate": n in accurate, "correct": n in correct} for n in M11_METHODS}
        systems.append({"id": c["id"], "name": c["name"], "blurb": c["blurb"], "total": c["total"], "profile": c["base"],
                        "readout_error": {"p01": prof.ro01, "p10": prof.ro10}, "gate_error_p2": prof.p2, "best_rmse": _r(math.sqrt(best), 6), "table": table,
                        "noise": f"synthetic scenario: two-qubit gate error {prof.p2:g}, readout assignment errors {prof.ro01:g} / {prof.ro10:g}"})
    ids = [c["id"] for c in conds_cfg]
    cond_text = {sd["id"]: rf"{sd['name']}: $\mathrm{{MSE}}\le {tol}\times$ the best of the five methods, and the least QPU time among the accurate ones" for sd in systems}
    rows: dict[str, dict] = {}
    for combo in itertools.product(M11_METHODS, repeat=len(ids)):
        conds, acc_s, cost_s, ratios, qpus, notes = [], [], [], [], [], []
        for sd, name in zip(systems, combo):
            e = sd["table"][name]
            conds.append(B.cond(sd["id"], cond_text[sd["id"]], e["correct"]))
            acc_s.append(lower_better(e["mse_ratio_to_best"], 1.0, 4.0))
            cost_s.append(lower_better(e["qpu_time"], 1.0, 3.0))
            ratios.append(e["mse_ratio_to_best"]); qpus.append(e["qpu_time"])
            if not e["correct"]:
                notes.append(f"{sd['name']}: {e['label']} has {e['mse_ratio_to_best']:.1f}× the best achievable MSE" if not e["accurate"] else
                             f"{sd['name']}: accurate, but another accurate method needs less QPU time")
        comps = [Component("accuracy over the three days", float(np.mean(ratios)), float(np.mean(acc_s)), 0.7, "statistical", f"{trials} trials per method"),
                 Component("QPU time over the three days", float(np.mean(qpus)), float(np.mean(cost_s)), 0.3, "exact", "relative to one unmitigated run")]
        sc = _score(comps)
        plain = ("Every day is handled well: accurate enough and as lean as possible." if not notes else f"{len(ids) - len(notes)} of {len(ids)} days handled well. " + "; ".join(notes) + ".")
        total_shots = sum(sd["total"] for sd in systems)
        rows["#".join(combo)] = _row(conds, all(c["met"] for c in conds), sc["score"], plain, {"shots": total_shots},
                                     {"shots": total_shots, "qpu_time": _r(float(np.mean(qpus)), 4)}, [{"id": i, "method": n} for i, n in zip(ids, combo)], "monte_carlo")
    winners = sorted(k for k, r in rows.items() if r["success"])
    ref = {"winning_keys": winners, "tolerance": tol, "n_plans": len(rows), "trials": trials,
           "unmitigated": {sd["id"]: {k: _r(v, 8) for k, v in tabs[sd["id"]]["_unmitigated"].items()} for sd in systems},
           "optimality_scope": "exhaustive over the five methods on each of the three days (every plan was evaluated)"}
    ui = {"systems": systems, "tolerance": tol, "dims": [{"id": "method", "label": "Method"}], "methods": {n: METHODS[n]["label"] for n in M11_METHODS},
          "condition_text": cond_text, "explanation": M11_EXPLANATION, "plan_kind": "mitigation", "total_shots": sum(sd["total"] for sd in systems), "task": cfg["task"]}
    return ui, rows, ref


M12_METHODS = ["raw", "ro5", "ro20", "zne2", "both5"]


def build_m12(m: dict, size: dict) -> tuple[dict, dict, dict]:
    cfg = m["config"]
    trials = 2 * size["trials"]
    stations, shares, cap = cfg["stations"], cfg["shares"], cfg["cap_total"]
    tabs: dict[str, dict[int, dict]] = {}
    systems = []
    for st in stations:
        prof = _profile_for(st)
        tabs[st["id"]] = {sh: _method_table(cfg["task"], prof, sh, trials, M12_METHODS) for sh in shares}
        table = {f"{sh}|{n}": {"label": f"{sh} shots · {METHODS[n]['label']}", "shots": sh, "method": n, "rmse": _r(tabs[st["id"]][sh][n]["rmse"], 6), "mse": _r(tabs[st["id"]][sh][n]["mse"], 8),
                               "calibration_shots": tabs[st["id"]][sh][n]["calibration_shots"], "qpu_time": _r(tabs[st["id"]][sh][n]["qpu_time"], 4),
                               "met": tabs[st["id"]][sh][n]["rmse"] <= st["target_rmse"]} for sh in shares for n in M12_METHODS}
        systems.append({"id": st["id"], "name": st["name"], "blurb": st["blurb"], "profile": st["base"], "target_rmse": st["target_rmse"],
                        "readout_error": {"p01": prof.ro01, "p10": prof.ro10}, "gate_error_p2": prof.p2,
                        "unmitigated_rmse": {str(sh): _r(tabs[st["id"]][sh]["_unmitigated"]["rmse"], 6) for sh in shares}, "table": table,
                        "noise": f"synthetic scenario: two-qubit gate error {prof.p2:g}, readout assignment errors {prof.ro01:g} / {prof.ro10:g}"})
    ids = [st["id"] for st in stations]
    cond_text = {st["id"]: rf"{st['name']}: RMSE $\le {st['target_rmse']}$" for st in stations}
    rows: dict[str, dict] = {}
    n_all = 0
    for share_combo in itertools.product(shares, repeat=len(ids)):
        n_all += len(M12_METHODS) ** len(ids)
        if sum(share_combo) > cap:
            continue
        for meth_combo in itertools.product(M12_METHODS, repeat=len(ids)):
            conds, ratios, comps_acc, per, miss = [], [], [], [], []
            for sd, st, sh, n in zip(systems, stations, share_combo, meth_combo):
                e = sd["table"][f"{sh}|{n}"]
                conds.append(B.cond(st["id"], cond_text[st["id"]], e["met"]))
                ratios.append(e["rmse"] / st["target_rmse"]); comps_acc.append(lower_better(e["rmse"] / st["target_rmse"], 0.0, 2.0))
                per.append({"id": st["id"], "shots": sh, "method": n})
                if not e["met"]:
                    miss.append(f"{st['name']} reached RMSE {e['rmse']:.4f} (target {st['target_rmse']})")
            used = sum(share_combo)
            sc = _score([Component("station accuracy (RMSE vs target)", float(np.mean(ratios)), float(np.mean(comps_acc)), 0.8, "statistical", f"{trials} trials per entry"),
                         Component("shots left unused", cap - used, higher_better(cap - used, 0, cap / 2), 0.2, "deterministic rule")])
            plain = ("All three stations reach their precision target within the night's shots." if not miss else f"{len(ids) - len(miss)} of {len(ids)} stations on target. " + "; ".join(miss) + ".")
            rows["#".join(f"{sh}|{n}" for sh, n in zip(share_combo, meth_combo))] = _row(
                conds, all(c["met"] for c in conds), sc["score"], plain, {"shots": used}, {"shots": used, "cap": cap}, per, "monte_carlo")
    winners = sorted(k for k, r in rows.items() if r["success"])
    equal = [k for k, r in rows.items() if all(p["shots"] == shares[0] for p in r["per_system"])]
    ref = {"winning_keys": winners, "n_plans_total": n_all, "n_plans_within_budget": len(rows), "trials": trials,
           "baselines": {"equal_split": {"best_key": max(equal, key=lambda k: rows[k]["score"]), "any_success": any(rows[k]["success"] for k in equal),
                                         "note": f"every station gets {shares[0]} shots ({shares[0] * len(ids)} in total)"}},
           "optimality_scope": "exhaustive over shot shares, calibration and method of the three stations (every plan within the budget was evaluated)"}
    ui = {"systems": systems, "cap_total": cap, "shares": shares, "dims": [{"id": "shots", "label": "Shot share"}, {"id": "method", "label": "Calibration and method"}],
          "methods": {n: METHODS[n]["label"] for n in M12_METHODS}, "condition_text": cond_text, "explanation": M12_EXPLANATION, "plan_kind": "allocation", "task": cfg["task"]}
    return ui, rows, ref


def _build_one(m: dict, size: dict) -> dict:
    import time

    t0 = time.perf_counter()
    ui, outcomes, ref = BUILDERS[m["kind"]](m, size)
    for o in outcomes.values():
        if o.get("feasible") is not False and "units" not in o:
            o["units"] = _units({"kind": m["kind"]}, o)
    if outcomes:  # mission result first, efficiency among passing plans second (qta6.game.grading), as for the story missions
        texts = ui.get("condition_text") or {}  # compact portfolio rows keep their condition wording once in ui: lend it for the verdicts
        for o in outcomes.values():
            for c in o.get("conditions") or []:
                c.setdefault("text", texts.get(c["id"], c["id"]))
        ref["grading"] = grade_table(outcomes, dict(m["resources"]["caps"]), m["resources"].get("credits"), credit_cost)
        if texts:
            for o in outcomes.values():
                o["conditions"] = [{k: v for k, v in c.items() if k != "text"} for c in o.get("conditions") or []]
    entry = {k: v for k, v in m.items() if k != "config"}
    entry["role"] = "side_operation"
    entry["noise"] = B.noise_info(m["noise_profile"])
    entry["provenance"] = {"kind": "precomputed", "result_kinds": sorted({o.get("result_kind") for o in outcomes.values() if o.get("result_kind")} or {"exact_numerical"}),
                           "build_profile": "phase6", "seconds": round(time.perf_counter() - t0, 2), "n_outcomes": len(outcomes)}
    entry |= {"ui": ui, "outcomes": outcomes, "reference": ref, "config_public": dict(m["config"])}
    return entry


BUILDERS: dict[str, Any] = {"optimization": B.build_optimization_mission, "triage": build_triage_mission, "portfolio": None}


def _portfolio(m: dict, size: dict) -> tuple[dict, dict, dict]:
    return {"D12": build_d12, "M11": build_m11, "M12": build_m12}[m["id"]](m, size)


BUILDERS["portfolio"] = _portfolio


def phase6_missions(only: list[str] | None = None, size: dict | None = None) -> list[dict]:
    size = size or B.PROFILE_SIZES["standard"]
    return [_build_one(m, size) for m in DEFS if not only or m["id"] in only]
