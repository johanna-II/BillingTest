# Security Policy

## Supported Versions

This repository tracks security fixes on the default branch. The published package version is `0.1.0`.

| Version | Supported |
| ------- | --------- |
| `main` / `0.1.x` | Yes |
| Older snapshots | No |

## Reporting a Vulnerability

Please report security issues privately:

- Open a [GitHub Security Advisory](https://github.com/johanna-II/BillingTest/security/advisories/new)
- Or file a private report through [GitHub Issues](https://github.com/johanna-II/BillingTest/issues) if advisories are unavailable

Include the affected component (`src/billing`, `src/mock_server`, `web`, or `workers/billing-api`), reproduction steps, and impact. Do not disclose the issue publicly until a fix is available.

We aim to acknowledge reports within 3 business days and to share a more detailed response within 7 business days.

## Automated checks

The [Security Scan](https://github.com/johanna-II/BillingTest/actions/workflows/security.yml) workflow runs on `main`, on a weekly schedule, and on demand:

- Bandit on `src/billing/`
- `pip-audit` for Python dependencies
- detect-secrets scan
- CodeQL for Python

CI also runs `tests/security/` against the mock server.
