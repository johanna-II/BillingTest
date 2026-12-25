"""Guard against drift between the published OpenAPI spec and the Worker's routes.

The spec is parsed with a regex (top-level path keys) to avoid a YAML dependency.
"""

from __future__ import annotations

import re
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
SPEC = ROOT / "web" / "public" / "openapi.yaml"
WORKER = ROOT / "workers" / "billing-api" / "src" / "index.ts"

SPEC_PATH = re.compile(r"^  (/[^:\s]*):\s*$")
SPEC_METHOD = re.compile(r"^    (get|post|put|patch|delete):\s*$")
WORKER_ROUTE = re.compile(r"""app\.(get|post|put|patch|delete)\(\s*['"]([^'"]+)['"]""")


def spec_operations() -> set[tuple[str, str]]:
    ops: set[tuple[str, str]] = set()
    current: str | None = None
    in_paths = False
    for line in SPEC.read_text(encoding="utf-8").splitlines():
        if line.startswith("paths:"):
            in_paths = True
            continue
        if in_paths and line and not line.startswith(" "):
            break
        if not in_paths:
            continue
        if match := SPEC_PATH.match(line):
            current = match.group(1)
        elif current and (match := SPEC_METHOD.match(line)):
            ops.add((match.group(1).upper(), current))
    return ops


def worker_operations() -> set[tuple[str, str]]:
    source = WORKER.read_text(encoding="utf-8")
    ops = set()
    for method, path in WORKER_ROUTE.findall(source):
        ops.add((method.upper(), re.sub(r":(\w+)", r"{\1}", path)))
    return ops


pytestmark = pytest.mark.skipif(not (SPEC.exists() and WORKER.exists()), reason="spec or worker source not present")


def test_spec_has_operations() -> None:
    assert spec_operations(), "no paths parsed from openapi.yaml"


def test_spec_is_valid_yaml() -> None:
    yaml = pytest.importorskip("yaml")
    document = yaml.safe_load(SPEC.read_text(encoding="utf-8"))
    assert str(document.get("openapi", "")).startswith("3.")
    parsed = {(method.upper(), path) for path, ops in document["paths"].items() for method in ops}
    assert parsed == spec_operations(), "regex path scan disagrees with the YAML parser"


def test_every_documented_operation_exists_in_worker() -> None:
    missing = spec_operations() - worker_operations()
    assert not missing, f"documented in openapi.yaml but not routed by the Worker: {sorted(missing)}"


def test_every_public_worker_route_is_documented() -> None:
    # Routes without the /api prefix are local-compat aliases, documented in the spec description.
    public = {(m, p) for m, p in worker_operations() if p == "/health" or p.startswith("/api/")}
    undocumented = public - spec_operations()
    assert not undocumented, f"routed by the Worker but missing from openapi.yaml: {sorted(undocumented)}"
