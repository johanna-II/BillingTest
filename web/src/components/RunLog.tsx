/**
 * Run Log — persisted history of calculations as a table (replaces the floating drawer).
 */

'use client'

import React, { useMemo, useState } from 'react'
import { format } from 'date-fns'
import { useHistoryStore } from '@/stores/historyStore'
import { formatKRW } from './StatementDisplay'

interface RunLogProps {
  readonly onLoadEntry: (entryId: string) => void
  readonly selectedIds: ReadonlyArray<string>
  readonly onToggleSelect: (entryId: string) => void
}

const MAX_COMPARE = 4

const RunLog: React.FC<RunLogProps> = ({ onLoadEntry, selectedIds, onToggleSelect }) => {
  const { history, deleteEntry, clearHistory } = useHistoryStore()
  const [searchTerm, setSearchTerm] = useState('')

  const filtered = useMemo(() => {
    const term = searchTerm.trim().toLowerCase()
    if (!term) return history
    return history.filter(
      (entry) =>
        entry.input.uuid.toLowerCase().includes(term) ||
        entry.input.billingGroupId.toLowerCase().includes(term) ||
        entry.notes?.toLowerCase().includes(term)
    )
  }, [history, searchTerm])

  return (
    <section aria-labelledby="runlog-heading" className="panel">
      <div className="panel-header flex-wrap">
        <h2 id="runlog-heading" className="flex items-baseline gap-2 text-lg">
          <span>Run log</span>
          <span className="font-mono text-[11px] text-fg-muted">{history.length} / 50 · localStorage</span>
        </h2>
        <div className="flex items-center gap-2">
          <label htmlFor="runlog-search" className="sr-only">Filter runs by UUID or billing group</label>
          <input
            id="runlog-search"
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter by uuid / group"
            className="field field-mono h-8 w-48 text-xs"
          />
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (confirm('Clear the whole run log?')) clearHistory()
              }}
              className="btn-danger-ghost"
            >
              Clear all
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="px-4 py-8 text-center text-sm text-fg-muted">
          {history.length === 0 ? 'No runs yet. Each calculation is recorded here automatically.' : 'No matching runs.'}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="data-table">
            <caption className="sr-only">Previous calculation runs</caption>
            <thead>
              <tr>
                <th scope="col" className="w-10"><span className="sr-only">Compare</span></th>
                <th scope="col">#</th>
                <th scope="col">Time</th>
                <th scope="col">UUID</th>
                <th scope="col" className="hidden md:table-cell">Group</th>
                <th scope="col" className="text-right">Total</th>
                <th scope="col">Payment</th>
                <th scope="col" className="text-right"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((entry) => {
                const runNumber = history.length - history.indexOf(entry)
                const checked = selectedIds.includes(entry.id)
                const timestamp = typeof entry.timestamp === 'string' ? new Date(entry.timestamp) : entry.timestamp
                return (
                  <tr key={entry.id} className={checked ? 'bg-sunken' : ''}>
                    <td>
                      <input
                        type="checkbox"
                        className="h-5 w-5 accent-[var(--accent)] align-middle"
                        checked={checked}
                        disabled={!checked && (!entry.statement || selectedIds.length >= MAX_COMPARE)}
                        onChange={() => onToggleSelect(entry.id)}
                        aria-label={`Compare run ${runNumber}`}
                      />
                    </td>
                    <td className="num text-fg-muted">{runNumber}</td>
                    <td className="num whitespace-nowrap text-fg-secondary">{format(timestamp, 'MM-dd HH:mm:ss')}</td>
                    <td className="max-w-48 truncate font-mono text-[12px]">{entry.input.uuid}</td>
                    <td className="hidden font-mono text-[12px] text-fg-secondary md:table-cell">{entry.input.billingGroupId}</td>
                    <td className="num text-right">{entry.statement ? formatKRW(entry.statement.totalAmount) : '—'}</td>
                    <td>
                      {entry.payment ? (
                        <span className={entry.payment.status === 'SUCCESS' ? 'badge-success' : 'badge-danger'}>
                          {entry.payment.status}
                        </span>
                      ) : (
                        <span className="text-fg-muted">—</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-right">
                      <button type="button" onClick={() => onLoadEntry(entry.id)} className="btn-ghost btn-sm">
                        Load
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteEntry(entry.id)}
                        className="btn-danger-ghost w-8 px-0"
                        aria-label={`Delete run ${runNumber}`}
                      >
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M6 7h12M10 11v6m4-6v6M9 7l1-3h4l1 3m-9 0l1 13h10l1-13" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

export default React.memo(RunLog)
