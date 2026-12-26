# Testing Guide

BillingTest has six test layers. Python tests live under `tests/`. Browser tests live under `web/cypress/e2e`.

Refresh the published inventory with:

```bash
python scripts/collect_quality.py
```

That writes `web/public/quality.json`, which the [/quality](https://web-blue-theta-35.vercel.app/quality) page reads.

## Prerequisites

```bash
poetry install
```

Integration, contract, performance, and security tests that talk to HTTP need the mock server. Pass `--use-mock` so fixtures start `python -m mock_server.run_server` (default port 5000). Without `--use-mock`, tests marked `mock_required` are skipped.

You can also start the server yourself:

```bash
poetry run python -m mock_server.run_server
# http://localhost:5000/health
# http://localhost:5000/docs
```

## Layers

| Layer | Path | Command |
|-------|------|---------|
| Unit | `tests/unit` | `poetry run pytest tests/unit/ -v` |
| Integration | `tests/integration` | `poetry run pytest tests/integration/ --use-mock -v` |
| Contract | `tests/contracts` | `poetry run pytest tests/contracts/ --use-mock -v` |
| Performance | `tests/performance` | `poetry run pytest tests/performance/ --use-mock -v` |
| Security | `tests/security` | `poetry run pytest tests/security/ --use-mock -v` |
| E2E | `web/cypress/e2e` | `cd web && npm run e2e:headless` |

Full Python suite:

```bash
poetry run pytest --use-mock -q
```

Bare `poetry run pytest -q` runs unit tests and skips `mock_required` cases.

## Unit tests

`tests/unit` covers calculators, validators, the payment state machine, and property-based checks. CI runs this suite sequentially (no `-n`) because Hypothesis and pytest-xdist can conflict on Python 3.12.

```bash
poetry run pytest tests/unit/ -v --cov=src/billing
```

## Integration tests

`tests/integration` runs billing workflows against the Flask mock server. Component tests that stub HTTP with `responses` live in `tests/integration/mocked/` and do not need the mock server.

```bash
poetry run pytest tests/integration/ --use-mock -v
poetry run pytest tests/integration/mocked/ -v
```

CI starts the mock server from `Dockerfile.mock` and runs integration tests with `--use-mock` and a small worker count (`-n 2`). For local debugging, run sequentially:

```bash
poetry run pytest tests/integration/ --use-mock -n 0 -v
```

Increase timeouts when a machine is slow:

```bash
poetry run pytest tests/integration/ --use-mock --timeout=300
```

## Contract tests

`tests/contracts` includes:

- Pact consumer tests (`test_billing_consumer.py`) against the mock provider
- OpenAPI drift guard (`test_openapi_drift.py`) comparing `web/public/openapi.yaml` with Worker routes in `workers/billing-api/src/index.ts`

```bash
poetry run pytest tests/contracts/ --use-mock -v
```

Pact files are written under `tests/contracts/pacts/`. On `main` and pull requests, `ci.yml` publishes pacts when these secrets are set:

- `PACT_BROKER_URL`
- `PACT_BROKER_TOKEN`

If the secrets are missing, the publish step is skipped. Broker helpers live in `tests/contracts/pact_broker_config.py` and `tests/contracts/publish_pacts.py`.

## Performance tests

pytest-benchmark tests in `tests/performance/` measure request and calculation timings. They need `--use-mock` (or a mock server already listening, plus `USE_MOCK_SERVER=true`).

k6 scripts (separate from pytest):

```bash
k6 run tests/performance/smoke-test.js
k6 run tests/performance/load-test.js
k6 run tests/performance/stress-test.js
```

`performance-test.yml` starts the mock server and runs the k6 jobs.

## Security tests

`tests/security/test_security_vulnerabilities.py` checks injection, deserialization, and auth handling against the mock server.

```bash
poetry run pytest tests/security/ --use-mock -v
```

Static scans (bandit, pip-audit, detect-secrets, CodeQL) run in `security.yml`.

## End-to-end tests

Cypress specs cover the Next.js test bench, including the golden scenario suite. `pr-e2e-auto.yml` can generate an additional spec from a pull request diff.

```bash
cd web
npm install
npm run e2e:headless
```

The Worker used by the UI is at https://billing-api.janetheglory.workers.dev. Local Worker development: `cd workers/billing-api && npm run dev` (port 8787).

## Coverage

`pyproject.toml` measures coverage for `src/billing`. The CI coverage-check job requires at least 80%.

```bash
poetry run pytest tests/unit/ --cov=src/billing --cov-report=html
```

## Markers

Useful markers (see `pyproject.toml`):

- `mock_required` — skipped unless `--use-mock` is passed
- `performance`, `security`, `contract`, `integration`, `unit`
- `slow`, `flaky`, `serial`

```bash
poetry run pytest -m "not performance" --use-mock
```
