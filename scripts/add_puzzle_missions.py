"""Adds the Phase VI circuit-puzzle missions (A5, A7) to frontend/public/data/campaign.json WITHOUT touching the 29 original missions.

Why a merge and not a full re-export: a fresh `qta6 export --profile standard` is not byte-identical to the committed campaign (provenance stamps, and the outcomes of C6 and
N1 differ between environments), so re-exporting would silently change the scientific content of existing missions. This script appends only the new missions, which are
exact and deterministic (Qiskit Statevector + exhaustive search), and fails if any original mission would change.

    python scripts/add_puzzle_missions.py          # idempotent
"""
from __future__ import annotations

import json
from pathlib import Path

from qta6.scenarios.puzzles import phase6_missions

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "frontend" / "public" / "data" / "campaign.json"
ORIGINAL = ["A1", "A2", "A3", "A4", "D1", "D2", "D3", "D4", "D5", "D6", "M1", "M2", "M3", "M4", "M5", "M6", "C1", "C2", "C3", "C4", "C5", "C6", "C7", "C8", "O1", "O2", "O3", "O4", "N1"]


def main() -> None:
    text = DATA.read_text(encoding="utf8")
    data = json.loads(text)
    before = {m["id"]: json.dumps(m, sort_keys=True) for m in data["missions"] if m["id"] in ORIGINAL}
    new = phase6_missions()
    new_ids = {m["id"] for m in new}
    missions = [m for m in data["missions"] if m["id"] not in new_ids]
    at = max(i for i, m in enumerate(missions) if m["id"] == "A4") + 1  # the new Ocean District missions follow A4, before the next district
    missions[at:at] = new
    data["missions"] = missions
    after = {m["id"]: json.dumps(m, sort_keys=True) for m in data["missions"] if m["id"] in ORIGINAL}
    assert before == after, "an original mission changed: refusing to write"
    assert [m["id"] for m in data["missions"] if m["id"] in ORIGINAL] == ORIGINAL
    DATA.write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False) + ("\n" if text.endswith("\n") else ""), encoding="utf8")
    print(f"campaign.json: {len(data['missions'])} missions ({len(new)} Phase VI missions: {', '.join(sorted(new_ids))}); the 29 original missions are byte-for-byte unchanged")


if __name__ == "__main__":
    main()
