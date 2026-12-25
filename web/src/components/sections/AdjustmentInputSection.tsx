/**
 * Adjustment Input Section - Discounts and Surcharges
 */

'use client'

import React, { useCallback, type Dispatch, type SetStateAction } from 'react'
import { AdjustmentType, AdjustmentLevel, AdjustmentMethod } from '@/types/billing'
import type { AdjustmentInput } from '@/types/billing'
import { generateAdjustmentId } from '@/lib/utils/id'
import SectionHeading from './SectionHeading'

interface AdjustmentInputSectionProps {
  adjustments: AdjustmentInput[]
  setAdjustments: Dispatch<SetStateAction<AdjustmentInput[]>>
}

const AdjustmentInputSection: React.FC<AdjustmentInputSectionProps> = ({
  adjustments,
  setAdjustments,
}) => {
  const addAdjustment = useCallback((): void => {
    const newAdjustment: AdjustmentInput = {
      id: generateAdjustmentId(),
      type: AdjustmentType.DISCOUNT,
      level: AdjustmentLevel.BILLING_GROUP,
      method: AdjustmentMethod.RATE,
      value: 0,
      description: '',
      targetProjectId: '',
    }
    setAdjustments(prev => [...prev, newAdjustment])
  }, [setAdjustments])

  const removeAdjustment = useCallback((id: string): void => {
    setAdjustments(prev => prev.filter((a) => a.id !== id))
  }, [setAdjustments])

  const updateAdjustment = useCallback(<K extends keyof AdjustmentInput>(
    id: string,
    field: K,
    value: AdjustmentInput[K]
  ): void => {
    setAdjustments(prev =>
      prev.map((a) => (a.id === id ? { ...a, [field]: value } : a))
    )
  }, [setAdjustments])

  return (
    <section aria-labelledby="adjustments-heading">
      <SectionHeading
        id="adjustments-heading"
        index="04"
        title="Adjustments"
        count={adjustments.length}
        action={
          <button type="button" onClick={addAdjustment} className="btn-secondary btn-sm">
            + Add Adjustment
          </button>
        }
      />

      {adjustments.length === 0 ? (
        <p className="text-sm text-fg-muted">None. Discounts and surcharges act on the usage subtotal.</p>
      ) : (
        <ul className="space-y-3">
          {adjustments.map((adjustment, index) => (
            <li key={adjustment.id} className="rounded-md border border-line bg-surface p-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-6">
                <div className="sm:col-span-2">
                  <label htmlFor={`adj-type-${adjustment.id}`} className="field-label">
                    Type
                  </label>
                  <select
                    id={`adj-type-${adjustment.id}`}
                    value={adjustment.type}
                    onChange={(e) =>
                      updateAdjustment(adjustment.id, 'type', e.target.value as AdjustmentInput['type'])
                    }
                    className="field field-mono"
                  >
                    <option value="DISCOUNT">DISCOUNT</option>
                    <option value="SURCHARGE">SURCHARGE</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor={`adj-method-${adjustment.id}`} className="field-label">
                    Method
                  </label>
                  <select
                    id={`adj-method-${adjustment.id}`}
                    value={adjustment.method}
                    onChange={(e) =>
                      updateAdjustment(adjustment.id, 'method', e.target.value as AdjustmentInput['method'])
                    }
                    className="field field-mono"
                  >
                    <option value="RATE">RATE (%)</option>
                    <option value="FIXED">FIXED (₩)</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor={`adj-value-${adjustment.id}`} className="field-label">
                    Value <span className="font-normal text-fg-muted">· {adjustment.method === 'RATE' ? '%' : '₩'}</span>
                  </label>
                  <input
                    id={`adj-value-${adjustment.id}`}
                    type="number"
                    inputMode="decimal"
                    value={adjustment.value}
                    onChange={(e) => {
                      const inputValue = e.target.value

                      // Explicit handling of empty input
                      if (inputValue === '') {
                        updateAdjustment(adjustment.id, 'value', 0)
                        return
                      }

                      // Validate numeric input with method-specific range check
                      const value = Number(inputValue)
                      if (Number.isNaN(value)) {
                        return // Reject invalid numbers
                      }

                      // Enforce range based on adjustment method
                      if (adjustment.method === AdjustmentMethod.RATE) {
                        // RATE: enforce 0-100 range
                        const clampedValue = Math.min(100, Math.max(0, value))
                        updateAdjustment(adjustment.id, 'value', clampedValue)
                      } else {
                        // FIXED: enforce >= 0 (clamp negative values to 0)
                        const clampedValue = Math.max(0, value)
                        updateAdjustment(adjustment.id, 'value', clampedValue)
                      }
                    }}
                    className="field num text-right"
                    min={0}
                    max={adjustment.method === AdjustmentMethod.RATE ? 100 : undefined}
                    step={adjustment.method === AdjustmentMethod.RATE ? 0.1 : 1}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor={`adj-level-${adjustment.id}`} className="field-label">
                    Level
                  </label>
                  <select
                    id={`adj-level-${adjustment.id}`}
                    value={adjustment.level}
                    onChange={(e) =>
                      updateAdjustment(adjustment.id, 'level', e.target.value as AdjustmentInput['level'])
                    }
                    className="field field-mono"
                  >
                    <option value="BILLING_GROUP">BILLING_GROUP</option>
                    <option value="PROJECT">PROJECT</option>
                  </select>
                </div>

                <div className={adjustment.level === 'PROJECT' ? 'sm:col-span-2' : 'sm:col-span-4'}>
                  <label htmlFor={`adj-desc-${adjustment.id}`} className="field-label">
                    Description
                  </label>
                  <input
                    id={`adj-desc-${adjustment.id}`}
                    type="text"
                    value={adjustment.description}
                    onChange={(e) => updateAdjustment(adjustment.id, 'description', e.target.value)}
                    className="field"
                  />
                </div>

                {adjustment.level === 'PROJECT' && (
                  <div className="sm:col-span-2">
                    <label htmlFor={`adj-project-${adjustment.id}`} className="field-label">
                      Target project ID
                    </label>
                    <input
                      id={`adj-project-${adjustment.id}`}
                      type="text"
                      value={adjustment.targetProjectId || ''}
                      onChange={(e) => updateAdjustment(adjustment.id, 'targetProjectId', e.target.value)}
                      className="field field-mono"
                      placeholder="project-001"
                    />
                  </div>
                )}
              </div>
              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => removeAdjustment(adjustment.id)}
                  className="btn-danger-ghost"
                  aria-label={`Remove adjustment ${index + 1}`}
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

export default React.memo(AdjustmentInputSection)
