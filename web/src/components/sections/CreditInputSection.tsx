/**
 * Credit Input Section
 */

'use client'

import React from 'react'
import { CreditType } from '@/types/billing'
import type { CreditInput } from '@/types/billing'
import { generateCreditId } from '@/lib/utils/id'
import SectionHeading from './SectionHeading'

interface CreditInputSectionProps {
  credits: CreditInput[]
  setCredits: (credits: CreditInput[]) => void
}

function CreditInputSection({ credits, setCredits }: Readonly<CreditInputSectionProps>) {
  const addCredit = (): void => {
    const newCredit: CreditInput = {
      id: generateCreditId(),
      type: CreditType.FREE,
      amount: 0,
      name: '',
    }
    setCredits([...credits, newCredit])
  }

  const removeCredit = (id: string): void => {
    setCredits(credits.filter((c) => c.id !== id))
  }

  const updateCredit = <K extends keyof CreditInput>(
    id: string,
    field: K,
    value: CreditInput[K]
  ): void => {
    setCredits(
      credits.map((c) => (c.id === id ? { ...c, [field]: value } : c))
    )
  }

  return (
    <section aria-labelledby="credits-heading">
      <SectionHeading
        id="credits-heading"
        index="03"
        title="Credits"
        count={credits.length}
        action={
          <button type="button" onClick={addCredit} className="btn-secondary btn-sm">
            + Add Credit
          </button>
        }
      />

      {credits.length === 0 ? (
        <p className="text-sm text-fg-muted">None. Credits are drawn in order after adjustments, before VAT.</p>
      ) : (
        <ul className="space-y-3">
          {credits.map((credit, index) => (
            <li key={credit.id} className="rounded-md border border-line bg-surface p-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-6">
                <div className="sm:col-span-2">
                  <label htmlFor={`credit-type-${credit.id}`} className="field-label">
                    Type
                  </label>
                  <select
                    id={`credit-type-${credit.id}`}
                    value={credit.type}
                    onChange={(e) =>
                      updateCredit(credit.id, 'type', e.target.value as CreditInput['type'])
                    }
                    className="field field-mono"
                  >
                    <option value="FREE">FREE</option>
                    <option value="PAID">PAID</option>
                    <option value="PROMOTIONAL">PROMOTIONAL</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor={`credit-amount-${credit.id}`} className="field-label">
                    Amount <span className="font-normal text-fg-muted">· ₩</span>
                  </label>
                  <input
                    id={`credit-amount-${credit.id}`}
                    type="number"
                    inputMode="numeric"
                    value={credit.amount}
                    onChange={(e) => {
                      const inputValue = e.target.value

                      // Explicit handling of empty input
                      if (inputValue === '') {
                        updateCredit(credit.id, 'amount', 0)
                        return
                      }

                      // Validate numeric input
                      const value = Number(inputValue)
                      if (!Number.isNaN(value) && value >= 0) {
                        updateCredit(credit.id, 'amount', value)
                      }
                    }}
                    className="field num text-right"
                    min={0}
                    step={1}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor={`credit-name-${credit.id}`} className="field-label">
                    Name
                  </label>
                  <input
                    id={`credit-name-${credit.id}`}
                    type="text"
                    value={credit.name}
                    onChange={(e) => updateCredit(credit.id, 'name', e.target.value)}
                    className="field"
                  />
                </div>
              </div>
              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => removeCredit(credit.id)}
                  className="btn-danger-ghost"
                  aria-label={`Remove credit ${index + 1}`}
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default React.memo(CreditInputSection)
