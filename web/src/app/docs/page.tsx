/**
 * Documentation — test strategy first, then the rules the tests pin down.
 */

import React from 'react'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { CATEGORY_LABELS, SCENARIOS } from '@/lib/billing/scenarios'
import { GITHUB_REPO } from '@/lib/github'

const API_BASE = 'https://billing-api.janetheglory.workers.dev'

const TOC = [
  ['strategy', 'Test strategy'],
  ['edge-cases', 'Edge-case catalog'],
  ['rules', 'Billing rules'],
  ['architecture', 'Architecture'],
  ['endpoints', 'Endpoints'],
  ['fault-injection', 'Fault injection'],
  ['local', 'Run locally'],
] as const

const LAYERS = [
  ['Unit', 'tests/unit', 'pytest + Hypothesis', 'Calculators, validators, payment state machine, property-based invariants'],
  ['Integration', 'tests/integration', 'pytest + Flask mock', 'End-to-end billing workflows against the in-process mock server'],
  ['Contract', 'tests/contracts', 'Pact', 'Consumer contracts for the billing API; OpenAPI ↔ Worker route drift guard'],
  ['Performance', 'tests/performance', 'pytest, k6', 'Response-time budgets, concurrency, load/stress/smoke scripts'],
  ['Security', 'tests/security', 'pytest', 'Injection, deserialization and auth hardening'],
  ['E2E', 'web/cypress/e2e', 'Cypress', 'Browser flows, plus specs generated per PR from the diff'],
] as const

const RULES = [
  ['Line amount', 'floor(volume × unitPrice₁₀₀ / 100)', 'Prices are stored in hundredths of a won (₩166.67 → 16667) to avoid float drift.'],
  ['Subtotal', 'Σ line amounts', 'Unknown counters fall back to ₩100 per unit.'],
  ['Adjustment', 'FIXED: value · RATE: floor(subtotal × value / 100)', 'DISCOUNT subtracts, SURCHARGE adds. Every RATE is computed on the original subtotal, not compounded.'],
  ['Charge before credit', 'max(0, subtotal + adjustments)', 'A discount larger than the subtotal clamps to zero; it never goes negative.'],
  ['Credits', 'applied in input order until charge = 0', 'Leftover balance stays on the credit; later credits are not touched.'],
  ['VAT', 'floor(charge × 0.10)', 'Charged after credits, so credits reduce VAT too.'],
  ['Late fee', 'floor(unpaid × 0.05) if overdue ∧ unpaid > 0', 'Unpaid balance alone (not overdue) carries no fee.'],
  ['Total', 'charge + VAT + unpaid + late fee', 'Unpaid balance is not subject to VAT or credits.'],
  ['Month', 'UTC year-month of targetDate', 'Avoids timezone month-boundary bugs (2024-02-01 in PST is still February).'],
] as const

const ENDPOINTS = [
  ['GET', '/health', 'Liveness check'],
  ['POST', '/api/billing/admin/calculate', 'Calculate a statement from usage, credits, adjustments'],
  ['GET', '/api/billing/payments/{month}/statements', 'Statement stub for a month'],
  ['POST', '/api/billing/payments/{month}', 'Mock payment (supports fault injection)'],
] as const

const CURL = String.raw`curl -s ${API_BASE}/api/billing/admin/calculate \
  -H 'Content-Type: application/json' \
  -H 'uuid: demo-user' \
  -d '{
    "targetDate": "2026-12-15T00:00:00.000Z",
    "billingGroupId": "bg-demo",
    "usage": [{ "counterName": "compute.c2.c8m8", "counterVolume": 720, "counterUnit": "HOURS" }],
    "credits": [{ "type": "FREE", "amount": 50000 }],
    "adjustments": [{ "type": "DISCOUNT", "method": "RATE", "value": 10 }]
  }'`

const repoUrl = (path: string, kind: 'blob' | 'tree' = 'blob') => `https://github.com/${GITHUB_REPO}/${kind}/main/${path}`

function Section({ id, index, title, children }: Readonly<{ id: string; index: number; title: string; children: React.ReactNode }>) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-24 border-t border-line pt-8">
      <p className="eyebrow">§{String(index).padStart(2, '0')}</p>
      <h2 id={`${id}-heading`} className="mt-1 mb-4 text-2xl">{title}</h2>
      {children}
    </section>
  )
}

