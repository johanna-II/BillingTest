"""Snapshot the repository's test inventory into web/public/quality.json.

The /quality page renders this snapshot next to live GitHub Actions status.
Counts come from `pytest --collect-only` (so parametrized cases are counted),
not from grepping for `def test_`.

Usage:
    poetry run python scripts/collect_quality.py
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "web" / "public" / "quality.json"

PYTEST_LAYERS = [
    ("unit", "Unit", "tests/unit", "Calculators, validators, state machines, property-based checks"),
    ("integration", "Integration", "tests/integration", "Business workflows against the Flask mock server"),
    ("contracts", "Contract", "tests/contracts", "Pact consumer contracts for the billing API"),
    ("performance", "Performance", "tests/performance", "Response-time budgets and concurrency stress"),
    ("security", "Security", "tests/security", "Injection, deserialization and auth hardening"),
]

COLLECTED = re.compile(r"(?<!\d)(\d+) tests? collected")
CYPRESS_IT = re.compile(r"^\s*it\(", re.MULTILINE)
WORKFLOW_NAME = re.compile(r"^name:[ \t]*(\S[^\r\n]*)$", re.MULTILINE)


def collect_pytest(path: str) -> int:
    result = subprocess.run(
        [sys.executable, "-m", "pytest", path, "--collect-only", "-q", "-p", "no:cacheprovider"],
        cwd=ROOT,
        capture_output=True,
        text=True,
        check=False,
    )
    match = COLLECTED.search(result.stdout)
    return int(match.group(1)) if match else 0


def rel(path: Path) -> str:
    return path.relative_to(ROOT).as_posix()


def git(*args: str) -> str:
    return subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True, check=False).stdout.strip()


def main() -> None:
    layers = []
    for key, label, path, description in PYTEST_LAYERS:
        layers.append(
            {
                "key": key,
                "label": label,
                "path": path,
                "description": description,
                "runner": "pytest",
                "count": collect_pytest(path),
            }
        )

    e2e_specs = []
    for spec in sorted((ROOT / "web" / "cypress" / "e2e").rglob("*.cy.ts")):
        e2e_specs.append(
            {
                "path": rel(spec),
                "tests": len(CYPRESS_IT.findall(spec.read_text(encoding="utf-8"))),
                "aiGenerated": "pr-generated" in spec.parts,
            }
        )
    layers.append(
        {
            "key": "e2e",
            "label": "E2E",
            "path": "web/cypress/e2e",
            "description": "Cypress browser flows, including specs generated per PR by the AI test generator",
            "runner": "cypress",
            "count": sum(s["tests"] for s in e2e_specs),
        }
    )

    workflows = []
    for wf in sorted((ROOT / ".github" / "workflows").glob("*.yml")):
        match = WORKFLOW_NAME.search(wf.read_text(encoding="utf-8"))
        workflows.append({"file": wf.name, "name": match.group(1).strip().strip("'\"") if match else wf.stem})

    snapshot = {
        "generatedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "commit": git("rev-parse", "--short", "HEAD"),
        "layers": layers,
        "totalTests": sum(layer["count"] for layer in layers),
        "e2eSpecs": e2e_specs,
        "pactFiles": [rel(p) for p in sorted((ROOT / "tests" / "contracts" / "pacts").glob("*.json"))],
        "k6Scripts": [rel(p) for p in sorted((ROOT / "tests" / "performance").glob("*.js"))],
        "workflows": workflows,
    }

    OUTPUT.write_text(json.dumps(snapshot, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {rel(OUTPUT)}: {snapshot['totalTests']} tests across {len(layers)} layers")


if __name__ == "__main__":
    main()
