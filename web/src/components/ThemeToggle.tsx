'use client'

import React, { useEffect, useState } from 'react'
import { applyThemePreference, readThemePreference, type ThemePreference } from '@/lib/theme'

const ORDER: ThemePreference[] = ['system', 'light', 'dark']
const LABELS: Record<ThemePreference, string> = { system: 'System theme', light: 'Light theme', dark: 'Dark theme' }

export function cycleTheme(): ThemePreference {
  const current = readThemePreference()
  const next = ORDER[(ORDER.indexOf(current) + 1) % ORDER.length]
  applyThemePreference(next)
  window.dispatchEvent(new CustomEvent('billing:theme', { detail: next }))
  return next
}

const ThemeToggle: React.FC = () => {
  const [preference, setPreference] = useState<ThemePreference>('system')

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPreference(readThemePreference())
    const onChange = (e: Event) => setPreference((e as CustomEvent<ThemePreference>).detail)
    window.addEventListener('billing:theme', onChange)
    return () => window.removeEventListener('billing:theme', onChange)
  }, [])

  return (
    <button
      type="button"
      onClick={() => setPreference(cycleTheme())}
      className="btn-ghost btn-sm w-8 px-0"
      aria-label={`${LABELS[preference]} (click to change)`}
      title={LABELS[preference]}
    >
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} aria-hidden="true">
        {preference === 'dark' && <path strokeLinecap="round" strokeLinejoin="round" d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z" />}
        {preference === 'light' && (
          <>
            <circle cx="12" cy="12" r="4" />
            <path strokeLinecap="round" d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4l1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </>
        )}
        {preference === 'system' && (
          <>
            <rect x="3" y="4" width="18" height="12" rx="1.5" />
            <path strokeLinecap="round" d="M8 20h8M12 16v4" />
          </>
        )}
      </svg>
    </button>
  )
}

export default ThemeToggle
