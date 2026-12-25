/**
 * Payment Section Component
 * Mock payment with fault injection (X-Mock-Scenario) to exercise failure paths.
 */

'use client'

import React, { useState } from 'react'
import { useCalculatedStatement, usePaymentResult, useBilling } from '@/contexts/BillingContext'
import { processPayment, type MockPaymentScenario } from '@/lib/api/billing-api'
import { formatKRW } from './StatementDisplay'

const SCENARIOS: ReadonlyArray<{ value: MockPaymentScenario; label: string; hint: string }> = [
  { value: 'success', label: 'Success', hint: '200 · status SUCCESS' },
  { value: 'declined', label: 'Declined', hint: '200 · status FAILED' },
  { value: 'server-error', label: '500', hint: 'upstream failure' },
  { value: 'slow', label: 'Slow', hint: '+3 s latency' },
]

const PaymentSection: React.FC = () => {
  const statement = useCalculatedStatement()
  const paymentResult = usePaymentResult()
  const { actions } = useBilling()
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [scenario, setScenario] = useState<MockPaymentScenario>('success')

  if (!statement) return null

  const handlePayment = async (): Promise<void> => {
    setError(null)
    setIsProcessing(true)

    try {
      const result = await processPayment(
        statement.uuid,
        statement.month,
        {
          amount: statement.totalAmount,
          paymentGroupId: statement.billingGroupId || `PG-${statement.uuid.slice(0, 8)}`,
        },
        scenario
      )
      actions.setPaymentResult(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment failed')
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <section aria-labelledby="payment-heading" className="border-t border-line px-4 py-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 id="payment-heading" className="flex items-baseline gap-2 text-base">
          <span className="font-mono text-[11px] text-fg-muted">§05</span>
          <span>Payment</span>
        </h3>
        <span className="eyebrow">POST /api/billing/payments/{statement.month}</span>
      </div>

      {paymentResult ? (
        <output className="block fade-in">
          <div
            className={`flex items-center gap-3 rounded-md border px-3 py-3 ${
              paymentResult.status === 'SUCCESS'
                ? 'border-success/40 bg-success-soft text-success'
                : 'border-danger/40 bg-danger-soft text-danger'
            }`}
          >
            <span className="font-mono text-lg" aria-hidden="true">{paymentResult.status === 'SUCCESS' ? '✓' : '✗'}</span>
            <div>
              <p className="font-medium">{paymentResult.status === 'SUCCESS' ? 'Payment Successful' : 'Payment Failed'}</p>
              {paymentResult.errorMessage && <p className="text-sm">{paymentResult.errorMessage}</p>}
            </div>
          </div>
          <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
            <div className="flex justify-between gap-3 border-b border-line py-1.5">
              <dt className="text-fg-secondary">Payment ID</dt>
              <dd className="font-mono text-[13px]">{paymentResult.paymentId}</dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-line py-1.5">
              <dt className="text-fg-secondary">Amount</dt>
              <dd className="num">{formatKRW(paymentResult.amount)}</dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-line py-1.5">
              <dt className="text-fg-secondary">Method</dt>
              <dd className="font-mono text-[13px]">{paymentResult.method}</dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-line py-1.5">
              <dt className="text-fg-secondary">Transaction</dt>
              <dd className="num text-[13px]">{new Date(paymentResult.transactionDate).toISOString().replace('T', ' ').slice(0, 19)}Z</dd>
            </div>
          </dl>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => actions.setPaymentResult(null)} className="btn-secondary btn-sm">
              Pay again with another scenario
            </button>
            <button type="button" onClick={() => actions.reset()} className="btn-ghost btn-sm">
              Start New Calculation
            </button>
          </div>
        </output>
      ) : (
        <>
          {error && (
            <div role="alert" className="mb-3 rounded-md border border-danger/40 bg-danger-soft px-3 py-2.5 text-sm text-danger">
              {error}
            </div>
          )}
          <fieldset>
            <legend className="field-label">Mock response <span className="font-normal text-fg-muted">· sent as X-Mock-Scenario</span></legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {SCENARIOS.map((option) => (
                <label
                  key={option.value}
                  className={`flex cursor-pointer flex-col rounded-md border px-3 py-2 text-sm transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${
                    scenario === option.value ? 'border-fg bg-sunken' : 'border-line hover:border-line-strong'
                  }`}
                >
                  <input
                    type="radio"
                    name="mock-scenario"
                    value={option.value}
                    checked={scenario === option.value}
                    onChange={() => setScenario(option.value)}
                    className="sr-only"
                  />
                  <span className="font-medium">{option.label}</span>
                  <span className="font-mono text-[11px] text-fg-muted">{option.hint}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-sm text-fg-secondary">
              Amount <span className="num ml-1 text-fg">{formatKRW(statement.totalAmount)}</span>
            </p>
            <button type="button" onClick={handlePayment} disabled={isProcessing} className="btn-primary">
              {isProcessing ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  <span>Processing...</span>
                </>
              ) : (
                'Process Payment'
              )}
            </button>
          </div>
        </>
      )}
    </section>
  )
}

export default React.memo(PaymentSection)
