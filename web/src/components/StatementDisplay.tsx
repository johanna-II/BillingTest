/**
 * Statement Display Component
 * The calculated statement as a semantic table: every amount shows its formula.
 */

'use client'

import React from 'react'
import { useCalculatedStatement, useBillingLoading } from '@/contexts/BillingContext'
import { format } from 'date-fns'
import { generateStatementPDF } from '@/lib/pdf/statementPDF'
import { VAT_RATE, LATE_FEE_RATE } from '@/lib/billing/oracle'
import type { BillingStatement } from '@/types/billing'

export const formatKRW = (amount: number): string => `₩${amount.toLocaleString('ko-KR')}`

const signed = (amount: number, sign: '+' | '−'): string => `${sign}${formatKRW(Math.abs(amount))}`

function statusBadge(status: BillingStatement['status']): string {
  if (status === 'PAID') return 'badge-success'
  if (status === 'OVERDUE') return 'badge-danger'
  if (status === 'CANCELLED') return 'badge-neutral'
  return 'badge-warning'
}

type Tone = 'neutral' | 'credit' | 'debit'

const TONE_BAR: Record<Tone, string> = {
  neutral: 'border-l-transparent',
  credit: 'border-l-success',
  debit: 'border-l-danger',
}

interface RowProps {
  readonly tone: Tone
  readonly label: React.ReactNode
  readonly detail?: React.ReactNode
  readonly kind: string
  readonly formula?: string
  readonly amount: string
  readonly amountClass?: string
}

function Row({ tone, label, detail, kind, formula, amount, amountClass = 'text-fg' }: RowProps) {
  return (
    <tr>
      <td className={`border-l-2 ${TONE_BAR[tone]}`}>
        <div className="text-fg">{label}</div>
        {detail && <div className="mt-0.5 font-mono text-[11px] text-fg-muted">{detail}</div>}
      </td>
      <td className="hidden sm:table-cell">
        <span className="badge-neutral">{kind}</span>
      </td>
      <td className="text-right">
        <div className={`num ${amountClass}`}>{amount}</div>
        {formula && <div className="num mt-0.5 text-[11px] text-fg-muted">{formula}</div>}
      </td>
    </tr>
  )
}

interface StatementDisplayProps {
  readonly stale?: boolean
}

