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
    <div className="mb-2 flex flex-col gap-1 px-1 sm:flex-row sm:flex-wrap sm:items-baseline sm:justify-between sm:gap-x-3">
      <div className="min-w-0">
        <span className="eyebrow">Scenario presets</span>
        <p className="mt-0.5 text-[11px] text-fg-muted">Golden values hand-computed</p>
      </div>
      <Link href="/scenarios" className="link text-xs">
        Run all {SCENARIOS.length} as a suite →
      </Link>
    </div>
    <fieldset
      className="m-0 grid min-w-0 grid-cols-1 gap-2 border-0 p-0 sm:grid-cols-2 md:[grid-template-columns:repeat(auto-fill,minmax(11.5rem,1fr))]"
      aria-label="Load a scenario preset"
    >
      {SCENARIOS.map((scenario) => {
        const active = scenario.id === activeId
        return (
          <button
            key={scenario.id}
            type="button"
            onClick={() => onLoad(scenario.id)}
            aria-pressed={active}
            title={scenario.rule}
            className={`flex w-full min-w-0 flex-col items-start gap-1 rounded-md border px-3 py-2 text-left transition-colors ${
              active ? 'border-fg bg-ink text-ink-contrast' : 'border-line bg-surface hover:border-line-strong'
            }`}
          >
            <span className="font-mono text-[12px]">{scenario.id}</span>
            <span className={`text-[12px] leading-snug ${active ? 'opacity-90' : 'text-fg'}`}>{scenario.title}</span>
            <span
              className={`mt-0.5 inline-flex items-center rounded-sm border px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wide ${
                active ? 'border-ink-contrast/40 text-ink-contrast' : 'border-line bg-sunken text-fg-secondary'
              }`}
            >
              {CATEGORY_LABELS[scenario.category]}
            </span>
          </button>
        )
      })}
    </fieldset>
  </div>
)

export default React.memo(ScenarioBar)
