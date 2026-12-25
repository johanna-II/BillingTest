/**
 * Billing Input Form Component
 * Collects all billing parameters from user
 */

'use client'

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { useBilling } from '@/contexts/BillingContext'
import { calculateBilling } from '@/lib/api/billing-api'
import { ErrorCode } from '@/types/billing'
import type { BillingInput, UsageInput, CreditInput, AdjustmentInput } from '@/types/billing'
import { BILLING_FORM_DEFAULTS } from '@/constants/forms'
import { buildRunUrl, inputFingerprint } from '@/lib/billing/runLink'
import { getScenario } from '@/lib/billing/scenarios'
import UsageInputSection from './sections/UsageInputSection'
import CreditInputSection from './sections/CreditInputSection'
import AdjustmentInputSection from './sections/AdjustmentInputSection'
import BasicInfoSection from './sections/BasicInfoSection'

// ============================================================================
// Component
// ============================================================================

interface BillingInputFormProps {
  /** Called whenever the form diverges from (or returns to) the last calculated input. */
  onStaleChange?: (stale: boolean) => void
}

const BillingInputForm: React.FC<BillingInputFormProps> = ({ onStaleChange }) => {
  const { state, actions } = useBilling()

  // Basic info
  // Note: targetDate always defaults to current date (not from BILLING_FORM_DEFAULTS)
  // This ensures billing calculations are for the current period by default
  const [targetDate, setTargetDate] = useState<Date>(new Date())
  const [uuid, setUuid] = useState(BILLING_FORM_DEFAULTS.UUID)
  const [billingGroupId, setBillingGroupId] = useState(BILLING_FORM_DEFAULTS.BILLING_GROUP_ID)
  const [unpaidAmount, setUnpaidAmount] = useState(BILLING_FORM_DEFAULTS.UNPAID_AMOUNT)
  const [isOverdue, setIsOverdue] = useState(BILLING_FORM_DEFAULTS.IS_OVERDUE)

  // Usage, Credits, Adjustments
  const [usage, setUsage] = useState<UsageInput[]>([])
  const [credits, setCredits] = useState<CreditInput[]>([])
  const [adjustments, setAdjustments] = useState<AdjustmentInput[]>([])
  const [copied, setCopied] = useState(false)

  // Track the last synced billingInput to detect external changes (e.g., history loads)
  const lastSyncedInputRef = useRef<BillingInput | null>(null)

  // Sync form state with BillingContext when a history entry or preset is loaded
  // Uses ref to prevent infinite loops - only updates when billingInput reference changes
  // This pattern is intentional for syncing external state (history load) into form
  useEffect(() => {
    const billingInput = state.billingInput

    // Only update if billingInput reference has changed (external update from history)
    if (billingInput && billingInput !== lastSyncedInputRef.current) {
      lastSyncedInputRef.current = billingInput

      // Update form state to match loaded history entry
      // Note: Data comes from trusted sources (BillingContext/HistoryStore)
      // Type assertions are safe because data is validated before entering context
      setTargetDate(billingInput.targetDate) // Already a Date object
      setUuid(billingInput.uuid ?? BILLING_FORM_DEFAULTS.UUID)
      setBillingGroupId(billingInput.billingGroupId ?? BILLING_FORM_DEFAULTS.BILLING_GROUP_ID)
      setUsage(billingInput.usage as UsageInput[])
      setCredits(billingInput.credits as CreditInput[])
      setAdjustments(billingInput.adjustments as AdjustmentInput[])
      setUnpaidAmount(billingInput.unpaidAmount ?? BILLING_FORM_DEFAULTS.UNPAID_AMOUNT)
      setIsOverdue(billingInput.isOverdue ?? BILLING_FORM_DEFAULTS.IS_OVERDUE)
    }
  }, [state.billingInput])

  const draft: BillingInput = useMemo(
    () => ({ targetDate, uuid, billingGroupId, usage, credits, adjustments, unpaidAmount, isOverdue }),
    [targetDate, uuid, billingGroupId, usage, credits, adjustments, unpaidAmount, isOverdue]
  )

  const stale = useMemo(
    () =>
      state.calculatedStatement !== null &&
      state.billingInput !== null &&
      inputFingerprint(draft) !== inputFingerprint(state.billingInput),
    [draft, state.billingInput, state.calculatedStatement]
  )

  useEffect(() => {
    onStaleChange?.(stale)
  }, [stale, onStaleChange])

  const invalidFields = useMemo(() => {
    if (state.error?.code !== ErrorCode.VALIDATION_ERROR) return []
    return [!uuid && 'uuid', !billingGroupId && 'billingGroupId', usage.length === 0 && 'usage'].filter(
      Boolean
    ) as string[]
  }, [state.error, uuid, billingGroupId, usage.length])

  const handleCalculate = useCallback(async (): Promise<void> => {
    // Validation
    if (!uuid || !billingGroupId) {
      actions.setError({
        code: ErrorCode.VALIDATION_ERROR,
        message: 'UUID and Billing Group ID are required',
      })
      return
    }

    if (usage.length === 0) {
      actions.setError({
        code: ErrorCode.VALIDATION_ERROR,
        message: 'At least one usage entry is required',
      })
      return
    }

    actions.setError(null)

    try {
      const scenario = getScenario(state.activeScenarioId)
      const stillScenario = scenario && inputFingerprint(scenario.build()) === inputFingerprint(draft)
      lastSyncedInputRef.current = draft
      // Clear the previous statement/payment so history never pairs this input with an old result
      actions.loadInput(draft, stillScenario ? scenario.id : null)
      actions.setCalculating(true)

      // Calculate billing via API
      const statement = await calculateBilling(draft)

      actions.setCalculatedStatement(statement)
      actions.setCalculating(false)
    } catch (err) {
      actions.setCalculating(false)
      actions.setError({
        code: ErrorCode.CALCULATION_ERROR,
        message: err instanceof Error ? err.message : 'Failed to calculate billing',
      })
    }
  }, [actions, billingGroupId, draft, usage.length, uuid, state.activeScenarioId])

  const copyRunLink = useCallback(async () => {
    await navigator.clipboard.writeText(buildRunUrl(draft))
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }, [draft])

  // Keyboard shortcut (Ctrl/⌘+Enter) and command-palette events
  const calculateRef = useRef(handleCalculate)
  const copyRef = useRef(copyRunLink)
  useEffect(() => {
    calculateRef.current = handleCalculate
    copyRef.current = copyRunLink
  }, [handleCalculate, copyRunLink])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault()
        void calculateRef.current()
      }
    }
    const onCalculate = () => void calculateRef.current()
    const onCopy = () => void copyRef.current()
    window.addEventListener('keydown', onKey)
    window.addEventListener('billing:calculate', onCalculate)
    window.addEventListener('billing:copy-run-link', onCopy)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('billing:calculate', onCalculate)
      window.removeEventListener('billing:copy-run-link', onCopy)
    }
  }, [])

  let blockedReason: string | null = null
  if (!uuid || !billingGroupId) {
    blockedReason = 'UUID and billing group are required'
  } else if (usage.length === 0) {
    blockedReason = 'Needs at least one usage entry'
  }

  let hintNode: React.ReactNode = null
  if (stale) {
    hintNode = <span className="badge-warning">inputs changed · re-run</span>
  } else if (blockedReason) {
    hintNode = <span className="text-fg-muted">{blockedReason}</span>
  }

  return (
    <div className="panel">
      <div className="panel-header">
        <h2 className="text-lg">Billing Parameters</h2>
        <span className="eyebrow">request body</span>
      </div>

      <div className="space-y-6 p-4 md:p-5">
        {state.error && (
          <div
            id="form-error"
            role="alert"
            className="rounded-md border border-danger/40 bg-danger-soft px-3 py-2.5 text-sm text-danger"
          >
            <span className="mr-2 font-mono text-[11px] uppercase">{state.error.code}</span>
            {state.error.message}
          </div>
        )}

        <BasicInfoSection
          targetDate={targetDate}
          setTargetDate={setTargetDate}
          uuid={uuid}
          setUuid={setUuid}
          billingGroupId={billingGroupId}
          setBillingGroupId={setBillingGroupId}
          unpaidAmount={unpaidAmount}
          setUnpaidAmount={setUnpaidAmount}
          isOverdue={isOverdue}
          setIsOverdue={setIsOverdue}
          invalidFields={invalidFields}
        />

        <UsageInputSection usage={usage} setUsage={setUsage} invalid={invalidFields.includes('usage')} />

        <CreditInputSection credits={credits} setCredits={setCredits} />

        <AdjustmentInputSection adjustments={adjustments} setAdjustments={setAdjustments} />
      </div>

      <div className="sticky bottom-0 flex flex-wrap items-center gap-3 rounded-b-md border-t border-line bg-raised/95 px-4 py-3 backdrop-blur md:px-5">
        <button
          type="button"
          data-testid="calculate-billing-btn"
          onClick={handleCalculate}
          disabled={state.isCalculating}
          aria-describedby={blockedReason ? 'calculate-hint' : undefined}
          className="btn-primary"
        >
          {state.isCalculating ? (
            <>
              <span className="spinner" aria-hidden="true" />
              <span>Calculating...</span>
            </>
          ) : (
            <>
              <span>Calculate Billing</span>
              <span className="kbd border-current/30 text-current opacity-70">Ctrl ↵</span>
            </>
          )}
        </button>
        <button type="button" onClick={copyRunLink} className="btn-ghost btn-sm" title="Encodes the full input into a shareable URL">
          {copied ? 'Link copied' : 'Copy run link'}
        </button>
        <p id="calculate-hint" className="ml-auto text-xs" aria-live="polite">
          {hintNode}
        </p>
      </div>
    </div>
  )
}

export default React.memo(BillingInputForm)
