/**
 * Assertions — differential check of the live response.
 * Golden (hand-computed, presets only) vs Oracle (client-side rules) vs API (Worker).
 */

'use client'

import React, { useMemo } from 'react'
import { useBilling } from '@/contexts/BillingContext'
import { ASSERTED_FIELDS, computeExpected, lineAmount, type AssertedField } from '@/lib/billing/oracle'
import { getScenario } from '@/lib/billing/scenarios'

const FIELD_LABELS: Record<AssertedField, string> = {
  month: 'month',
  subtotal: 'subtotal',
  adjustmentTotal: 'adjustmentTotal',
  creditApplied: 'creditApplied',
  vat: 'vat',
  unpaidAmount: 'unpaidAmount',
  lateFee: 'lateFee',
  totalAmount: 'totalAmount',
}

const fmt = (value: number | string | undefined): string => {
  if (value === undefined) return '—'
  return typeof value === 'number' ? value.toLocaleString('ko-KR') : value
}

function Verdict({ pass }: Readonly<{ pass: boolean }>) {
  return pass ? <span className="badge-success">pass</span> : <span className="badge-danger">fail</span>
}

const AssertionsPanel: React.FC = () => {
  const { state } = useBilling()
  const statement = state.calculatedStatement
  const input = state.billingInput
  const scenario = getScenario(state.activeScenarioId)

  const rows = useMemo(() => {
    if (!statement || !input) return []
    const oracle = computeExpected(input)
    return ASSERTED_FIELDS.map((field) => {
      const golden = scenario?.expected[field]
      const expected = oracle[field] as number | string
      const actual = statement[field] as number | string | undefined
      const oraclePass = expected === actual
      const goldenPass = golden === undefined ? null : golden === actual && golden === expected
      return { field, golden, expected, actual, pass: oraclePass && goldenPass !== false }
    })
  }, [statement, input, scenario])

  const lineRows = useMemo(() => {
    if (!statement || !input) return []
    return input.usage.map((u, i) => {
      const expected = lineAmount(u.counterName, u.counterVolume)
      const actual = statement.lineItems[i]?.amount
      return { key: u.id, label: `line ${i} · ${u.counterName}`, expected, actual, pass: expected === actual }
    })
  }, [statement, input])

  if (!statement || !input) {
    return (
      <div className="px-6 py-14 text-center">
        <p className="font-serif text-xl">No assertions yet.</p>
        <p className="mx-auto mt-2 max-w-md text-sm text-fg-secondary">
          After a run, every field of the response is checked against an independent oracle that re-implements the
          billing rules in the browser. Scenario presets add a third, hand-computed golden column.
        </p>
      </div>
    )
  }

  const all = [...rows, ...lineRows]
  const passed = all.filter((r) => r.pass).length
  const allPass = passed === all.length

  return (
    <div className="space-y-4 p-4">
      <output
        className={`flex flex-wrap items-center gap-3 rounded-md border px-3 py-2.5 ${
          allPass ? 'border-success/40 bg-success-soft' : 'border-danger/40 bg-danger-soft'
        }`}
      >
        <span className={`num text-lg font-semibold ${allPass ? 'text-success' : 'text-danger'}`}>
          {passed}/{all.length}
        </span>
        <span className="text-sm text-fg">
          assertions passed
          {scenario ? (
            <> for <span className="font-mono text-[13px]">{scenario.id}</span></>
          ) : (
            <span className="text-fg-secondary"> · oracle only (custom input)</span>
          )}
        </span>
      </output>

      {scenario && (
        <p className="text-sm text-fg-secondary">
          <span className="font-medium text-fg">Rule under test:</span> {scenario.rule}
          <br />
          <span className="num text-xs text-fg-muted">{scenario.derivation}</span>
        </p>
      )}

      <div className="overflow-x-auto rounded-md border border-line">
        <table className="data-table">
          <caption className="sr-only">Expected versus actual statement fields</caption>
          <thead>
            <tr>
              <th scope="col">Field</th>
              {scenario && <th scope="col" className="text-right">Golden</th>}
              <th scope="col" className="text-right">Oracle</th>
              <th scope="col" className="text-right">API</th>
              <th scope="col" className="text-right">Result</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.field} className={row.pass ? '' : 'bg-danger-soft'}>
                <td className="font-mono text-[12px]">{FIELD_LABELS[row.field]}</td>
                {scenario && <td className="num text-right text-fg-secondary">{fmt(row.golden)}</td>}
                <td className="num text-right text-fg-secondary">{fmt(row.expected)}</td>
                <td className="num text-right">{fmt(row.actual)}</td>
                <td className="text-right"><Verdict pass={row.pass} /></td>
              </tr>
            ))}
            {lineRows.map((row) => (
              <tr key={row.key} className={row.pass ? '' : 'bg-danger-soft'}>
                <td className="font-mono text-[12px] text-fg-secondary">{row.label}</td>
                {scenario && <td className="num text-right text-fg-muted">—</td>}
                <td className="num text-right text-fg-secondary">{fmt(row.expected)}</td>
                <td className="num text-right">{fmt(row.actual)}</td>
                <td className="text-right"><Verdict pass={row.pass} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default AssertionsPanel
