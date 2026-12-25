/**
 * Playground — input, statement, inspector and assertions on one screen.
 */

'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import BillingInputForm from '@/components/BillingInputForm'
import StatementDisplay from '@/components/StatementDisplay'
import PaymentSection from '@/components/PaymentSection'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import ScenarioBar from '@/components/ScenarioBar'
import Inspector from '@/components/Inspector'
import AssertionsPanel from '@/components/AssertionsPanel'
import ComparisonView from '@/components/ComparisonView'
import RunLog from '@/components/RunLog'
import CiStatusChip from '@/components/CiStatusChip'
import { useBilling } from '@/contexts/BillingContext'
import { useHistoryStore } from '@/stores/historyStore'
import { useExchangeLog } from '@/lib/api/exchangeLog'
import { getScenario, SCENARIOS } from '@/lib/billing/scenarios'
import { decodeRun } from '@/lib/billing/runLink'
import { assertStatement, computeExpected, oracleExpectations } from '@/lib/billing/oracle'

type Tab = 'statement' | 'inspector' | 'assertions' | 'compare'

export default function HomePage() {
  const { state, actions } = useBilling()
  const { history, getEntry, addEntry, updateEntry } = useHistoryStore()
  const exchangeCount = useExchangeLog((s) => s.exchanges.length)
  const [tab, setTab] = useState<Tab>('statement')
  const [stale, setStale] = useState(false)
  const [compareIds, setCompareIds] = useState<string[]>([])

  // Track last saved entry to prevent duplicates and enable payment updates
  const lastSavedRef = React.useRef<string | undefined>(undefined)
  const savedEntryIdRef = React.useRef<string | undefined>(undefined)

  const loadScenario = useCallback(
    (scenarioId: string) => {
      const scenario = getScenario(scenarioId)
      if (!scenario) return
      lastSavedRef.current = undefined
      savedEntryIdRef.current = undefined
      actions.loadInput(scenario.build(), scenario.id)
      setTab('statement')
    },
    [actions]
  )

  // Deep links: /?scenario=<id> loads a preset, /?run=<encoded> restores an exact input
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const scenarioId = params.get('scenario')
    const run = params.get('run')
    if (scenarioId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from the URL on mount
      loadScenario(scenarioId)
    } else if (run) {
      const input = decodeRun(run)
      if (input) actions.loadInput(input, null)
    }
  }, [actions, loadScenario])

  useEffect(() => {
    const onLoad = (e: Event) => loadScenario((e as CustomEvent<string>).detail)
    window.addEventListener('billing:load-scenario', onLoad)
    return () => window.removeEventListener('billing:load-scenario', onLoad)
  }, [loadScenario])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (state.isCalculating && tab === 'compare') setTab('statement')
  }, [state.isCalculating, tab])

  const resultsRef = React.useRef<HTMLDivElement>(null)
  const statementId = state.calculatedStatement?.statementId
  useEffect(() => {
    const panel = resultsRef.current
    if (!statementId || !panel) return
    const top = panel.getBoundingClientRect().top
    const headerHeight = document.querySelector('header')?.getBoundingClientRect().height ?? 0
    if (top < headerHeight || top > window.innerHeight * 0.6) {
      panel.scrollIntoView({ block: 'start' })
    }
  }, [statementId])

  const handleLoadHistoryEntry = (entryId: string): void => {
    const entry = getEntry(entryId)
    if (entry) {
      // Track the loaded entry ID for updates
      savedEntryIdRef.current = entryId

      // Only set lastSavedRef if entry has a statement
      // This prevents key mismatch when calculating billing for entries without statements
      if (entry.statement) {
        const entryKey = `${entry.input.uuid}-${entry.input.billingGroupId}-${entry.input.targetDate.toISOString()}-${entry.statement.statementId}`
        lastSavedRef.current = entryKey
      } else {
        // Clear lastSavedRef - calculation will update the loaded entry via savedEntryIdRef
        lastSavedRef.current = undefined
      }

      // Restore billing input, statement and payment together
      actions.loadInput(entry.input, null)
      if (entry.statement) {
        actions.setCalculatedStatement(entry.statement)
        actions.setPaymentResult(entry.payment ?? null)
      }
      setTab('statement')
    }
  }

  // Save to history when calculation completes
  // Updates existing entry when payment completes
  React.useEffect(() => {
    if (!state.billingInput || !state.calculatedStatement) {
      return
    }

    // Create unique key for deduplication based on key fields
    const entryKey = `${state.billingInput.uuid}-${state.billingInput.billingGroupId}-${state.billingInput.targetDate.toISOString()}-${state.calculatedStatement.statementId || 'none'}`

    // Check if this is the same calculation (same dedup key)
    if (lastSavedRef.current === entryKey) {
      // Same key - update existing entry with latest data
      // This handles both recalculations (updated input/statement) and payments
      if (savedEntryIdRef.current) {
        updateEntry(savedEntryIdRef.current, {
          input: state.billingInput,
          statement: state.calculatedStatement,
          payment: state.paymentResult,
        })
      }
      return
    }

    // Check if we have a loaded entry to update (e.g., loaded entry without statement, now calculated)
    if (savedEntryIdRef.current && !lastSavedRef.current) {
      // Update the loaded entry with the new calculation
      updateEntry(savedEntryIdRef.current, {
        input: state.billingInput,
        statement: state.calculatedStatement,
        payment: state.paymentResult,
      })
      // Set the ref to prevent duplicate saves on subsequent updates
      lastSavedRef.current = entryKey
      return
    }

    // New calculation - save to history
    lastSavedRef.current = entryKey
    const entryId = addEntry({
      input: state.billingInput,
      statement: state.calculatedStatement,
      payment: state.paymentResult,
    })

    // Track the ID of the newly created entry for potential payment updates
    savedEntryIdRef.current = entryId
  }, [state.billingInput, state.calculatedStatement, state.paymentResult, addEntry, updateEntry])

  const assertionSummary = useMemo(() => {
    const statement = state.calculatedStatement
    if (!statement || !state.billingInput) return null
    const checks = assertStatement(oracleExpectations(computeExpected(state.billingInput)), statement)
    const golden = getScenario(state.activeScenarioId)?.expected
    if (golden) checks.push(...assertStatement(golden, statement))
    return checks.every((c) => c.pass) ? 'pass' : 'fail'
  }, [state.calculatedStatement, state.billingInput, state.activeScenarioId])

  const compareEntries = useMemo(
    () => compareIds.map((id) => history.find((e) => e.id === id)).filter((e) => e !== undefined),
    [compareIds, history]
  )

  const toggleCompare = (entryId: string) => {
    const adding = !compareIds.includes(entryId)
    const next = adding ? [...compareIds, entryId] : compareIds.filter((id) => id !== entryId)
    setCompareIds(next)
    if (adding && next.length >= 2) setTab('compare')
  }

  const tabs: ReadonlyArray<{ id: Tab; label: string; meta?: React.ReactNode }> = [
    { id: 'statement', label: 'Statement', meta: stale ? <span className="badge-warning">stale</span> : undefined },
    { id: 'inspector', label: 'Inspector', meta: exchangeCount > 0 ? <span className="num text-[11px] text-fg-muted">{exchangeCount}</span> : undefined },
    {
      id: 'assertions',
      label: 'Assertions',
      meta: assertionSummary ? <span className={assertionSummary === 'pass' ? 'badge-success' : 'badge-danger'}>{assertionSummary}</span> : undefined,
    },
    { id: 'compare', label: 'Compare', meta: compareIds.length > 0 ? <span className="num text-[11px] text-fg-muted">{compareIds.length}</span> : undefined },
  ]

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main id="main" className="flex-1">
        <div className="container-wide space-y-4 py-6">
          <section className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="eyebrow">§ Playground</p>
              <h1 className="mt-1 text-3xl md:text-4xl">Billing API Test Bench</h1>
              <p className="mt-2 max-w-2xl text-sm text-fg-secondary">
                Every run hits the live Cloudflare Worker, is checked field by field against an independent oracle, and
                is captured on the wire. Load an edge case, break the payment path, copy the run as a test.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <CiStatusChip />
              <span className="badge-neutral">{SCENARIOS.length} presets</span>
              <span className="badge-neutral">hono · workers</span>
            </div>
          </section>

          <ScenarioBar activeId={state.activeScenarioId} onLoad={loadScenario} />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <BillingInputForm onStaleChange={setStale} />
            </div>

            <div className="lg:col-span-7">
              <div ref={resultsRef} className="panel scroll-mt-18 lg:sticky lg:top-18">
                <div role="tablist" aria-label="Result views" className="flex overflow-x-auto border-b border-line px-2">
                  {tabs.map((t) => (
                    <button
                      key={t.id}
                      id={`tab-${t.id}`}
                      type="button"
                      role="tab"
                      aria-selected={tab === t.id}
                      aria-controls={`panel-${t.id}`}
                      tabIndex={tab === t.id ? 0 : -1}
                      onClick={() => setTab(t.id)}
                      onKeyDown={(e) => {
                        const index = tabs.findIndex((x) => x.id === tab)
                        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                          e.preventDefault()
                          const next = tabs[(index + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]
                          setTab(next.id)
                          document.getElementById(`tab-${next.id}`)?.focus()
                        }
                      }}
                      className="tab"
                    >
                      {t.label}
                      {t.meta}
                    </button>
                  ))}
                </div>

                <div
                  id={`panel-${tab}`}
                  role="tabpanel"
                  aria-labelledby={`tab-${tab}`}
                  className="lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto"
                >
                  {tab === 'statement' && (
                    <>
                      <StatementDisplay stale={stale} />
                      <PaymentSection />
                    </>
                  )}
                  {tab === 'inspector' && <Inspector />}
                  {tab === 'assertions' && <AssertionsPanel />}
                  {tab === 'compare' && <ComparisonView entries={compareEntries} />}
                </div>
              </div>
            </div>
          </div>

          <RunLog onLoadEntry={handleLoadHistoryEntry} selectedIds={compareIds} onToggleSelect={toggleCompare} />
        </div>
      </main>

      <Footer />
    </div>
  )
}
