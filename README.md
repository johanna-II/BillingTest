# Enterprise Billing System

[![CI](https://github.com/johanna-II/BillingTest/actions/workflows/ci.yml/badge.svg)](https://github.com/johanna-II/BillingTest/actions/workflows/ci.yml)
[![Security](https://github.com/johanna-II/BillingTest/actions/workflows/security.yml/badge.svg)](https://github.com/johanna-II/BillingTest/actions/workflows/security.yml)
[![codecov](https://codecov.io/gh/johanna-II/BillingTest/branch/main/graph/badge.svg)](https://codecov.io/gh/johanna-II/BillingTest)

Usage-based billing platform with a Python test suite, a Next.js test bench, and a Cloudflare Workers API.

**Quality:** 2,610 automated tests (2,592 pytest + 18 Cypress) across 6 layers · 7 CI workflows · live dashboard at [/quality](https://web-blue-theta-35.vercel.app/quality)

**Live:** [Test bench](https://web-blue-theta-35.vercel.app) · [Edge-case suite](https://web-blue-theta-35.vercel.app/scenarios) · [API reference](https://web-blue-theta-35.vercel.app/api-reference) · API `https://billing-api.janetheglory.workers.dev`

---

## What is This?

Cloud billing for **usage-based pricing** (compute, storage, network) with comprehensive test automation:

| Component | Technology | Purpose |
|-----------|-----------|---------|
| **Python suite** | Python 3.12, Poetry, `src/` layout | Billing engine (`billing`) and Flask mock server |
| **Frontend** | Next.js 16, React 19, TypeScript `~6.0.3` | API test bench: scenarios, inspector, expected-vs-actual |
| **Edge API** | Cloudflare Workers, Hono | Serverless billing API used by the web app |
| **Testing** | pytest, Cypress, k6, Pact | 2,610 tests across 6 layers |

Every billing rule is pinned three ways: hand-computed golden values, an independent oracle, and the live API. The [edge-case suite](https://web-blue-theta-35.vercel.app/scenarios) fails on any disagreement.

---

## Quick Start

```bash
# 1. Install dependencies
poetry install
# or: pip install -r requirements.txt

# 2. Run unit tests
poetry run pytest tests/unit/ -v

# 3. Start the mock server
poetry run python -m mock_server.run_server
# → http://localhost:5000

# 4. Run the full suite against the mock server
poetry run pytest --use-mock --cov=src/billing
```

**Web UI** (optional):

```bash
cd web
npm install
npm run dev
# → http://localhost:3000
```

See [docs/QUICK_START.md](docs/QUICK_START.md) for setup scripts and more commands.

---

## Test Results

Collected test cases per layer (`pytest --collect-only`; regenerate with `python scripts/collect_quality.py`):

| Layer | Tests | Tools |
|-------|------:|-------|
| **Unit** | 2,475 | pytest, pytest-mock, Hypothesis |
| **Integration** | 75 | Flask mock server |
| **Contract** | 9 | Pact, OpenAPI ↔ Worker route drift guard |
| **Performance** | 22 | pytest-benchmark (+ 3 k6 scripts) |
| **Security** | 11 | pytest (+ pip-audit, bandit in CI) |
| **E2E** | 18 | Cypress (incl. the golden scenario suite; AI-generated specs per PR) |
| **Total** | **2,610** | |

Latest CI result per workflow is shown live on the [/quality](https://web-blue-theta-35.vercel.app/quality) page.

---

## Key Features

### Billing Capabilities

| Feature | Description |
|---------|-------------|
| **Metering** | Multi-dimensional usage tracking (compute hours, storage GB, network hours) |
| **Pricing** | Contract tiers (standard, 30% discount, 40% premium) with volume-based rates |
| **Credits** | Sequential priority application (PROMOTIONAL → FREE → PAID) |
| **Adjustments** | Manual discounts/surcharges (fixed or percentage, project/group level) |
| **Payments** | State machine with unpaid balance carry-forward and late fees |

### Testing Infrastructure

| Capability | Implementation |
|------------|----------------|
| **Test Automation** | 2,610 tests across 6 layers (unit, integration, contract, performance, security, E2E) |
| **Parallel Execution** | pytest-xdist (unit tests run sequentially in CI to avoid Hypothesis/xdist issues) |
| **Performance Testing** | k6 load tests (smoke / load / stress) + pytest-benchmark |
| **Contract Testing** | Pact consumer contracts; broker publish uses `PACT_BROKER_URL` / `PACT_BROKER_TOKEN` |
| **Mock Server** | Flask-based with OpenAPI 3.0, rate limiting, realistic data |
| **CI/CD** | 7 GitHub Actions workflows (CI, frontend, nightly E2E, k6, AI E2E generation, prod smoke, security) |

---

## Technology Stack

| Layer | Technologies |
|-------|-------------|
| **Python** | Python 3.12, Poetry, TypedDict, OpenTelemetry, requests |
| **Frontend** | Next.js 16, React 19, TypeScript `~6.0.3`, Tailwind CSS v4, Zustand 5 |
| **Edge** | Cloudflare Workers, Hono, chanfana, Wrangler v4 |
| **Testing** | pytest + plugins, k6, Pact, Cypress 16, Docker, pytest-benchmark |
| **Quality** | ruff, black, mypy, pip-audit, bandit, detect-secrets, SonarQube |
| **CI/CD** | GitHub Actions, Docker, Codecov, Vercel (`web` root directory) |

---

## Project Structure

```text
BillingTest/
├── src/
│   ├── billing/           # Core billing engine (PEP 8 snake_case modules)
│   │   ├── config/        # Environment configuration
│   │   └── observability/ # OpenTelemetry helpers
│   └── mock_server/       # Flask mock API (port 5000)
├── tests/                 # 2,592 pytest cases
│   ├── unit/
│   ├── integration/       # includes mocked/ component tests
│   ├── contracts/         # Pact + OpenAPI drift guard
│   ├── performance/       # pytest-benchmark + k6 scripts
│   └── security/
├── scripts/               # Tooling (quality snapshot, flaky analysis, test runner)
├── docs/                  # Architecture, testing, portfolio, OpenAPI spec
├── web/                   # Next.js 16 test bench (Vercel Root Directory)
└── workers/billing-api/   # Cloudflare Workers billing API
```

The Python packages install from `src/` (`billing`, `mock_server`). Tool configuration lives in `pyproject.toml`.

---

## Development

### Code Quality

```bash
# Format & lint
poetry run black .
poetry run ruff check .

# Type check
poetry run mypy src/billing

# Security scan
poetry run pip-audit
poetry run bandit -r src/billing/
```

### Testing

```bash
# Fast unit tests
poetry run pytest tests/unit/ -v

# Full suite with coverage (starts/uses mock server when --use-mock is set)
poetry run pytest --use-mock --cov=src/billing --cov-report=html

# Performance tests (mock server required)
poetry run pytest tests/performance/ --use-mock -v

# k6 load tests (requires k6)
k6 run tests/performance/load-test.js
```

Without `--use-mock`, tests marked `mock_required` are skipped. See [docs/TESTING.md](docs/TESTING.md).

---

## Documentation

| Document | Purpose |
|----------|---------|
| **[docs/QUICK_START.md](docs/QUICK_START.md)** | Setup, mock server, common pytest commands |
| **[docs/TESTING.md](docs/TESTING.md)** | All six test layers, Pact/PactFlow, k6 |
| **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** | System layout, CI, quality gates |
| **[docs/PORTFOLIO.md](docs/PORTFOLIO.md)** | Case study of the test automation work |
| **[docs/RENOVATE_DEPENDENCY_DASHBOARD.md](docs/RENOVATE_DEPENDENCY_DASHBOARD.md)** | Renovate dashboard notes |
| **[CONTRIBUTING.md](CONTRIBUTING.md)** | Contribution workflow and quality checks |
| **[SECURITY.md](SECURITY.md)** | Vulnerability reporting |
| **[CHANGELOG.md](CHANGELOG.md)** | Notable project changes |
| **[web/README.md](web/README.md)** | Frontend test bench |
| **[workers/billing-api/README.md](workers/billing-api/README.md)** | Edge API |

---

## Quality Standards

| Gate | Enforcement |
|------|-------------|
| **Coverage** | Combined CI coverage report requires ≥ 80%; uploaded to Codecov |
| **Spec drift** | `tests/contracts/test_openapi_drift.py` fails if `web/public/openapi.yaml` and the Worker routes diverge |
| **Security** | pip-audit, bandit, secrets scan in `security.yml` |
| **Types / lint** | mypy, ruff; ESLint and the `next build` type-check in `frontend-ci.yml` |

---

## CI/CD Workflows

| Workflow | Purpose |
|----------|---------|
| **ci.yml** | Unit, contract, performance, security, integration suites |
| **frontend-ci.yml** | Lint, type-check, build the Next.js app |
| **nightly-e2e.yml** | Full Cypress regression |
| **pr-e2e-auto.yml** | Generates a Cypress spec from the PR diff, runs it, commits it on pass |
| **performance-test.yml** | k6 smoke / load / stress |
| **production-smoke-tests.yml** | Smoke checks against the deployed stack |
| **security.yml** | pip-audit, bandit, secrets scan, CodeQL |

Add `[full-test]` to a commit message to run comprehensive tests on a pull request.

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Requirements: tests pass, coverage ≥ 80%, no lint/type errors, security scan clean.

---

## Support

- **Issues:** [GitHub Issues](https://github.com/johanna-II/BillingTest/issues)
- **Portfolio:** [docs/PORTFOLIO.md](docs/PORTFOLIO.md)

---

**License:** [MIT](LICENSE.md)