export default function DocsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main id="main" className="flex-1">
        <div className="container-wide grid grid-cols-1 gap-10 py-10 lg:grid-cols-[200px_minmax(0,1fr)]">
          <nav aria-label="On this page" className="hidden lg:block">
            <div className="sticky top-24">
              <p className="eyebrow mb-3">On this page</p>
              <ol className="space-y-2 text-sm">
                {TOC.map(([id, label], i) => (
                  <li key={id}>
                    <a href={`#${id}`} className="text-fg-secondary hover:text-fg">
                      <span className="num mr-2 text-fg-muted">{String(i + 1).padStart(2, '0')}</span>
                      {label}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </nav>

          <div className="min-w-0 max-w-4xl space-y-10">
            <header>
              <h1 className="text-4xl md:text-5xl">Documentation</h1>
              <p className="mt-3 max-w-2xl text-fg-secondary">
                This project is a test bench for a usage-based billing API. The interesting part is not the calculator, it is how the
                rules are pinned down: hand-computed golden cases, an independent oracle, contract tests, and CI that checks them on every
                change.
              </p>
            </header>

            <Section id="strategy" index={1} title="Test strategy">
              <p className="mb-4 text-sm text-fg-secondary">
                Six layers, each answering a different question. Live counts and the latest CI result per workflow are on the{' '}
                <Link href="/quality" className="link">Quality</Link> page.
              </p>
              <div className="panel overflow-x-auto">
                <table className="data-table">
                  <caption className="sr-only">Test layers</caption>
                  <thead>
                    <tr>
                      <th scope="col">Layer</th>
                      <th scope="col">Tooling</th>
                      <th scope="col">What it pins down</th>
                    </tr>
                  </thead>
                  <tbody>
                    {LAYERS.map(([layer, path, tool, what]) => (
                      <tr key={layer}>
                        <td>
                          <a href={repoUrl(path, 'tree')} target="_blank" rel="noopener noreferrer" className="font-medium hover:underline">{layer}</a>
                          <div className="font-mono text-[11px] text-fg-muted">{path}</div>
                        </td>
                        <td className="whitespace-nowrap text-sm">{tool}</td>
                        <td className="text-sm text-fg-secondary">{what}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <h3 className="mt-6 mb-2 text-lg">Three sources of truth</h3>
              <ol className="list-decimal space-y-1.5 pl-5 text-sm text-fg-secondary">
                <li><strong className="text-fg">Golden values</strong>: totals worked out by hand for each edge case below.</li>
                <li><strong className="text-fg">Oracle</strong>: an independent TypeScript re-implementation of the rules (<span className="font-mono text-[13px]">web/src/lib/billing/oracle.ts</span>).</li>
                <li><strong className="text-fg">Live API</strong>: the deployed Cloudflare Worker.</li>
              </ol>
              <p className="mt-2 text-sm text-fg-secondary">
                The <Link href="/scenarios" className="link">Scenarios</Link> suite runs every case against all three and fails on any disagreement,
                so a bug in the oracle cannot silently confirm a bug in the API.
              </p>
            </Section>

            <Section id="edge-cases" index={2} title="Edge-case catalog">
              <div className="panel overflow-x-auto">
                <table className="data-table">
                  <caption className="sr-only">Scenario presets with golden totals</caption>
                  <thead>
                    <tr>
                      <th scope="col">Scenario</th>
                      <th scope="col">Rule under test</th>
                      <th scope="col" className="text-right">Golden total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {SCENARIOS.map((s) => (
                      <tr key={s.id}>
                        <td>
                          <Link href={`/?scenario=${s.id}`} className="font-medium hover:underline">{s.title}</Link>
                          <div className="mt-0.5"><span className="badge-neutral">{CATEGORY_LABELS[s.category]}</span></div>
                        </td>
                        <td className="text-sm text-fg-secondary">{s.rule}</td>
                        <td className="num text-right">{s.expected.totalAmount === undefined ? '—' : `₩${s.expected.totalAmount.toLocaleString('ko-KR')}`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>

            <Section id="rules" index={3} title="Billing rules">
              <div className="panel overflow-x-auto">
                <table className="data-table">
                  <caption className="sr-only">Calculation rules in evaluation order</caption>
                  <thead>
                    <tr>
                      <th scope="col">Step</th>
                      <th scope="col">Formula</th>
                      <th scope="col">Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {RULES.map(([step, formula, note]) => (
                      <tr key={step}>
                        <th scope="row" className="whitespace-nowrap text-left font-medium">{step}</th>
                        <td className="font-mono text-[13px]">{formula}</td>
                        <td className="text-sm text-fg-secondary">{note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <h3 className="mt-6 mb-2 text-lg">Unit prices</h3>
              <ul className="grid grid-cols-1 gap-x-6 gap-y-1 font-mono text-[13px] sm:grid-cols-2">
                <li className="flex justify-between border-b border-line py-1"><span>compute.c2.c8m8</span><span className="num">₩397 / h</span></li>
                <li className="flex justify-between border-b border-line py-1"><span>compute.g2.t4.c8m64</span><span className="num">₩166.67 / h</span></li>
                <li className="flex justify-between border-b border-line py-1"><span>storage.volume.ssd</span><span className="num">₩100 / GB</span></li>
                <li className="flex justify-between border-b border-line py-1"><span>network.floating_ip</span><span className="num">₩25 / h</span></li>
              </ul>
            </Section>

            <Section id="architecture" index={4} title="Architecture">
              <pre className="code-block text-[12px] leading-relaxed" aria-label="Architecture diagram">{`Browser ── Next.js 16 (Vercel, static + client components)
   │
   │  fetch() directly, CORS allow-listed (*.vercel.app)
   ▼
Cloudflare Worker ── Hono · stateless · request-id + Server-Timing headers
   https://billing-api.janetheglory.workers.dev

Local / CI:  pytest ──► Flask mock server (in-process)   ·   wrangler dev :8787`}</pre>
              <ul className="mt-4 space-y-1.5 text-sm text-fg-secondary">
                <li>There is no server-side proxy; the browser calls the Worker directly, and every exchange is visible in the playground&apos;s Inspector tab.</li>
                <li>The Worker is stateless: statements are computed per request and nothing is persisted.</li>
                <li>Run history lives in <span className="font-mono text-[13px]">localStorage</span>; run links encode the full input in the URL.</li>
              </ul>
            </Section>

            <Section id="endpoints" index={5} title="Endpoints">
              <p className="mb-3 text-sm text-fg-secondary">
                Base URL <span className="font-mono text-[13px]">{API_BASE}</span>. All responses use the envelope{' '}
                <span className="font-mono text-[13px]">{'{ header: { isSuccessful, resultCode, resultMessage }, data }'}</span>. The paths also
                answer without the <span className="font-mono text-[13px]">/api</span> prefix for local compatibility. Full schema in the{' '}
                <Link href="/api-reference" className="link">API reference</Link>.
              </p>
              <div className="panel mb-4 divide-y divide-line">
                {ENDPOINTS.map(([method, path, desc]) => (
                  <div key={path + method} className="flex flex-wrap items-baseline gap-3 px-4 py-2.5">
                    <span className={`w-12 font-mono text-[11px] font-semibold ${method === 'GET' ? 'text-accent' : 'text-success'}`}>{method}</span>
                    <span className="font-mono text-[13px]">{path}</span>
                    <span className="ml-auto text-xs text-fg-muted">{desc}</span>
                  </div>
                ))}
              </div>
              <pre className="code-block text-[12px]">{CURL}</pre>
            </Section>

            <Section id="fault-injection" index={6} title="Fault injection">
              <p className="mb-3 text-sm text-fg-secondary">
                The payment endpoint accepts an opt-in <span className="font-mono text-[13px]">X-Mock-Scenario</span> header so clients can exercise
                failure handling against the real deployment. Without the header the endpoint always succeeds.
              </p>
              <div className="panel overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">Header value</th>
                      <th scope="col">Response</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr><td className="font-mono text-[13px]">declined</td><td className="text-sm">200, <span className="font-mono">status: FAILED</span> with <span className="font-mono">errorMessage</span></td></tr>
                    <tr><td className="font-mono text-[13px]">server-error</td><td className="text-sm">500, error envelope</td></tr>
                    <tr><td className="font-mono text-[13px]">slow</td><td className="text-sm">200 after a 3 s delay (timeout / spinner handling)</td></tr>
                  </tbody>
                </table>
              </div>
            </Section>

            <Section id="local" index={7} title="Run locally">
              <pre className="code-block text-[12px]">{`# Python test suite
poetry install
poetry run pytest tests/unit -q

# Worker on :8787
cd workers/billing-api && npm install && npm run dev

# Frontend on :3000
cd web && npm install && npm run dev
npm run e2e:headless   # Cypress against the dev server`}</pre>
              <p className="mt-4 text-sm text-fg-secondary">
                Source: <a href={`https://github.com/${GITHUB_REPO}`} target="_blank" rel="noopener noreferrer" className="link">github.com/{GITHUB_REPO}</a>
                {' · '}
                <Link href="/license" className="link">MIT License</Link>
              </p>
            </Section>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
