/**
 * Quality — test inventory snapshot, live CI status, and a live latency probe.
 */

'use client'

import React, { useEffect, useState } from 'react'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { API_CONFIG } from '@/constants/api'
import { fetchLatestRuns, GITHUB_REPO, runLabel, runTone, type WorkflowRun } from '@/lib/github'

interface QualitySnapshot {
  readonly generatedAt: string
  readonly commit: string
  readonly totalTests: number
  readonly layers: ReadonlyArray<{ key: string; label: string; path: string; description: string; runner: string; count: number }>
  readonly e2eSpecs: ReadonlyArray<{ path: string; tests: number; aiGenerated: boolean }>
  readonly pactFiles: ReadonlyArray<string>
  readonly k6Scripts: ReadonlyArray<string>
  readonly workflows: ReadonlyArray<{ file: string; name: string }>
}

const TONE_BADGE = { success: 'badge-success', danger: 'badge-danger', warning: 'badge-warning', neutral: 'badge-neutral' } as const

const repoUrl = (path: string, kind: 'blob' | 'tree' = 'blob') => `https://github.com/${GITHUB_REPO}/${kind}/main/${path}`

function timeAgo(iso: string): string {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.round(minutes / 60)
  if (hours < 48) return `${hours}h ago`
  return `${Math.round(hours / 24)}d ago`
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)]
}

function emptyRunStatus(runsError: string | null, runs: WorkflowRun[] | null): string {
  if (runsError) return 'unavailable'
  if (runs) return 'no run on main'
  return 'loading'
}

function LatencyProbe() {
  const [samples, setSamples] = useState<Array<{ id: number; ms: number }>>([])
  const [running, setRunning] = useState(false)
  const [failures, setFailures] = useState(0)

  const probe = async () => {
    setRunning(true)
    setSamples([])
    setFailures(0)
    for (let i = 0; i < 10; i++) {
      const started = performance.now()
      try {
        const res = await fetch(`${API_CONFIG.BASE_URL}/health`, { cache: 'no-store' })
        if (!res.ok) throw new Error(String(res.status))
        const ms = Math.round(performance.now() - started)
        setSamples((prev) => [...prev, { id: i, ms }])
      } catch {
        setFailures((f) => f + 1)
      }
    }
    setRunning(false)
  }

  const durations = samples.map((s) => s.ms)
  const sorted = [...durations].sort((a, b) => a - b)
  const max = Math.max(1, ...durations)

  return (
    <section aria-labelledby="probe-heading" className="panel">
      <div className="panel-header">
        <h2 id="probe-heading" className="text-lg">Live latency probe</h2>
        <button type="button" onClick={probe} disabled={running} className="btn-secondary btn-sm">
          {running ? 'Probing…' : 'Send 10 × GET /health'}
        </button>
      </div>
      <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-[auto_1fr] md:items-end">
        <dl className="grid grid-cols-4 gap-4">
          {[
            ['p50', percentile(sorted, 50)],
            ['p95', percentile(sorted, 95)],
            ['max', sorted.at(-1) ?? 0],
            ['errors', failures],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="eyebrow">{label}</dt>
              <dd className="num mt-1 text-xl">
                {samples.length || failures ? value : '—'}
                {label !== 'errors' && samples.length > 0 && <span className="text-xs text-fg-muted"> ms</span>}
              </dd>
            </div>
          ))}
        </dl>
        <div className="flex h-16 items-end gap-1" aria-hidden="true">
          {samples.map((sample) => (
            <div key={sample.id} className="flex-1 rounded-t-sm bg-accent/70" style={{ height: `${Math.max(6, (sample.ms / max) * 100)}%` }} title={`${sample.ms} ms`} />
          ))}
        </div>
      </div>
      <p className="border-t border-line px-4 py-2 font-mono text-[11px] text-fg-muted">
        {API_CONFIG.BASE_URL}/health · measured in your browser, includes network round-trip
      </p>
    </section>
  )
}

