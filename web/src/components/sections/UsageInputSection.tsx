/**
 * Usage Input Section - Add/Remove usage entries
 */

'use client'

import { useMemo, useCallback, memo, type Dispatch, type SetStateAction } from 'react'
import { CounterType } from '@/types/billing'
import type { UsageInput } from '@/types/billing'
import { generateUsageId, generateResourceId } from '@/lib/utils/id'
import { INSTANCE_TYPES, getDisplayPrice } from '@/constants/instance-types'
import { lineAmount } from '@/lib/billing/oracle'
import SectionHeading from './SectionHeading'

interface UsageInputSectionProps {
  usage: UsageInput[]
  setUsage: Dispatch<SetStateAction<UsageInput[]>>
  invalid?: boolean
}

function UsageInputSection({ usage, setUsage, invalid = false }: Readonly<UsageInputSectionProps>) {
  const subtotal = useMemo(
    () => usage.reduce((sum, u) => sum + lineAmount(u.counterName, u.counterVolume), 0),
    [usage]
  )

  const addUsage = useCallback((): void => {
    const defaultInstance = INSTANCE_TYPES[0]
    const newUsage: UsageInput = {
      id: generateUsageId(),
      counterName: defaultInstance.value,
      counterType: CounterType.DELTA,
      counterUnit: defaultInstance.unit,
      counterVolume: 0,
      resourceId: generateResourceId(),
      resourceName: '',
      appKey: '',
      projectId: '',
    }
    setUsage(prev => [...prev, newUsage])
  }, [setUsage])

  const removeUsage = useCallback((id: string): void => {
    setUsage(prev => prev.filter((u) => u.id !== id))
  }, [setUsage])

  const updateUsage = useCallback((id: string, field: keyof UsageInput, value: string | number): void => {
    setUsage(prev =>
      prev.map((u) =>
        u.id === id ? { ...u, [field]: value } : u
      )
    )
  }, [setUsage])

  const updateInstanceType = useCallback((id: string, counterName: string): void => {
    const instance = INSTANCE_TYPES.find(i => i.value === counterName)
    if (instance) {
      setUsage(prev =>
        prev.map((u) =>
          u.id === id ? { ...u, counterName: instance.value, counterUnit: instance.unit } : u
        )
      )
    }
  }, [setUsage])

  return (
    <section aria-labelledby="usage-heading">
      <SectionHeading
        id="usage-heading"
        index="02"
        title="Usage"
        count={usage.length}
        action={
          <button type="button" onClick={addUsage} className="btn-secondary btn-sm">
            + Add Usage
          </button>
        }
      />

      {usage.length === 0 ? (
        <p
          id="usage-empty"
          className={`rounded-md border border-dashed px-4 py-5 text-sm ${
            invalid ? 'border-danger text-danger' : 'border-line-strong text-fg-muted'
          }`}
        >
          At least one usage entry is required. Add one, or load a scenario preset above.
        </p>
      ) : (
        <ul className="space-y-3">
          {usage.map((item, index) => (
            <li key={item.id} className="rounded-md border border-line bg-surface p-3">
              <div className="mb-3 flex items-center justify-between">
                <span className="font-mono text-[11px] text-fg-muted">line {index}</span>
                <span className="num text-xs text-fg-secondary">
                  {item.counterVolume.toLocaleString()} × ₩{getDisplayPrice(item.counterName).toLocaleString()} ={' '}
                  <span className="text-fg">₩{lineAmount(item.counterName, item.counterVolume).toLocaleString('ko-KR')}</span>
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-6">
                <div className="sm:col-span-4">
                  <label htmlFor={`usage-instance-${item.id}`} className="field-label">
                    Instance type
                  </label>
                  <select
                    id={`usage-instance-${item.id}`}
                    value={item.counterName}
                    onChange={(e) => updateInstanceType(item.id, e.target.value)}
                    className="field field-mono"
                  >
                    {INSTANCE_TYPES.map((instance) => (
                      <option key={instance.value} value={instance.value}>
                        {instance.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor={`usage-volume-${item.id}`} className="field-label">
                    Volume <span className="font-normal text-fg-muted">· {item.counterUnit}</span>
                  </label>
                  <input
                    id={`usage-volume-${item.id}`}
                    type="number"
                    inputMode="decimal"
                    value={item.counterVolume}
                    onChange={(e) => {
                      const inputValue = e.target.value

                      // Explicit handling of empty input
                      if (inputValue === '') {
                        updateUsage(item.id, 'counterVolume', 0)
                        return
                      }

                      // Validate numeric input and clamp to non-negative values
                      const value = Number(inputValue)
                      if (Number.isNaN(value)) {
                        return
                      }
                      const clampedValue = Math.max(0, value)
                      updateUsage(item.id, 'counterVolume', clampedValue)
                    }}
                    className="field num text-right"
                    min="0"
                    step="1"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor={`usage-name-${item.id}`} className="field-label">
                    Resource name
                  </label>
                  <input
                    id={`usage-name-${item.id}`}
                    type="text"
                    value={item.resourceName || ''}
                    onChange={(e) => updateUsage(item.id, 'resourceName', e.target.value)}
                    className="field"
                    placeholder="optional"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor={`usage-resource-${item.id}`} className="field-label">
                    Resource ID
                  </label>
                  <input
                    id={`usage-resource-${item.id}`}
                    type="text"
                    value={item.resourceId}
                    onChange={(e) => updateUsage(item.id, 'resourceId', e.target.value)}
                    className="field field-mono"
                    spellCheck={false}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor={`usage-appkey-${item.id}`} className="field-label">
                    App key
                  </label>
                  <input
                    id={`usage-appkey-${item.id}`}
                    type="text"
                    value={item.appKey}
                    onChange={(e) => updateUsage(item.id, 'appKey', e.target.value)}
                    className="field field-mono"
                    spellCheck={false}
                  />
                </div>
              </div>

              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => removeUsage(item.id)}
                  className="btn-danger-ghost"
                  aria-label={`Remove usage line ${index}`}
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {usage.length > 0 && (
        <p className="mt-2 flex justify-between px-1 text-xs text-fg-muted">
          <span>Subtotal preview (oracle)</span>
          <span className="num text-fg-secondary">₩{subtotal.toLocaleString('ko-KR')}</span>
        </p>
      )}
    </section>
  )
}

export default memo(UsageInputSection)
