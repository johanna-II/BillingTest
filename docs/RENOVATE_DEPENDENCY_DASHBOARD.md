# Renovate Dependency Dashboard

## Overview

Renovate opens a Dependency Dashboard issue that lists pending updates for this repository.

## What the dashboard shows

- Pending dependency updates
- Updates waiting for their schedule
- Checkboxes to trigger an update immediately

The dashboard issue is expected to stay open. It is not a bug report.

## Current configuration

Location: [`renovate.json`](../renovate.json)

Key settings:

- Presets: `config:recommended`, `:dependencyDashboard`, `:semanticCommits`, `group:allNonMajor`, `schedule:weekly`
- Timezone: `Asia/Seoul`
- Concurrent PR limit: 2; hourly limit: 1
- Major updates: automerge off, label `major-update`
- Minor and patch updates: automerge off, label `minor-update`
- Vulnerability alerts: enabled
- TypeScript: npm updates allowed only below `6.1.0` (project pins `~6.0.3`)
- CI and `Dockerfile.mock` stay on Python 3.12.x
- pip upper bounds for `pytest-opentelemetry` and `openapi-spec-validator` are respected

Grouped schedules:

- GitHub Actions: before 3am Monday
- PyPI: before 3am Monday
- npm (frontend): before 3am Tuesday

Dependabot configuration lives in [`.github/dependabot.yml`](../.github/dependabot.yml).

## Package managers

- Poetry: `pyproject.toml` / `poetry.lock`
- pip: `requirements.txt`, `requirements-mock.txt`
- npm: `web/package.json`, `web/cypress/mcp-server/package.json`, `workers/billing-api/package.json`
- GitHub Actions versions in `.github/workflows/`

## Triggering an update

1. Open the Dependency Dashboard issue
2. Find the update under the schedule section
3. Check the box
4. Renovate opens a pull request

## Further reading

- [Renovate Dependency Dashboard](https://docs.renovatebot.com/key-concepts/dashboard/)
- [Renovate configuration options](https://docs.renovatebot.com/configuration-options/)
- [Repository renovate.json](../renovate.json)