export default function QualityPage() {
  const [snapshot, setSnapshot] = useState<QualitySnapshot | null>(null)
  const [runs, setRuns] = useState<WorkflowRun[] | null>(null)
  const [runsError, setRunsError] = useState<string | null>(null)

  useEffect(() => {
    fetch('/quality.json')
      .then((r) => r.json())
      .then(setSnapshot)
      .catch(() => setSnapshot(null))
    fetchLatestRuns()
      .then(setRuns)
      .catch((e: unknown) => setRunsError(e instanceof Error ? e.message : 'unavailable'))
  }, [])

  const maxLayer = Math.max(1, ...(snapshot?.layers.map((l) => l.count) ?? [1]))
  const runByFile = new Map((runs ?? []).map((r) => [r.path.split('/').pop() ?? r.path, r]))

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main id="main" className="flex-1">
        <div className="container-wide space-y-6 py-8">
          <section>
            <p className="eyebrow">§ Quality</p>
            <h1 className="mt-1 text-3xl md:text-4xl">How this API is tested</h1>
            <p className="mt-2 max-w-2xl text-sm text-fg-secondary">
              Test inventory is a snapshot collected with <code className="font-mono text-[13px]">pytest --collect-only</code>{' '}
              by <a className="link" href={repoUrl('scripts/collect_quality.py')} target="_blank" rel="noopener noreferrer">scripts/collect_quality.py</a>
              {snapshot && (
                <>
                  {' '}at <span className="font-mono text-[13px]">{snapshot.commit}</span> ({snapshot.generatedAt.slice(0, 10)})
                </>
              )}
              . CI status and latency below are live.
            </p>
          </section>

          {snapshot && (
            <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {[
                ['Automated tests', snapshot.totalTests.toLocaleString()],
                ['Test layers', String(snapshot.layers.length)],
                ['CI workflows', String(snapshot.workflows.length)],
                ['AI-generated E2E specs', String(snapshot.e2eSpecs.filter((s) => s.aiGenerated).length)],
              ].map(([label, value]) => (
                <div key={label} className="panel px-4 py-3">
                  <dt className="eyebrow">{label}</dt>
                  <dd className="num mt-1 text-2xl">{value}</dd>
                </div>
              ))}
            </dl>
          )}

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <section aria-labelledby="layers-heading" className="panel">
              <div className="panel-header">
                <h2 id="layers-heading" className="text-lg">Test layers</h2>
                <span className="eyebrow">collected cases</span>
              </div>
              {snapshot ? (
                <table className="data-table">
                  <caption className="sr-only">Automated tests per layer</caption>
                  <thead>
                    <tr>
                      <th scope="col">Layer</th>
                      <th scope="col" className="w-2/5"><span className="sr-only">Share</span></th>
                      <th scope="col" className="text-right">Tests</th>
                    </tr>
                  </thead>
                  <tbody>
                    {snapshot.layers.map((layer) => (
                      <tr key={layer.key}>
                        <td>
                          <a href={repoUrl(layer.path, 'tree')} target="_blank" rel="noopener noreferrer" className="font-medium hover:underline">
                            {layer.label}
                          </a>
                          <span className="ml-2 font-mono text-[11px] text-fg-muted">{layer.runner}</span>
                          <div className="mt-0.5 text-xs text-fg-secondary">{layer.description}</div>
                        </td>
                        <td className="align-middle">
                          <div className="h-2 rounded-sm bg-sunken">
                            <div
                              className="h-2 rounded-sm bg-ink"
                              style={{ width: `${Math.max(2, (Math.log10(layer.count + 1) / Math.log10(maxLayer + 1)) * 100)}%` }}
                            />
                          </div>
                        </td>
                        <td className="num text-right">{layer.count.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="px-4 py-8 text-sm text-fg-muted">Loading snapshot…</p>
              )}
              <p className="border-t border-line px-4 py-2 text-[11px] text-fg-muted">Bar length is log-scaled so small layers stay visible.</p>
            </section>

            <section aria-labelledby="ci-heading" className="panel">
              <div className="panel-header">
                <h2 id="ci-heading" className="text-lg">CI on main</h2>
                <span className="eyebrow">live · GitHub Actions</span>
              </div>
              <table className="data-table">
                <caption className="sr-only">Latest run of each workflow on the main branch</caption>
                <thead>
                  <tr>
                    <th scope="col">Workflow</th>
                    <th scope="col">Status</th>
                    <th scope="col" className="text-right">Last run</th>
                  </tr>
                </thead>
                <tbody>
                  {(snapshot?.workflows ?? []).map((wf) => {
                    const run = runByFile.get(wf.file)
                    return (
                      <tr key={wf.file}>
                        <td>
                          <div>{wf.name}</div>
                          <a href={repoUrl(`.github/workflows/${wf.file}`)} target="_blank" rel="noopener noreferrer" className="font-mono text-[11px] text-fg-muted hover:underline">
                            {wf.file}
                          </a>
                        </td>
                        <td>
                          {run ? (
                            <a href={run.html_url} target="_blank" rel="noopener noreferrer" className={TONE_BADGE[runTone(run)]}>
                              <span className="dot" aria-hidden="true" /> {runLabel(run)}
                            </a>
                          ) : (
                            <span className="badge-neutral">{emptyRunStatus(runsError, runs)}</span>
                          )}
                        </td>
                        <td className="num whitespace-nowrap text-right text-xs text-fg-secondary">
                          {run ? (
                            <>
                              {timeAgo(run.updated_at)} · <span className="text-fg-muted">{run.head_sha.slice(0, 7)}</span>
                            </>
                          ) : (
                            '—'
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {runsError && <p className="border-t border-line px-4 py-2 text-xs text-fg-muted">GitHub API: {runsError} (unauthenticated rate limit is 60 requests/hour).</p>}
            </section>
          </div>

          <LatencyProbe />

          {snapshot && (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
              <section aria-labelledby="e2e-heading" className="panel xl:col-span-2">
                <div className="panel-header">
                  <h2 id="e2e-heading" className="text-lg">E2E specs</h2>
                  <span className="eyebrow">cypress</span>
                </div>
                <div className="p-4">
                  <ol className="mb-4 grid grid-cols-1 gap-2 text-sm sm:grid-cols-4">
                    {['PR changes web/src', 'Generator writes pr-N.cy.ts from the diff', 'Spec runs against the PR', 'Committed on pass, joins nightly suite'].map((step, i) => (
                      <li key={step} className="rounded-md border border-line bg-surface px-3 py-2">
                        <span className="font-mono text-[11px] text-fg-muted">{String(i + 1).padStart(2, '0')}</span>
                        <div className="mt-0.5">{step}</div>
                      </li>
                    ))}
                  </ol>
                  <ul className="divide-y divide-line">
                    {snapshot.e2eSpecs.map((spec) => (
                      <li key={spec.path} className="flex items-center justify-between gap-3 py-2">
                        <a href={repoUrl(spec.path)} target="_blank" rel="noopener noreferrer" className="truncate font-mono text-[13px] hover:underline">
                          {spec.path.replace('web/cypress/e2e/', '')}
                        </a>
                        <span className="flex shrink-0 items-center gap-2">
                          {spec.aiGenerated && <span className="badge-accent">ai-generated</span>}
                          <span className="num text-xs text-fg-secondary">{spec.tests} tests</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-xs text-fg-muted">
                    Generator: <a className="link" href={repoUrl('web/scripts/ai-test-generator.ts')} target="_blank" rel="noopener noreferrer">web/scripts/ai-test-generator.ts</a>
                    {' · '}workflow: <a className="link" href={repoUrl('.github/workflows/pr-e2e-auto.yml')} target="_blank" rel="noopener noreferrer">pr-e2e-auto.yml</a>
                  </p>
                </div>
              </section>

              <section aria-labelledby="contracts-heading" className="panel">
                <div className="panel-header">
                  <h2 id="contracts-heading" className="text-lg">Contracts & load</h2>
                </div>
                <div className="space-y-4 p-4 text-sm">
                  <div>
                    <h3 className="eyebrow mb-1.5 font-mono">Pact files</h3>
                    {snapshot.pactFiles.map((p) => (
                      <a key={p} href={repoUrl(p)} target="_blank" rel="noopener noreferrer" className="block truncate font-mono text-[12px] hover:underline">
                        {p.split('/').pop()}
                      </a>
                    ))}
                  </div>
                  <div>
                    <h3 className="eyebrow mb-1.5 font-mono">k6 scripts</h3>
                    {snapshot.k6Scripts.map((p) => (
                      <a key={p} href={repoUrl(p)} target="_blank" rel="noopener noreferrer" className="block font-mono text-[12px] hover:underline">
                        {p.split('/').pop()}
                      </a>
                    ))}
                  </div>
                  <div>
                    <h3 className="eyebrow mb-1.5 font-mono">Spec drift guard</h3>
                    <p className="text-fg-secondary">
                      <a className="link font-mono text-[12px]" href={repoUrl('tests/contracts/test_openapi_drift.py')} target="_blank" rel="noopener noreferrer">
                        test_openapi_drift.py
                      </a>{' '}
                      fails CI if the published OpenAPI paths and the Worker&apos;s routes diverge.
                    </p>
                  </div>
                </div>
              </section>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  )
}
