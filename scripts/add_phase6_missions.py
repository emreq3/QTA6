"""Adds the Phase VI side operations D7, D12, M11, M12, O5, O7 to frontend/public/data/campaign.json WITHOUT touching any existing mission.

Why a merge and not a full re-export: a fresh `qta6 export --profile standard` is not byte-identical to the committed campaign (provenance stamps, and the outcomes of C6 and
N1 differ between environments), so re-exporting would silently change the scientific content of existing missions. This script appends only the new missions, each computed by
the scientific engine (`qta6.scenarios.phase6`), and refuses to write if any of the 31 existing missions (29 story missions + A5/A7) would change.

    python scripts/add_phase6_missions.py          # idempotent
"""
from __future__ import annotations

import json
from pathlib import Path

from qta6.scenarios.phase6 import phase6_missions

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "frontend" / "public" / "data" / "campaign.json"
STORY = ["A1", "A2", "A3", "A4", "D1", "D2", "D3", "D4", "D5", "D6", "M1", "M2", "M3", "M4", "M5", "M6", "C1", "C2", "C3", "C4", "C5", "C6", "C7", "C8", "O1", "O2", "O3", "O4", "N1"]
EARLIER_SIDE = ["A5", "A7"]  # added in the previous Phase VI iteration
# the district each new mission joins (it is placed after that district's last existing mission)
AFTER = {"D7": "D6", "D12": "D6", "M11": "M6", "M12": "M6", "O5": "O4", "O7": "O4"}


def main() -> None:
    text = DATA.read_text(encoding="utf8")
    data = json.loads(text)
    guard = STORY + EARLIER_SIDE
    before = {m["id"]: json.dumps(m, sort_keys=True) for m in data["missions"] if m["id"] in guard}
    assert set(before) == set(guard), "the committed campaign is missing an expected mission"
    new = phase6_missions()
    new_ids = {m["id"] for m in new}
    assert new_ids == set(AFTER), new_ids
    missions = [m for m in data["missions"] if m["id"] not in new_ids]
    for m in sorted(new, key=lambda m: (list(AFTER).index(m["id"]))):
        at = max(i for i, x in enumerate(missions) if x["id"] == AFTER[m["id"]]) + 1
        # keep the new missions of one district in mission order (D7 before D12)
        while at < len(missions) and missions[at]["id"] in new_ids and missions[at]["district"] == m["district"] and missions[at]["order"] < m["order"]:
            at += 1
        missions.insert(at, m)
    data["missions"] = missions
    after = {m["id"]: json.dumps(m, sort_keys=True) for m in data["missions"] if m["id"] in guard}
    assert before == after, "an existing mission changed: refusing to write"
    assert [m["id"] for m in data["missions"] if m["id"] in STORY] == STORY
    DATA.write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False) + ("\n" if text.endswith("\n") else ""), encoding="utf8")
    print(f"campaign.json: {len(data['missions'])} missions; added {', '.join(sorted(new_ids))}; the {len(guard)} existing missions are byte-for-byte unchanged")


if __name__ == "__main__":
    main()
