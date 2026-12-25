/**
 * Scenario Bar — one-click edge-case presets.
 */

'use client'

import React from 'react'
import Link from 'next/link'
import { CATEGORY_LABELS, SCENARIOS } from '@/lib/billing/scenarios'

interface ScenarioBarProps {
  readonly activeId: string | null
  readonly onLoad: (scenarioId: string) => void
}

const ScenarioBar: React.FC<ScenarioBarProps> = ({ activeId, onLoad }) => (
  <div className="panel px-3 py-3">
    <div className="mb-2 flex items-center justify-between gap-3 px-1">
      <span className="eyebrow">Scenario presets · golden values hand-computed</span>
      <Link href="/scenarios" className="link text-xs">
        Run all {SCENARIOS.length} as a suite →
      </Link>
    </div>
    <fieldset className="-mx-1 m-0 flex min-w-0 gap-2 overflow-x-auto border-0 p-0 px-1 pb-1" aria-label="Load a scenario preset">
      {SCENARIOS.map((scenario) => {
        const active = scenario.id === activeId
        return (
          <button
            key={scenario.id}
            type="button"
            onClick={() => onLoad(scenario.id)}
            aria-pressed={active}
            title={scenario.rule}
            className={`flex shrink-0 flex-col items-start rounded-md border px-3 py-1.5 text-left transition-colors ${
              active ? 'border-fg bg-ink text-ink-contrast' : 'border-line bg-surface hover:border-line-strong'
            }`}
          >
            <span className="font-mono text-[12px]">{scenario.id}</span>
            <span className={`text-[11px] ${active ? 'opacity-80' : 'text-fg-muted'}`}>{CATEGORY_LABELS[scenario.category]}</span>
          </button>
        )
      })}
    </fieldset>
  </div>
)

export default React.memo(ScenarioBar)
