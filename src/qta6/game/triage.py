"""Evaluation of an alarm triage (mission D7 Phantom Signal).

The browser implements the same rule in ``frontend/src/engine.ts`` (``evaluateTriage``); both are tested against the same vectors.
"""

from __future__ import annotations

LABELS = ("inconsistent", "real", "phantom")


def evaluate_triage(truth: dict[str, str], chosen: dict[str, str]) -> dict:
    """Judge a labelling of every suspect fault. Success needs every label right; the score is the fraction right (0-100, one decimal)."""
    unknown = [c for c in chosen if c not in truth]
    if unknown:
        raise ValueError(f"unknown suspects {unknown}")
    bad = [c for c, v in chosen.items() if v not in LABELS]
    if bad:
        raise ValueError(f"invalid labels for {bad}")
    missing = [c for c in truth if c not in chosen]
    right = [c for c in truth if chosen.get(c) == truth[c]]
    wrong = [c for c in truth if c in chosen and chosen[c] != truth[c]]
    return {"correct": len(right), "total": len(truth), "wrong": wrong, "unlabelled": missing, "success": not wrong and not missing,
            "score": round(1000 * len(right) / len(truth)) / 10}
