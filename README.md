# Enterprise Billing System

[![CI](https://github.com/johanna-II/BillingTest/actions/workflows/ci.yml/badge.svg)](https://github.com/johanna-II/BillingTest/actions/workflows/ci.yml)
[![Security](https://github.com/johanna-II/BillingTest/actions/workflows/security.yml/badge.svg)](https://github.com/johanna-II/BillingTest/actions/workflows/security.yml)
[![codecov](https://codecov.io/gh/johanna-II/BillingTest/branch/main/graph/badge.svg)](https://codecov.io/gh/johanna-II/BillingTest)
[![Code Quality](https://img.shields.io/badge/code%20quality-A+-brightgreen)](.)

Production-grade usage-based billing platform demonstrating enterprise test automation and modern DevOps practices.

**Quality:** 2,610 automated tests (2,592 pytest + 18 Cypress) | 7 CI workflows | live dashboard at [/quality](https://web-blue-theta-35.vercel.app/quality)

**Live:** [Test bench](https://web-blue-theta-35.vercel.app) · [Edge-case suite](https://web-blue-theta-35.vercel.app/scenarios) · [API reference](https://web-blue-theta-35.vercel.app/api-reference) · API `https://billing-api.janetheglory.workers.dev`

---

## What is This?

Cloud billing system for **usage-based pricing** (compute, storage, network) with comprehensive test automation:

| Component | Technology | Purpose |
|-----------|-----------|---------|
| **Backend** | Python 3.12, DDD | Billing engine, business logic |
| **Frontend** | Next.js 16, TypeScript | API test bench: scenarios, inspector, expected-vs-actual |
| **Edge API** | Cloudflare Workers | Serverless API (100k req/day free) |
| **Testing** | pytest, Cypress, k6, Pact | 2,610 tests across 6 layers |

**Approach:** every billing rule is pinned three ways: hand-computed golden values, an independent oracle, and the live API. The [edge-case suite](https://web-blue-theta-35.vercel.app/scenarios) fails on any disagreement.

---

## Quick Start

```bash
# 1. Install dependencies
poetry install
# or: pip install -r requirements.txt

# 2. Run tests (verify installation)
poetry run pytest tests/unit/ -v -n auto

# 3. Start Mock Server
poetry run python start_mock_server_simple.py
# → http://localhost:5000

# 4. Run full test suite
poetry run pytest --use-mock --cov=libs
```

**Web UI** (optional):

```bash
cd web && npm install && npm run dev
# → http://localhost:3000
```

---

## Test Results

Collected test cases per layer (`pytest --collect-only`; regenerate with `python scripts/collect_quality.py`):

| Layer | Tests | Tools |
|-------|------:|-------|
| **Unit** | 2,475 | pytest, pytest-mock, Hypothesis |
| **Integration** | 75 | Flask mock server |
| **Contract** | 9 | Pact v3, OpenAPI ↔ Worker route drift guard |
| **Performance** | 22 | pytest-benchmark (+ 3 k6 scripts) |
| **Security** | 11 | pytest (+ pip-audit, bandit in CI) |
| **E2E** | 18 | Cypress (incl. the golden scenario suite; 6 AI-generated per PR) |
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
| **Parallel Execution** | pytest-xdist with 8 workers (75% time reduction) |
| **Performance Testing** | k6 load tests (smoke: 1 VU, load: 100 VUs, stress: 400 VUs) + pytest-benchmark |
| **Contract Testing** | Pact v3 consumer-driven contracts for API compatibility |
| **Mock Server** | Flask-based with OpenAPI 3.0, 500 req/s throughput, realistic data |
| **CI/CD** | 7 GitHub Actions workflows (CI, frontend, nightly E2E, k6, AI E2E generation, prod smoke, security) |

---

## Technology Stack

| Layer | Technologies |
|-------|-------------|
| **Backend** | Python 3.12, Domain-Driven Design, TypedDict, OpenTelemetry, requests |
| **Frontend** | Next.js 16, React 19, TypeScript, Tailwind CSS v4, Zustand |
| **Edge** | Cloudflare Workers, Hono, Wrangler CLI |
| **Data** | PostgreSQL (production), In-memory (mock/testing) |
| **Testing** | pytest + 8 plugins, k6, Pact v3, Docker, pytest-benchmark, React Testing Library |
| **Quality** | ruff, black, mypy, pip-audit, bandit, detect-secrets, SonarQube |
| **CI/CD** | GitHub Actions, Docker, Codecov, parallel execution, automated deployments |

---

## Project Structure

> **Important:** This repository contains **two independent projects** serving different purposes.

### 🐍 Python Stack (Original - API Test Suite)

**Purpose:** Production-grade test infrastructure for billing APIs  
**Status:** ✅ Active - Comprehensive test automation

```text
BillingTest/
├── libs/              # Core billing engine
│   ├── billing_calculator.py
│   ├── payment_processor.py
│   ├── credit_calculator.py
│   └── constants.py   # Full feature set enums
├── src/domain/        # DDD architecture
│   ├── models/        # Domain entities
│   └── services/      # Business logic
├── mock_server/       # Flask test server (500 req/s)
├── tests/             # 2,592 pytest cases
│   ├── unit/          # 2,475 unit tests
│   ├── integration/   # 75 integration tests
│   ├── performance/   # k6 + pytest-benchmark
│   ├── contracts/     # Pact consumer tests
│   └── security/      # Security scans
└── config/            # Environment configurations
```

**Features:** Full billing capabilities with extensive enum support (COMPENSATION, CAMPAIGN, REFUND credits; READY, REGISTERED payment statuses; comprehensive adjustment types)

---

### 💎 TypeScript Stack (Portfolio Demo - Full-Stack App)

**Purpose:** Standalone billing calculator demo  
**Status:** ✅ Active - Independent implementation  
**Note:** Does NOT communicate with Python backend

```text
BillingTest/
├── web/                    # Next.js 14 Frontend
│   ├── src/
│   │   ├── app/            # App Router pages
│   │   ├── components/     # React components
│   │   ├── lib/            # API client, utilities
│   │   ├── types/          # TypeScript types
│   │   │   └── billing.ts  # Simplified enums (YAGNI)
│   │   └── stores/         # Zustand state management
│   └── package.json
│
└── workers/
    └── billing-api/        # Cloudflare Workers Backend
        ├── src/
        │   └── index.ts    # Serverless API endpoints
        └── wrangler.toml   # Cloudflare config
```

**Features:** Core billing features only (FREE/PAID/PROMOTIONAL credits; SUCCESS/FAILED/PENDING payments; compositional adjustment design)

---

### Key Differences

| Aspect | Python Stack | TypeScript Stack |
|--------|-------------|------------------|
| **Purpose** | API testing infrastructure | Portfolio demo app |
| **Scope** | Full feature set | Simplified subset |
| **Design** | Comprehensive (testing) | YAGNI (production) |
| **Backend** | External APIs (tested) | Cloudflare Workers (self-contained) |
| **Enum Values** | Extensive for coverage | Minimal for clarity |
| **Integration** | None - independent projects | None - independent stacks |

---

### 🚀 Future: TypeScript Migration

**Status:** Under consideration  
**Goal:** Migrate Python test suite to TypeScript for unified codebase

**Benefits:**

- Single language across frontend, backend, and tests
- Better type safety end-to-end
- Improved developer experience
- Modern tooling (Vitest, Playwright)

**Timeline:** TBD - Python stack remains active

---

## Development

### Code Quality

```bash
# Format & lint
poetry run black . && poetry run ruff check . --fix

# Type check
poetry run mypy libs/ src/

# Security scan
poetry run pip-audit && poetry run bandit -r libs/
```

### Testing

```bash
# Fast unit tests
poetry run pytest tests/unit/ -v -n auto

# With coverage
poetry run pytest --use-mock --cov=libs --cov-report=html

# Performance tests
poetry run pytest tests/performance/ -v

# k6 load tests (requires: brew install k6)
k6 run tests/performance/load-test.js
```

---

## Documentation

| Document | Purpose |
|----------|---------|
| **[SUMMARY_1PAGER.md](SUMMARY_1PAGER.md)** | Technical summary, hiring showcase |
| **[PORTFOLIO.md](PORTFOLIO.md)** | Detailed case study, architecture decisions |
| **[DEPLOYMENT_ARCHITECTURE.md](DEPLOYMENT_ARCHITECTURE.md)** | Infrastructure, deployment guide |

---

## Quality Standards

| Gate | Enforcement |
|------|-------------|
| **Coverage** | Uploaded to Codecov from CI |
| **Spec drift** | `tests/contracts/test_openapi_drift.py` fails if `web/public/openapi.yaml` and the Worker routes diverge |
| **Security** | pip-audit, bandit, secrets scan in `security.yml` |
| **Types / lint** | mypy, ruff; ESLint and the `next build` type-check in `frontend-ci.yml` |

---

## CI/CD Workflows

| Workflow | Purpose |
|----------|---------|
| **ci.yml** | Unit, contract, performance, security, integration suites |
| **frontend-ci.yml** | Lint, type-check, build the Next.js app |
| **nightly-e2e.yml** | Full Cypress regression across browsers |
| **pr-e2e-auto.yml** | Generates a Cypress spec from the PR diff, runs it, commits it on pass |
| **performance-test.yml** | k6 smoke / load / stress |
| **production-smoke-tests.yml** | Smoke checks against the deployed stack |
| **security.yml** | pip-audit, bandit, secrets scan |

**Quality Gates:** All tests pass | Coverage ≥ 80% | Zero security issues | Type check pass

---

## Contributing

1. Fork repository
2. Create feature branch: `git checkout -b feature/name`
3. Make changes with tests (maintain 80%+ coverage)
4. Run quality checks: `poetry run black . && poetry run pytest --use-mock`
5. Submit PR (CI will validate automatically)

**Requirements:** All tests pass | Coverage ≥ 80% | No lint/type errors | Security scan clean

---

## Support

- **Issues:** [GitHub Issues](https://github.com/johanna-II/BillingTest/issues)
- **Portfolio:** [SUMMARY_1PAGER.md](SUMMARY_1PAGER.md)

---

**License:** MIT
