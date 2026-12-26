# Contributing

Thank you for contributing to BillingTest.

## Setup

1. Python 3.12+
2. [Poetry](https://python-poetry.org/docs/#installation)
3. Node.js 26 for `web/` and `workers/billing-api/` (CI uses Node 26)

```bash
git clone https://github.com/johanna-II/BillingTest.git
cd BillingTest
poetry install
```

Windows: `scripts\setup-dev.bat`  
Linux/macOS: `./scripts/setup-dev.sh`

Install git hooks:

```bash
poetry run pre-commit install
```

## Repository layout

| Path | Role |
|------|------|
| `src/billing/` | Billing library (`from billing.payments import ...`) |
| `src/mock_server/` | Flask mock API (`python -m mock_server.run_server`) |
| `tests/` | pytest suites (unit, integration, contracts, performance, security) |
| `scripts/` | Developer and CI tooling |
| `docs/` | Long-form documentation |
| `web/` | Next.js app; Vercel **Root Directory** is `web` |
| `workers/billing-api/` | Cloudflare Worker API |

Module names in `src/billing/` are `snake_case`. Tool settings (pytest, ruff, mypy, coverage) live in `pyproject.toml`.

## Quality checks

```bash
poetry run ruff check .
poetry run mypy src/billing
poetry run pytest -q
poetry run pytest --use-mock -q
```

`poetry run pytest -q` skips tests marked `mock_required`. Pass `--use-mock` (fixtures start the mock server) to run integration, contract, performance, and security suites.

Frontend:

```bash
cd web
npm install
npm run check
npm run build
```

Worker:

```bash
cd workers/billing-api
npm install
npx tsc --noEmit
```

## Pull requests

1. Branch from `main`: `git checkout -b feature/short-name`
2. Keep changes focused; add or update tests
3. Run the quality checks above
4. Open a pull request using the template
5. CI runs `ci.yml`, `frontend-ci.yml`, and related workflows

Use `[full-test]` in the commit message to run comprehensive tests on a PR. Use `[skip ci]` only when you intend to skip workflows.

Coverage for `src/billing` must stay at or above 80%.

## Documentation

Update the matching Markdown files when paths, commands, or live URLs change. Broken relative links should be fixed in the same change.

## Security

Report vulnerabilities as described in [SECURITY.md](SECURITY.md). Do not open a public issue for an unfixed security problem.
