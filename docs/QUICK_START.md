# Quick Start Guide

Get the Python suite running and execute tests locally.

## Fast Start

### Step 1: Clone and setup

```bash
git clone https://github.com/johanna-II/BillingTest.git
cd BillingTest

# Linux/macOS
./scripts/setup-dev.sh

# Windows
scripts\setup-dev.bat
```

Or install manually:

```bash
poetry install
# or: pip install -r requirements.txt
```

Python 3.12 or later is required.

### Step 2: Run tests

```bash
poetry run pytest tests/unit/ -v
poetry run pytest --use-mock -q
```

`--use-mock` starts the Flask mock server through pytest fixtures. Without that flag, tests marked `mock_required` are skipped.

### Step 3: View coverage

```bash
poetry run pytest --use-mock --cov=src/billing --cov-report=html
```

Open `htmlcov/index.html`.

---

## Common Commands

### Running tests

```bash
# Unit tests
poetry run pytest tests/unit/ -v

# Integration tests (mock server)
poetry run pytest tests/integration/ --use-mock -v

# Contract tests
poetry run pytest tests/contracts/ --use-mock -v

# Performance tests
poetry run pytest tests/performance/ --use-mock -v

# Full suite with coverage
poetry run pytest --use-mock --cov=src/billing --cov-report=html
```

### Mock server

```bash
poetry run python -m mock_server.run_server
```

- API: http://localhost:5000
- Health: http://localhost:5000/health
- Swagger UI: http://localhost:5000/docs

Override the port with `MOCK_SERVER_PORT`.

---

## Test Categories

| Type | Command | Description |
|------|---------|-------------|
| **Unit** | `poetry run pytest tests/unit/ -v` | Isolated billing logic |
| **Integration** | `poetry run pytest tests/integration/ --use-mock -v` | Workflows against the mock server |
| **Contracts** | `poetry run pytest tests/contracts/ --use-mock -v` | Pact consumer tests and OpenAPI drift |
| **Performance** | `poetry run pytest tests/performance/ --use-mock -v` | pytest-benchmark |
| **Security** | `poetry run pytest tests/security/ --use-mock -v` | Injection and auth checks |

---

## Frontend (optional)

```bash
cd web
npm install
npm run dev
# http://localhost:3000
```

The live test bench is at https://web-blue-theta-35.vercel.app. Vercel **Root Directory** is `web`. The app calls the Worker API at https://billing-api.janetheglory.workers.dev.

---

## Troubleshooting

### Mock server connection failed

```bash
curl http://localhost:5000/health
poetry run python -m mock_server.run_server
```

### Test timeout

```bash
poetry run pytest --use-mock --timeout=300
poetry run pytest tests/integration/ --use-mock -n 0
```

### Import errors

```bash
poetry install
```

Packages are installed from `src/` (`billing`, `mock_server`). pytest also adds `src` via `pythonpath` in `pyproject.toml`.

### Coverage not generated

```bash
poetry run pytest --use-mock --cov=src/billing --cov-report=html
```

---

## Docker (optional)

```bash
docker compose -f docker-compose.test.yml up
```

---

## CI/CD

GitHub Actions workflows:

- **ci.yml**: unit, contract, performance, security, and integration jobs
- **frontend-ci.yml**: Next.js lint, type-check, and build
- **nightly-e2e.yml**: Cypress regression
- **pr-e2e-auto.yml**: AI-generated Cypress specs from the PR diff
- **performance-test.yml**: k6 smoke / load / stress
- **production-smoke-tests.yml**: checks against the deployed stack
- **security.yml**: pip-audit, bandit, secrets scan, CodeQL

Pre-commit:

```bash
poetry run pre-commit install
poetry run pre-commit run --all-files
```

---

## Project Structure

```text
BillingTest/
├── src/billing/         # Core billing engine
├── src/mock_server/     # Mock API server
├── tests/               # All pytest suites
├── scripts/             # Tooling
├── docs/                # Long-form documentation
├── web/                 # Next.js frontend
└── workers/billing-api/ # Cloudflare Workers API
```

---

## Next Steps

1. Read [README.md](../README.md)
2. Read [TESTING.md](TESTING.md) for layer-by-layer details
3. Read [ARCHITECTURE.md](ARCHITECTURE.md) for system design
4. Read [PORTFOLIO.md](PORTFOLIO.md) for the case study

## Need Help?

- [README.md](../README.md)
- [GitHub Issues](https://github.com/johanna-II/BillingTest/issues)
- [CONTRIBUTING.md](../CONTRIBUTING.md)
