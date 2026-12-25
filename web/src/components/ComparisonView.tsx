/**
 * Comparison View — field-by-field diff of runs selected in the run log.
 */

'use client'

import React from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import type { HistoryEntry } from '@/stores/historyStore'
import type { BillingStatement } from '@/types/billing'
import { formatKRW } from './StatementDisplay'

interface ComparisonViewProps {
  readonly entries: ReadonlyArray<HistoryEntry>
}

const FIELDS: ReadonlyArray<{ key: keyof BillingStatement; label: string }> = [
  { key: 'subtotal', label: 'subtotal' },
  { key: 'adjustmentTotal', label: 'adjustmentTotal' },
  { key: 'creditApplied', label: 'creditApplied' },
  { key: 'vat', label: 'vat' },
  { key: 'unpaidAmount', label: 'unpaidAmount' },
  { key: 'lateFee', label: 'lateFee' },
  { key: 'totalAmount', label: 'totalAmount' },
]

const ComparisonView: React.FC<ComparisonViewProps> = ({ entries }) => {
  const comparable = entries.filter((e): e is HistoryEntry & { statement: BillingStatement } => e.statement !== null)

  if (comparable.length < 2) {
    return (
      <div className="px-6 py-14 text-center">
        <p className="font-serif text-xl">Pick two or more runs to compare.</p>
        <p className="mx-auto mt-2 max-w-sm text-sm text-fg-secondary">
          Tick the checkboxes in the run log below. Differences from the first selected run are highlighted.
        </p>
      </div>
    )
  }

  const base = comparable[0].statement
  const chartData = FIELDS.filter((f) => f.key !== 'unpaidAmount' && f.key !== 'lateFee').map((f) => {
    const row: Record<string, string | number> = { field: f.label }
    comparable.forEach((entry, i) => {
      row[`#${i + 1}`] = Math.abs(Number(entry.statement[f.key] ?? 0))
    })
    return row
  })
  const palette = ['var(--ink)', 'var(--accent)', 'var(--warning)', 'var(--success)']

  return (
    <div className="space-y-4 p-4">
      <div className="overflow-x-auto rounded-md border border-line">
        <table className="data-table">
          <caption className="sr-only">Selected runs compared field by field</caption>
          <thead>
            <tr>
              <th scope="col">Field</th>
              {comparable.map((entry, i) => (
                <th key={entry.id} scope="col" className="text-right">
                  #{i + 1} <span className="normal-case tracking-normal">{entry.input.uuid}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {FIELDS.map((f) => (
              <tr key={f.key}>
                <td className="font-mono text-[12px]">{f.label}</td>
                {comparable.map((entry, i) => {
                  const value = Number(entry.statement[f.key] ?? 0)
                  const differs = i > 0 && value !== Number(base[f.key] ?? 0)
                  return (
                    <td key={entry.id} className={`num text-right ${differs ? 'bg-warning-soft text-warning' : ''}`}>
                      {formatKRW(value)}
                    </td>
                  )
                })}
              </tr>
            ))}
            <tr>
              <td className="font-mono text-[12px] text-fg-secondary">usage / credits / adj.</td>
              {comparable.map((entry) => (
                <td key={entry.id} className="num text-right text-fg-secondary">
                  {entry.input.usage.length} / {entry.input.credits.length} / {entry.input.adjustments.length}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>

      <div className="h-64" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
            <CartesianGrid strokeDasharray="2 4" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="field" tick={{ fontSize: 11, fill: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }} tickLine={false} axisLine={{ stroke: 'var(--border)' }} />
            <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }} tickLine={false} axisLine={false} tickFormatter={(v: number) => `${Math.round(v / 1000)}K`} />
            <Tooltip
              formatter={(value) => (typeof value === 'number' ? formatKRW(value) : '')}
              contentStyle={{ background: 'var(--surface-raised)', border: '1px solid var(--border)', borderRadius: 4, fontFamily: 'var(--font-mono)', fontSize: 12 }}
              cursor={{ fill: 'var(--surface-sunken)' }}
            />
            <Legend wrapperStyle={{ fontSize: 11, fontFamily: 'var(--font-mono)' }} />
            {comparable.map((entry, i) => (
              <Bar key={entry.id} dataKey={`#${i + 1}`} fill={palette[i % palette.length]} radius={[2, 2, 0, 0]} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export default React.memo(ComparisonView)
