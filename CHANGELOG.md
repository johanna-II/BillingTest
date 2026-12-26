# Changelog

All notable changes to this project are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Changed

- Reorganized Python code into a `src/` layout: `src/billing/` and `src/mock_server/`.
- Renamed CamelCase billing modules to PEP 8 `snake_case` (`Payments.py` → `payments.py`, and the same for Adjustment, Batch, Calculation, Contract, Credit, InitializeConfig, Metering).
- Moved environment configuration from `config/` to `src/billing/config/`.
- Consolidated lint, type, pytest, and coverage settings into `pyproject.toml`.
- Updated documentation to the current layout, live URLs, and CI workflows.

### Removed

- Unused `src/domain/` and `src/infrastructure/` prototypes.
- Broken per-suite `run.py` runners and root wrapper scripts (`test.bat`, `start_mock_server_simple.py`, and similar).

## [0.1.0] - 2026-12

### Added

- Python billing test suite with unit, integration, contract, performance, and security layers.
- Flask mock server for isolated API tests.
- Next.js 16 test bench deployed on Vercel (`web` as Root Directory).
- Cloudflare Workers billing API at `https://billing-api.janetheglory.workers.dev`.
- Seven GitHub Actions workflows covering CI, frontend, E2E, performance, production smoke, and security.
- Pact consumer contracts published to PactFlow when `PACT_BROKER_URL` and `PACT_BROKER_TOKEN` are set.
