# Billing Test Automation Framework — Portfolio

A case study of a usage-based billing test bench: Python pytest suites, a Flask mock server, a Next.js UI, and a Cloudflare Workers API.

---

## Project Overview

**Role:** Test automation and full-stack implementation  
**Focus:** Pin billing rules with automated tests and keep CI feedback fast

### Challenge

Usage-based billing combines metering, tiered pricing, credits, adjustments, VAT, unpaid balances, and payments. Those rules interact, so regressions are easy to miss with manual checks.

### What this repository contains

- Python billing library in `src/billing/` with a pytest suite under `tests/`
- Flask mock server in `src/mock_server/` for isolated HTTP tests
- Next.js 16 test bench in `web/`, deployed at https://web-blue-theta-35.vercel.app
- Cloudflare Workers API in `workers/billing-api/`, live at https://billing-api.janetheglory.workers.dev
- Seven GitHub Actions workflows
- **2,610** automated tests across six layers (inventory in `web/public/quality.json`)

The live [/scenarios](https://web-blue-theta-35.vercel.app/scenarios) page compares expected results with the Worker API.

---

## Technical Architecture

```text
┌─────────────────────────────────────────────────────────────┐
│              Billing test bench                             │
├─────────────────┬───────────────────┬──────────────────────┤
│   Web UI        │  Edge API         │  Python suite        │
│   Next.js 16    │  CF Workers       │  src/billing         │
│   React 19      │  Hono             │  src/mock_server     │
│   TypeScript    │  Live Worker URL  │  pytest              │
│   ~6.0.3        │                   │                      │
└─────────────────┴───────────────────┴──────────────────────┘
```

The web app calls the Worker. Pytest uses the mock server (or HTTP stubs). The Python package is not the production backend for the Vercel app.

**Business rules covered by tests and the scenario suite:**

- Usage-based line amounts from counter volume and unit price
- Adjustments (discount/surcharge, fixed or rate)
- Credits applied until the charge is exhausted
- VAT after credits
- Unpaid balance and late fees
- Payment success, decline, and server-error fault injection (`X-Mock-Scenario`)

---

## Test Framework

### Six layers

| Layer | Count | Tools |
|-------|------:|-------|
| Unit | 2,475 | pytest, Hypothesis |
| Integration | 75 | pytest + Flask mock |
| Contract | 9 | Pact + OpenAPI drift guard |
| Performance | 22 | pytest-benchmark (+ k6 scripts) |
| Security | 11 | pytest |
| E2E | 18 | Cypress |

### Mock server

`python -m mock_server.run_server` serves a Flask API on port 5000 with health checks, Swagger UI at `/docs`, rate limiting, and UUID-scoped test data. Docker image: `Dockerfile.mock`.

### Parallel execution

- Unit tests: CI runs sequentially to avoid Hypothesis/xdist issues on Python 3.12
- Integration tests: small worker count (`-n 2`) against a shared mock server
- Contract and performance tests: sequential

`tests/conftest.py` disables gevent monkey-patching when pytest-xdist is active and skips `mock_required` tests unless `--use-mock` is set.

### CI/CD

| Workflow | Purpose |
|----------|---------|
| `ci.yml` | Lint, types, unit, contracts, performance, security tests, integration, coverage |
| `frontend-ci.yml` | Next.js lint, type-check, build |
| `nightly-e2e.yml` | Cypress |
| `pr-e2e-auto.yml` | Generate Cypress specs from the PR diff |
| `performance-test.yml` | k6 |
| `production-smoke-tests.yml` | Deployed stack smoke checks |
| `security.yml` | Bandit, pip-audit, secrets, CodeQL |

Pact publish on CI uses PactFlow secrets `PACT_BROKER_URL` and `PACT_BROKER_TOKEN`. If they are unset, publish is skipped.

---

## Technical Highlights

### Fixture isolation

Integration tests subclass `BaseIntegrationTest` and receive API clients pointed at the mock server when `--use-mock` is enabled.

### Observability helpers

```python
from billing.observability.telemetry import trace_function
```

OpenTelemetry extras are optional Poetry dependencies.

### Quality snapshot

```bash
python scripts/collect_quality.py
```

Writes `web/public/quality.json` for the quality dashboard.

---

## Stack

### Testing

- pytest, pytest-xdist, pytest-cov, pytest-benchmark, Hypothesis
- Pact (`pact-python`)
- k6
- Cypress
- Docker mock server in CI

### Python

- Python 3.12, Poetry, `src/` layout
- mypy, ruff, black

### Frontend and edge

- Next.js 16, React 19, TypeScript `~6.0.3`, Tailwind CSS v4, Zustand 5
- Cloudflare Workers, Hono, Wrangler v4

### DevOps

- GitHub Actions
- Vercel (Root Directory `web`)
- Codecov, SonarQube

---

## Code Samples

### Start the mock server

```bash
poetry run python -m mock_server.run_server
```

### Import billing modules

```python
from billing.calculation import CalculationManager
from billing.payments import PaymentManager
```

### OpenAPI drift guard

`tests/contracts/test_openapi_drift.py` compares paths in `web/public/openapi.yaml` with routes declared in `workers/billing-api/src/index.ts`.

---

## Links

- Repository: https://github.com/johanna-II/BillingTest
- Web: https://web-blue-theta-35.vercel.app
- API: https://billing-api.janetheglory.workers.dev
- Docs: [README.md](../README.md), [ARCHITECTURE.md](ARCHITECTURE.md), [TESTING.md](TESTING.md)