const StatementDisplay: React.FC<StatementDisplayProps> = ({ stale = false }) => {
  const statement = useCalculatedStatement()
  const { isCalculating } = useBillingLoading()

  if (isCalculating) {
    return (
      <output className="flex items-center justify-center gap-3 px-4 py-16 text-sm text-fg-secondary">
        <span className="spinner" aria-hidden="true" />
        <span>Calculating against the live API…</span>
      </output>
    )
  }

  if (!statement) {
    return (
      <div className="px-6 py-14 text-center">
        <p className="font-serif text-xl text-fg">No statement yet.</p>
        <p className="mx-auto mt-2 max-w-sm text-sm text-fg-secondary">
          Load a scenario preset or fill in the parameters, then press{' '}
          <span className="kbd">Ctrl ↵</span> to run it against the Worker.
        </p>
      </div>
    )
  }

  const charge = statement.subtotal + statement.adjustmentTotal - statement.creditApplied
  const vat =
    typeof statement.vat === 'number'
      ? statement.vat
      : statement.totalAmount - (charge + statement.unpaidAmount + statement.lateFee)

  return (
    <div className={`fade-in ${stale ? 'opacity-60' : ''}`}>
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 pb-3 pt-4">
        <div>
          <h2 className="text-xl">Billing Statement</h2>
          <p className="mt-1 font-mono text-[11px] text-fg-muted">{statement.statementId}</p>
        </div>
        <button type="button" onClick={() => generateStatementPDF(statement)} className="btn-secondary btn-sm">
          Download PDF
        </button>
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-y border-line bg-surface px-4 py-3 sm:grid-cols-4">
        <div>
          <dt className="eyebrow">Month</dt>
          <dd className="num mt-0.5 text-sm">{statement.month}</dd>
        </div>
        <div>
          <dt className="eyebrow">Billing group</dt>
          <dd className="mt-0.5 truncate font-mono text-sm">{statement.billingGroupId}</dd>
        </div>
        <div>
          <dt className="eyebrow">Status</dt>
          <dd className="mt-0.5">
            <span className={statusBadge(statement.status)}>{statement.status}</span>
          </dd>
        </div>
        <div>
          <dt className="eyebrow">Due</dt>
          <dd className="num mt-0.5 text-sm">{statement.dueDate ? format(statement.dueDate, 'yyyy-MM-dd') : '—'}</dd>
        </div>
      </dl>

      <div className="overflow-x-auto">
        <table className="data-table">
          <caption className="sr-only">Statement line items with formulas</caption>
          <thead>
            <tr>
              <th scope="col">Item</th>
              <th scope="col" className="hidden sm:table-cell">Type</th>
              <th scope="col" className="text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {statement.lineItems.map((item) => (
              <Row
                key={item.id}
                tone="neutral"
                label={<span className="font-mono text-[13px]">{item.counterName}</span>}
                detail={[item.resourceName, item.projectId && `project ${item.projectId}`].filter(Boolean).join(' · ') || undefined}
                kind={item.counterType}
                formula={`${item.quantity.toLocaleString()} ${item.unit.toLowerCase()} × ${formatKRW(item.unitPrice)}`}
                amount={formatKRW(item.amount)}
              />
            ))}

            <tr className="bg-surface">
              <th scope="row" className="border-b border-line px-3 py-2.5 text-left font-medium" colSpan={2}>
                Subtotal <span className="font-normal text-fg-muted">(usage)</span>
              </th>
              <td className="num text-right font-medium">{formatKRW(statement.subtotal)}</td>
            </tr>

            {statement.appliedAdjustments.map((adj) => {
              const isDiscount = adj.type === 'DISCOUNT'
              const adjDetail = adj.targetId ? `${adj.level} · ${adj.targetId}` : adj.level
              return (
                <Row
                  key={adj.adjustmentId}
                  tone={isDiscount ? 'credit' : 'debit'}
                  label={adj.description}
                  detail={adjDetail}
                  kind={adj.type}
                  amount={signed(adj.amount, isDiscount ? '−' : '+')}
                  amountClass={isDiscount ? 'text-success' : 'text-danger'}
                />
              )
            })}

            {statement.appliedCredits.map((credit) => {
              const campaignSuffix = credit.campaignId ? ` · ${credit.campaignId}` : ''
              return (
                <Row
                  key={credit.creditId}
                  tone="credit"
                  label={credit.campaignName || 'Credit applied'}
                  detail={`remaining ${formatKRW(credit.remainingBalance)}${campaignSuffix}`}
                  kind={`credit · ${credit.type}`}
                  amount={signed(credit.amountApplied, '−')}
                  amountClass="text-success"
                />
              )
            })}

            <Row
              tone="neutral"
              label={`VAT (${VAT_RATE * 100}%)`}
              kind="tax"
              formula={`floor(${VAT_RATE * 100}% × ${formatKRW(Math.max(0, charge))})`}
              amount={signed(vat, '+')}
            />

            {statement.unpaidAmount > 0 && (
              <Row
                tone="debit"
                label="Unpaid amount"
                detail="carried over from the previous period"
                kind="carry-over"
                amount={signed(statement.unpaidAmount, '+')}
                amountClass="text-danger"
              />
            )}

            {statement.lateFee > 0 && (
              <Row
                tone="debit"
                label="Late fee"
                kind="penalty"
                formula={`floor(${LATE_FEE_RATE * 100}% × ${formatKRW(statement.unpaidAmount)})`}
                amount={signed(statement.lateFee, '+')}
                amountClass="text-danger"
              />
            )}
          </tbody>
          <tfoot>
            <tr className="bg-ink text-ink-contrast">
              <th scope="row" colSpan={2} className="px-3 py-3 text-left font-serif text-lg font-normal">
                Total amount due
              </th>
              <td className="px-3 py-3 text-right">
                <span data-testid="statement-total" className="num text-xl font-semibold">
                  {formatKRW(statement.totalAmount)}
                </span>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}

export default React.memo(StatementDisplay)
