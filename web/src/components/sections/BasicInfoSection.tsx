/**
 * Basic Info Section - Date, UUID, Billing Group, Unpaid Amount
 */

'use client'

import React from 'react'
import { format } from 'date-fns'
import SectionHeading from './SectionHeading'

interface BasicInfoSectionProps {
  targetDate: Date
  setTargetDate: (date: Date) => void
  uuid: string
  setUuid: (uuid: string) => void
  billingGroupId: string
  setBillingGroupId: (id: string) => void
  unpaidAmount: number
  setUnpaidAmount: (amount: number) => void
  isOverdue: boolean
  setIsOverdue: (overdue: boolean) => void
  invalidFields?: ReadonlyArray<string>
}

const BasicInfoSection: React.FC<BasicInfoSectionProps> = ({
  targetDate,
  setTargetDate,
  uuid,
  setUuid,
  billingGroupId,
  setBillingGroupId,
  unpaidAmount,
  setUnpaidAmount,
  isOverdue,
  setIsOverdue,
  invalidFields = [],
}) => {
  return (
    <section aria-labelledby="basic-info-heading">
      <SectionHeading id="basic-info-heading" index="01" title="Basic information" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="field-label" htmlFor="targetDate">
            Target date <span className="font-normal text-fg-muted">· billing month</span>
          </label>
          <input
            id="targetDate"
            type="date"
            value={format(targetDate, 'yyyy-MM-dd')}
            onChange={(e) => {
              // Use valueAsDate for correct local timezone handling
              // Prevents UTC parsing which causes off-by-one date shifts
              const date = e.target.valueAsDate

              // Validate: valueAsDate is null for empty/invalid input
              if (date && !Number.isNaN(date.getTime())) {
                setTargetDate(date)
              }
            }}
            className="field field-mono"
          />
        </div>

        <div>
          <label className="field-label" htmlFor="unpaidAmount">
            Unpaid amount <span className="font-normal text-fg-muted">· ₩, previous period</span>
          </label>
          <input
            id="unpaidAmount"
            type="number"
            inputMode="numeric"
            value={unpaidAmount}
            onChange={(e) => {
              const inputValue = e.target.value

              // Explicit handling of empty input
              if (inputValue === '') {
                setUnpaidAmount(0)
                return
              }

              // Validate numeric input
              const value = Number(inputValue)
              if (!Number.isNaN(value) && value >= 0) {
                setUnpaidAmount(value)
              }
            }}
            min="0"
            step="1000"
            className="field num text-right"
          />
        </div>

        <div>
          <label className="field-label" htmlFor="uuid">
            UUID <span className="font-normal text-fg-muted">· sent as the uuid header</span>
          </label>
          <input
            id="uuid"
            type="text"
            value={uuid}
            onChange={(e) => setUuid(e.target.value)}
            placeholder="test-uuid-001"
            className="field field-mono"
            aria-invalid={invalidFields.includes('uuid') || undefined}
            aria-describedby={invalidFields.includes('uuid') ? 'form-error' : undefined}
            spellCheck={false}
          />
        </div>

        <div>
          <label className="field-label" htmlFor="billingGroupId">
            Billing group ID
          </label>
          <input
            id="billingGroupId"
            type="text"
            value={billingGroupId}
            onChange={(e) => setBillingGroupId(e.target.value)}
            placeholder="bg-kr-test"
            className="field field-mono"
            aria-invalid={invalidFields.includes('billingGroupId') || undefined}
            aria-describedby={invalidFields.includes('billingGroupId') ? 'form-error' : undefined}
            spellCheck={false}
          />
        </div>

        <label
          htmlFor="isOverdue"
          className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-line px-3 sm:col-span-2"
        >
          <input
            id="isOverdue"
            type="checkbox"
            checked={isOverdue}
            onChange={(e) => setIsOverdue(e.target.checked)}
            className="h-5 w-5 accent-[var(--accent)]"
          />
          <span className="text-sm text-fg">
            <span>Account is overdue</span>
            <span className="ml-2 text-fg-muted">applies a 5% late fee to the unpaid amount</span>
          </span>
        </label>
      </div>
    </section>
  )
}

export default React.memo(BasicInfoSection)
