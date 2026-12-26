# Billing Test Bench — Web Application

Next.js 16 test bench for the billing API. Deployed on Vercel with Root Directory `web`.

**Live:** https://web-blue-theta-35.vercel.app  
**API:** https://billing-api.janetheglory.workers.dev

The UI calls the Cloudflare Worker in [`workers/billing-api`](../workers/billing-api). It does not call the Python package in `src/billing` at runtime. Python code is the pytest suite and mock server.

## Stack

- **Framework:** Next.js 16 (App Router)
- **UI:** React 19
- **Language:** TypeScript `~6.0.3`
- **Styling:** Tailwind CSS v4
- **State:** Zustand 5, TanStack Query
- **Charts / docs:** Recharts, Swagger UI React
- **Animation:** `motion`
- **E2E:** Cypress 16, including AI-generated PR specs

## Quick Start

### Prerequisites

- Node.js 26 (CI uses Node 26)
- npm

### Development

```bash
npm install
npm run dev
# → http://localhost:3000

npm run build
npm run check
```

`npm run check` runs `tsc --noEmit` and ESLint.

### E2E

```bash
npm run e2e:headless
```

## Pages

| Route | Purpose |
|-------|---------|
| `/` | Test bench home |
| `/scenarios` | Edge-case suite: expected vs Worker actual |
| `/api-reference` | OpenAPI / Swagger UI (`public/openapi.yaml`) |
| `/docs` | Test strategy and billing rules |
| `/quality` | Test inventory and CI status (`public/quality.json`) |
| `/license` | MIT license |

## Project Structure

```text
web/
├── src/
│   ├── app/            # App Router pages
│   ├── components/     # UI components
│   └── lib/            # API client, scenarios, GitHub helpers
├── cypress/            # E2E specs and MCP helper
├── public/             # openapi.yaml, quality.json
├── scripts/            # AI E2E generators
└── package.json
```

## API Integration

```typescript
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8787'
```

Local Worker: `cd ../workers/billing-api && npm run dev`.

Production requests go to `https://billing-api.janetheglory.workers.dev`. Payment tests can send `X-Mock-Scenario: declined` or `server-error`.

## Deployment

Vercel Project Settings → **Root Directory** = `web`.

```env
NEXT_PUBLIC_API_URL=https://billing-api.janetheglory.workers.dev
```

Git-triggered builds install and compile from `web/`.

## Contributing

1. Create a branch
2. Change code under `web/`
3. Run `npm run check` and `npm run build`
4. Open a pull request

See the repository [CONTRIBUTING.md](../CONTRIBUTING.md).

## License

[MIT](../LICENSE.md)
