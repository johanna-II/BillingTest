# System Architecture

BillingTest is a usage-based billing test bench: a Next.js UI on Vercel calls a Cloudflare Workers API, and a Python suite tests billing rules against a Flask mock server.

**Last updated:** 2026-12-26

---

## System Overview

```mermaid
graph TB
    subgraph "Frontend"
        WEB[Web UI<br/>Next.js 16<br/>React 19<br/>TypeScript 6.0.3]
    end

    subgraph "Edge API"
        WORKERS[Cloudflare Workers<br/>Hono<br/>billing-api.janetheglory.workers.dev]
    end

    subgraph "Python test suite"
        ENGINE[src/billing<br/>Billing engine]
        MOCK[src/mock_server<br/>Flask mock API<br/>localhost:5000]
        TESTS[tests/<br/>pytest]
    end

    WEB -->|HTTPS| WORKERS
    TESTS --> ENGINE
    TESTS --> MOCK
```

The web app does **not** call the Python package at runtime. Python code is the billing library and the mock server used by pytest.

Live URLs:

- Web: https://web-blue-theta-35.vercel.app (Vercel Root Directory: `web`)
- API: https://billing-api.janetheglory.workers.dev

---

## Runtime components

### Web (`web/`)

Next.js 16 App Router application:

- Test bench home, scenarios, API reference, docs, quality dashboard, license
- TypeScript pinned to `~6.0.3`
- Tailwind CSS v4, Zustand 5, Recharts, Swagger UI, Cypress 16

### Edge API (`workers/billing-api/`)

Hono worker with:

- `GET /health`
- `POST /api/billing/admin/calculate` (and `/billing/admin/calculate`)
- `GET /api/billing/payments/:month/statements`
- `POST /api/billing/payments/:month`
- Fault injection via the `X-Mock-Scenario` header (`server-error`, `declined`)

### Python (`src/billing`, `src/mock_server`)

| Package | Role |
|---------|------|
| `billing` | Metering, contracts, credits, adjustments, payments, HTTP client |
| `billing.config` | Environment URLs and mock settings |
| `billing.observability` | OpenTelemetry helpers |
| `mock_server` | Flask mock of the billing API for pytest |

---

## Test Infrastructure

```mermaid
graph TB
    PYTEST[pytest] --> UNIT[Unit<br/>tests/unit]
    PYTEST --> INT[Integration<br/>tests/integration]
    PYTEST --> CON[Contract<br/>tests/contracts]
    PYTEST --> PERF[Performance<br/>tests/performance]
    PYTEST --> SEC[Security<br/>tests/security]
    INT --> MOCK[src/mock_server]
    CON --> MOCK
    PERF --> MOCK
    SEC --> MOCK
    K6[k6 scripts] --> MOCK
    CY[Cypress] --> WEB[web/]
```

Collected inventory (see `web/public/quality.json`):

| Layer | Tests |
|-------|------:|
| Unit | 2,475 |
| Integration | 75 |
| Contract | 9 |
| Performance | 22 |
| Security | 11 |
| E2E | 18 |
| **Total** | **2,610** |

Details: [TESTING.md](TESTING.md).

---

## Module Architecture

### Core billing engine (`src/billing/`)

```text
src/billing/
├── metering.py / metering_calculator.py / metering_aggregator.py
├── contract.py / contract_validator.py
├── credit.py
├── adjustment.py / adjustment_calculator.py
├── payments.py / payment_processor.py / payment_state_machine.py
├── calculation.py / billing_calculator.py
├── http_client.py / payment_api_client.py
├── config/
└── observability/
```

### Mock server (`src/mock_server/`)

```text
src/mock_server/
├── app.py
├── pricing.py
├── types.py
├── mock_data.py
├── security.py
├── swagger_ui.py
├── openapi_handler.py
├── test_data_manager.py
└── run_server.py
```

Start with `python -m mock_server.run_server`. OpenAPI for the mock UI is loaded from `docs/openapi/billing-api.yaml`. The published Worker spec used by the web app is `web/public/openapi.yaml`.

---

## CI/CD Pipeline

Seven workflows:

| Workflow | Role |
|----------|------|
| `ci.yml` | Lint, mypy, unit, contracts, performance, security tests, integration, coverage |
| `frontend-ci.yml` | Next.js lint, type-check, build |
| `nightly-e2e.yml` | Cypress regression |
| `pr-e2e-auto.yml` | Generate and run a Cypress spec from the PR diff |
| `performance-test.yml` | k6 smoke / load / stress |
| `production-smoke-tests.yml` | Smoke the deployed web and API |
| `security.yml` | Bandit, pip-audit, detect-secrets, CodeQL |

Quality gates in CI:

- ruff and mypy on `src/billing`
- pytest pass
- coverage ≥ 80% for `src/billing`
- frontend `npm run check` and `next build`

Comprehensive integration tests on pull requests run when the commit message contains `[full-test]` (they always run on `main`).

---

## Technology Stack

| Layer | Production / demo | Testing |
|-------|-------------------|---------|
| Frontend | Next.js 16, React 19, TypeScript `~6.0.3` | Cypress |
| Edge | Cloudflare Workers, Hono, chanfana | Production smoke tests |
| Python | `src/billing`, `src/mock_server` | pytest, Pact, pytest-benchmark, k6 |
| Quality | ruff, mypy, black | pip-audit, bandit, detect-secrets, SonarQube |

---

## Security

| Tool | Scope |
|------|-------|
| pip-audit | Python dependencies |
| bandit | `src/billing/` |
| detect-secrets | Pre-commit baseline `.secrets.baseline` |
| CodeQL | Python |
| Dependabot / Renovate | Dependency updates |

The mock server applies rate limiting, input checks, and CORS suitable for local and CI testing. Production traffic for the demo API is served by Cloudflare Workers.

---

## Type Safety

Python modules in `src/billing` are type-checked with mypy (`mypy_path = "src"`). The Worker and web app use TypeScript `~6.0.3` in strict project settings.

OpenAPI drift is guarded by `tests/contracts/test_openapi_drift.py`.

---

## Data Flow (live demo)

```mermaid
sequenceDiagram
    participant User
    participant Web as Next.js on Vercel
    participant API as Cloudflare Worker

    User->>Web: Open test bench / scenarios
    Web->>API: POST /api/billing/admin/calculate
    API-->>Web: Statement JSON
    Web->>Web: Compare expected vs actual
    Web-->>User: Pass/fail and inspector
```

Pytest talks to `src/mock_server` (or HTTP stubs in `tests/integration/mocked/`), not to the production Worker, except for production smoke tests.

---

## Deployment

| Component | Platform | Notes |
|-----------|----------|-------|
| Frontend | Vercel | Root Directory `web` |
| Edge API | Cloudflare Workers | Wrangler deploy from `workers/billing-api` |
| Python suite | GitHub Actions | Not a production billing backend |

---

## Related Documentation

| Document | Purpose |
|----------|---------|
| [README.md](../README.md) | Overview and quick start |
| [QUICK_START.md](QUICK_START.md) | Local setup |
| [TESTING.md](TESTING.md) | Test layers and commands |
| [PORTFOLIO.md](PORTFOLIO.md) | Case study |
| [CONTRIBUTING.md](../CONTRIBUTING.md) | Contribution workflow |
