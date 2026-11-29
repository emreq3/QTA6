"""GitHub Actions workflow files must be valid YAML with the expected structure.

Regression: ``pages.yml`` once contained an unquoted step name with ': ' inside, which is invalid YAML; GitHub rejected the whole
file ("workflow file issue", no jobs, a failed run on every push) and no existing test noticed.
"""

from __future__ import annotations

from pathlib import Path

import pytest
import yaml

WORKFLOWS = sorted((Path(__file__).resolve().parents[2] / ".github" / "workflows").glob("*.yml"))


def test_workflow_files_exist():
    assert {w.name for w in WORKFLOWS} >= {"ci.yml", "pages.yml"}


@pytest.mark.parametrize("path", WORKFLOWS, ids=lambda p: p.name)
def test_workflow_is_valid_yaml_with_jobs_and_steps(path):
    doc = yaml.safe_load(path.read_text())
    assert isinstance(doc, dict) and doc.get("name"), f"{path.name}: needs a top-level name"
    assert True in doc or "on" in doc, f"{path.name}: needs a trigger (YAML 1.1 parses `on` as True)"
    assert doc["jobs"], f"{path.name}: no jobs"
    for name, job in doc["jobs"].items():
        assert "runs-on" in job, f"{path.name}:{name}: missing runs-on"
        for step in job.get("steps", []):
            assert "uses" in step or "run" in step, f"{path.name}:{name}: step without uses/run: {step}"


def _steps_text(job):
    return " ".join(str(s.get("run", "")) + " " + str(s.get("name", "")) for s in job["steps"])


def test_pages_workflow_publishes_only_a_validated_build_and_is_guarded():
    """The gate (type check, tests, regression guard, build, verification) runs on every push; only the DEPLOYMENT depends on Pages being enabled."""
    doc = yaml.safe_load((WORKFLOWS[0].parent / "pages.yml").read_text())
    triggers = doc[True] if True in doc else doc["on"]
    assert "workflow_dispatch" in triggers and triggers["push"]["branches"] == ["main"]
    build = doc["jobs"]["build"]
    assert "if" not in build, "the gate must run on every push, so that tests and the build are checked even before Pages is enabled"
    cmds = _steps_text(build)
    for required in ("npm ci", "npm run typecheck", "npm test", "scientific_regression", "npm run build", "npm run verify:dist"):
        assert required in cmds, required
    names = [str(s.get("name", "")) for s in build["steps"]]
    # order: every gate step comes before the upload of the site
    upload = next(i for i, s in enumerate(build["steps"]) if str(s.get("uses", "")).startswith("actions/upload-pages-artifact"))
    assert build["steps"][upload]["with"]["path"] == "frontend/dist"
    for gate in ("Type check", "Production build", "Verify the build output"):
        assert names.index(gate) < upload, gate
    assert "if" in build["steps"][upload] and "deploy" in str(build["steps"][upload]["if"])
    # Pages enabled? read from the API, the repository variable, or a manual run: and a clear notice when it is not
    check = next(s for s in build["steps"] if s.get("id") == "pages")
    assert "PAGES_ENABLED" in check["run"] and "workflow_dispatch" in check["run"] and "::notice" in check["run"]
    assert "deploy" in build["outputs"]


def test_pages_deployment_waits_for_the_gate_and_is_checked_afterwards():
    doc = yaml.safe_load((WORKFLOWS[0].parent / "pages.yml").read_text())
    deploy, live = doc["jobs"]["deploy"], doc["jobs"]["live-check"]
    assert deploy["needs"] == "build" and "needs.build.outputs.deploy" in deploy["if"]
    assert deploy["permissions"]["pages"] == "write" and deploy["permissions"]["id-token"] == "write"
    assert any(str(s.get("uses", "")).startswith("actions/deploy-pages") for s in deploy["steps"])
    assert live["needs"] == "deploy"
    assert live["strategy"]["matrix"]["browser"] == ["chromium", "firefox", "webkit"]
    assert "live_check.cjs" in _steps_text(live)
    assert doc["concurrency"]["cancel-in-progress"] is False, "a running deployment must never be cancelled half-way"
