# Cloudflare Workers — Billing API

Serverless billing API on Cloudflare Workers. The Next.js app in [`web/`](../../web) calls this Worker. It does not call the Python package in `src/billing`.

**Live:** https://billing-api.janetheglory.workers.dev  
**Health:** https://billing-api.janetheglory.workers.dev/health

## Stack

- **Runtime:** Cloudflare Workers
- **Framework:** [Hono](https://hono.dev/) `^5`
- **OpenAPI helpers:** chanfana `^3`
- **Language:** TypeScript `~6.0.3`
- **CLI:** Wrangler v4

## Quick Start

```bash
npm install
npm run dev
# → http://localhost:8787

npm run deploy
npm run tail
```

Type-check:

```bash
npx tsc --noEmit
```

## Project Structure

```text
workers/billing-api/
├── src/index.ts
├── package.json
├── tsconfig.json
├── wrangler.toml
└── README.md
```

## Endpoints

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/health` | Liveness |
| POST | `/api/billing/admin/calculate` | Calculate a statement |
| POST | `/billing/admin/calculate` | Same handler (alias) |
| GET | `/api/billing/payments/:month/statements` | Statement stub |
| POST | `/api/billing/payments/:month` | Mock payment |

`tests/contracts/test_openapi_drift.py` checks that `web/public/openapi.yaml` matches these Worker routes.

### Fault injection

Payment requests honor `X-Mock-Scenario`:

- `server-error` — HTTP 500
- `declined` — declined payment payload

CORS allows `Content-Type`, `uuid`, `Authorization`, and `X-Mock-Scenario`.

### Calculate example

```bash
curl -s https://billing-api.janetheglory.workers.dev/api/billing/admin/calculate \
  -H "Content-Type: application/json" \
  -H "uuid: demo-user" \
  -d "{\"targetDate\":\"2026-12-15T00:00:00.000Z\",\"billingGroupId\":\"bg-demo\",\"usage\":[{\"counterName\":\"compute.c2.c8m8\",\"counterVolume\":720,\"counterUnit\":\"HOURS\"}]}"
```

## Deployment

```bash
npx wrangler login
npm run deploy
```

## Testing

- Browser and scenario checks: [`web/`](../../web)
- OpenAPI drift: `poetry run pytest tests/contracts/test_openapi_drift.py`
- Production smoke: `.github/workflows/production-smoke-tests.yml`

## Resources

- [Cloudflare Workers](https://developers.cloudflare.com/workers/)
- [Hono](https://hono.dev/)
- [TypeScript](https://www.typescriptlang.org/docs/)

## License

[MIT](../../LICENSE.md)
