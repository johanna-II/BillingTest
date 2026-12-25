/**
 * Scenario Suite — the edge-case catalog, runnable against the live API from the browser.
 */

'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { calculateBilling } from '@/lib/api/billing-api'
import { CATEGORY_LABELS, SCENARIOS, type Scenario } from '@/lib/billing/scenarios'
import { assertStatement, computeExpected, oracleExpectations, type FieldAssertion } from '@/lib/billing/oracle'
import { GITHUB_REPO } from '@/lib/github'

type Outcome =
  | { state: 'idle' }
  | { state: 'running' }
  | { state: 'done'; pass: boolean; ms: number; failures: FieldAssertion[]; oracleAgrees: boolean }
  | { state: 'error'; message: string; ms: number }

async function runScenario(scenario: Scenario): Promise<Outcome> {
  const started = performance.now()
  try {
    const input = scenario.build()
    const statement = await calculateBilling(input)
    const ms = Math.round(performance.now() - started)
    const oracle = oracleExpectations(computeExpected(input))
    // The oracle must itself agree with the hand-computed golden values
    const oracleAgrees = Object.entries(scenario.expected).every(
      ([field, value]) => oracle[field as keyof typeof oracle] === value
    )
    const checks = [...assertStatement(scenario.expected, statement), ...assertStatement(oracle, statement)]
    const failures = checks.filter((c) => !c.pass)
    return { state: 'done', pass: failures.length === 0 && oracleAgrees, ms, failures, oracleAgrees }
  } catch (err) {
    return { state: 'error', message: err instanceof Error ? err.message : String(err), ms: Math.round(performance.now() - started) }
  }
}

function OutcomeBadge({ outcome }: Readonly<{ outcome: Outcome }>) {
  if (outcome.state === 'idle') return <span className="badge-neutral">not run</span>
  if (outcome.state === 'running') return <span className="badge-warning">running</span>
  if (outcome.state === 'error') return <span className="badge-danger">error</span>
  return outcome.pass ? <span className="badge-success">pass</span> : <span className="badge-danger">fail</span>
}

export default function ScenariosPage() {
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>({})
  const [running, setRunning] = useState(false)
  const [totalMs, setTotalMs] = useState<number | null>(null)

  const runAll = async () => {
    setRunning(true)
    setTotalMs(null)
    setOutcomes(Object.fromEntries(SCENARIOS.map((s) => [s.id, { state: 'running' } as Outcome])))
    const started = performance.now()
    await Promise.all(
      SCENARIOS.map(async (scenario) => {
        const outcome = await runScenario(scenario)
        setOutcomes((prev) => ({ ...prev, [scenario.id]: outcome }))
      })
    )
    setTotalMs(Math.round(performance.now() - started))
    setRunning(false)
  }

  const runOne = async (scenario: Scenario) => {
    setOutcomes((prev) => ({ ...prev, [scenario.id]: { state: 'running' } }))
    const outcome = await runScenario(scenario)
    setOutcomes((prev) => ({ ...prev, [scenario.id]: outcome }))
  }

  const results = Object.values(outcomes)
  const done = results.filter((o) => o.state === 'done' || o.state === 'error')
  const passed = results.filter((o) => o.state === 'done' && o.pass).length

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main id="main" className="flex-1">
        <div className="container-wide space-y-6 py-8">
          <section className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="eyebrow">§ Scenarios</p>
              <h1 className="mt-1 text-3xl md:text-4xl">Edge-case catalog</h1>
              <p className="mt-2 max-w-2xl text-sm text-fg-secondary">
                Each scenario pins one billing rule with a value computed by hand. Running the suite sends every input to
                the live Worker and asserts the response against both the golden value and the in-browser oracle — and
                checks that the oracle agrees with the golden value too.
              </p>
            </div>
            <div className="flex items-center gap-3">
              {done.length > 0 && (
                <p className="text-sm" role="status" aria-live="polite">
                  <span className={`num text-lg font-semibold ${passed === SCENARIOS.length ? 'text-success' : 'text-fg'}`}>
                    {passed}/{SCENARIOS.length}
                  </span>{' '}
                  passed{totalMs !== null && <span className="num text-fg-muted"> · {totalMs} ms</span>}
                </p>
              )}
              <button type="button" onClick={runAll} disabled={running} className="btn-primary">
                {running ? (
                  <>
                    <span className="spinner" aria-hidden="true" /> Running…
                  </>
                ) : (
                  'Run suite against live API'
                )}
              </button>
            </div>
          </section>

          <div className="panel overflow-x-auto">
            <table className="data-table">
              <caption className="sr-only">Scenario presets with rules, golden totals and run results</caption>
              <thead>
                <tr>
                  <th scope="col">Scenario</th>
                  <th scope="col" className="hidden lg:table-cell">Rule under test</th>
                  <th scope="col" className="text-right">Golden total</th>
                  <th scope="col">Result</th>
                  <th scope="col" className="text-right"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {SCENARIOS.map((scenario) => {
                  const outcome = outcomes[scenario.id] ?? { state: 'idle' }
                  return (
                    <tr key={scenario.id}>
                      <td className="min-w-56">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[13px]">{scenario.id}</span>
                          <span className="badge-neutral">{CATEGORY_LABELS[scenario.category]}</span>
                        </div>
                        <div className="mt-0.5 text-fg-secondary">{scenario.title}</div>
                        <div className="mt-1 text-xs text-fg-muted lg:hidden">{scenario.rule}</div>
                      </td>
                      <td className="hidden max-w-md lg:table-cell">
                        <div className="text-fg">{scenario.rule}</div>
                        <div className="num mt-1 text-[11px] text-fg-muted">{scenario.derivation}</div>
                        <div className="mt-1 flex flex-wrap gap-x-3">
                          {scenario.relatedTests.map((path) => (
                            <a
                              key={path}
                              href={`https://github.com/${GITHUB_REPO}/blob/main/${path}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-mono text-[11px] text-accent hover:underline"
                            >
                              {path.replace('tests/', '')}
                            </a>
                          ))}
                        </div>
                      </td>
                      <td className="num whitespace-nowrap text-right">
                        ₩{Number(scenario.expected.totalAmount ?? 0).toLocaleString('ko-KR')}
                      </td>
                      <td className="min-w-36">
                        <div className="flex items-center gap-2">
                          <OutcomeBadge outcome={outcome} />
                          {(outcome.state === 'done' || outcome.state === 'error') && (
                            <span className="num text-[11px] text-fg-muted">{outcome.ms} ms</span>
                          )}
                        </div>
                        {outcome.state === 'done' && !outcome.oracleAgrees && (
                          <p className="mt-1 text-xs text-danger">oracle disagrees with golden value</p>
                        )}
                        {outcome.state === 'done' &&
                          outcome.failures.map((f, i) => (
                            <p key={`${f.field}-${i}`} className="num mt-1 text-[11px] text-danger">
                              {f.field}: expected {String(f.expected)}, got {String(f.actual)}
                            </p>
                          ))}
                        {outcome.state === 'error' && <p className="mt-1 break-all text-xs text-danger">{outcome.message}</p>}
                      </td>
                      <td className="whitespace-nowrap text-right">
                        <button type="button" onClick={() => runOne(scenario)} className="btn-ghost btn-sm" disabled={outcome.state === 'running'}>
                          Run
                        </button>
                        <Link href={`/?scenario=${scenario.id}`} className="btn-secondary btn-sm">
                          Open
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-fg-muted">
            The same rules are covered server-side by the pytest suites linked above; this page is the black-box view of the
            deployed Worker.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  )
}
