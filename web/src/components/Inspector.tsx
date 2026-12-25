/**
 * Inspector — raw HTTP exchanges with the Worker: request, response, headers, timing.
 */

'use client'

import React, { useState } from 'react'
import { prettyJson, toCurl, useExchangeLog, type HttpExchange } from '@/lib/api/exchangeLog'
import { useBilling } from '@/contexts/BillingContext'
import { toCypressSpec } from '@/lib/billing/snippets'
import { getScenario } from '@/lib/billing/scenarios'
import CopyButton from './CopyButton'

function statusBadge(exchange: HttpExchange): string {
  if (exchange.error || exchange.status === undefined) return 'badge-danger'
  if (exchange.status >= 500) return 'badge-danger'
  if (exchange.status >= 400) return 'badge-warning'
  return 'badge-success'
}

function pathOf(url: string): string {
  try {
    return new URL(url).pathname
  } catch {
    return url
  }
}

function HeaderList({ headers }: Readonly<{ headers: Readonly<Record<string, string>> }>) {
  const entries = Object.entries(headers)
  if (entries.length === 0) return <p className="font-mono text-[12px] text-fg-muted">—</p>
  return (
    <dl className="space-y-0.5 font-mono text-[12px]">
      {entries.map(([name, value]) => (
        <div key={name} className="flex gap-2">
          <dt className="text-fg-muted">{name}:</dt>
          <dd className="break-all text-fg">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

const Inspector: React.FC = () => {
  const { exchanges, clear } = useExchangeLog()
  const { state } = useBilling()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = exchanges.find((e) => e.id === selectedId) ?? exchanges[0]

  if (!selected) {
    return (
      <div className="px-6 py-14 text-center">
        <p className="font-serif text-xl">Nothing on the wire yet.</p>
        <p className="mx-auto mt-2 max-w-sm text-sm text-fg-secondary">
          Every request this page sends to the Worker is captured here with its headers, body, status and timing.
        </p>
      </div>
    )
  }

  const scenario = getScenario(state.activeScenarioId)
  const specTitle = scenario ? `Scenario: ${scenario.title}` : 'Billing run'
  const cypressSpec = state.billingInput
    ? toCypressSpec(state.billingInput, state.calculatedStatement, specTitle)
    : ''

  return (
    <div className="grid min-h-[420px] grid-cols-1 lg:grid-cols-[200px_1fr]">
      <div className="border-b border-line lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-3 py-2">
          <span className="eyebrow">{exchanges.length} requests</span>
          <button type="button" onClick={clear} className="btn-ghost btn-sm h-6 px-2 text-[11px]">
            Clear
          </button>
        </div>
        <ul className="max-h-48 overflow-y-auto lg:max-h-[560px]" aria-label="Captured requests">
          {exchanges.map((exchange) => (
            <li key={exchange.id}>
              <button
                type="button"
                onClick={() => setSelectedId(exchange.id)}
                aria-current={exchange.id === selected.id || undefined}
                className={`flex w-full flex-col gap-1 border-l-2 px-3 py-2 text-left ${
                  exchange.id === selected.id ? 'border-l-fg bg-sunken' : 'border-l-transparent hover:bg-sunken'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className="font-mono text-[11px] font-semibold">{exchange.method}</span>
                  <span className={statusBadge(exchange)}>{exchange.status ?? 'ERR'}</span>
                  <span className="num ml-auto text-[11px] text-fg-muted">{exchange.durationMs} ms</span>
                </span>
                <span className="truncate font-mono text-[11px] text-fg-secondary">{pathOf(exchange.url)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="min-w-0 space-y-4 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm font-semibold">{selected.method}</span>
          <span className="min-w-0 flex-1 truncate font-mono text-[13px] text-fg-secondary" title={selected.url}>
            {selected.url}
          </span>
          <span className={statusBadge(selected)}>{selected.status ?? 'network error'}</span>
          <span className="num text-xs text-fg-muted">{selected.durationMs} ms</span>
        </div>

        <div className="flex flex-wrap gap-2">
          <CopyButton text={toCurl(selected)} label="Copy as cURL" />
          <CopyButton text={prettyJson(selected.responseBody)} label="Copy response" />
          {cypressSpec && <CopyButton text={cypressSpec} label="Copy as Cypress test" />}
        </div>

        {selected.error && (
          <p role="alert" className="rounded-md border border-danger/40 bg-danger-soft px-3 py-2 text-sm text-danger">
            {selected.error}
          </p>
        )}

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <div className="min-w-0">
            <h4 className="eyebrow mb-2 font-mono">Request</h4>
            <HeaderList headers={selected.requestHeaders} />
            {selected.requestBody && <pre className="code-block mt-2 max-h-80">{prettyJson(selected.requestBody)}</pre>}
          </div>
          <div className="min-w-0">
            <h4 className="eyebrow mb-2 font-mono">Response</h4>
            <HeaderList headers={selected.responseHeaders} />
            {selected.responseBody && <pre className="code-block mt-2 max-h-80">{prettyJson(selected.responseBody)}</pre>}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Inspector
