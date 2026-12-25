'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { API_CONFIG } from '@/constants/api'

type Health = { state: 'checking' } | { state: 'up'; ms: number } | { state: 'down' }

let cached: Health | null = null

export async function probeHealth(): Promise<Health> {
  const started = performance.now()
  try {
    const res = await fetch(`${API_CONFIG.BASE_URL}/health`, { cache: 'no-store' })
    const ms = Math.round(performance.now() - started)
    return res.ok ? { state: 'up', ms } : { state: 'down' }
  } catch {
    return { state: 'down' }
  }
}

function healthTone(health: Health): string {
  if (health.state === 'up') return 'text-success'
  if (health.state === 'down') return 'text-danger'
  return 'text-fg-muted'
}

function healthLabel(health: Health): string {
  if (health.state === 'up') return `${health.ms} ms`
  if (health.state === 'down') return 'unreachable'
  return 'checking'
}

const ApiHealthPill: React.FC = () => {
  const [health, setHealth] = useState<Health>(cached ?? { state: 'checking' })

  useEffect(() => {
    if (cached) return
    let alive = true
    probeHealth()
      .then((result) => {
        cached = result
        if (alive) setHealth(result)
      })
      .catch(() => {
        if (alive) setHealth({ state: 'down' })
      })
    return () => {
      alive = false
    }
  }, [])

  const host = API_CONFIG.BASE_URL.replace(/^https?:\/\//, '')
  const tone = healthTone(health)
  const label = healthLabel(health)

  return (
    <Link
      href="/quality"
      className="hidden items-center gap-2 rounded-md border border-line px-2 py-1 font-mono text-[11px] text-fg-secondary hover:border-line-strong lg:inline-flex"
      title={`GET ${API_CONFIG.BASE_URL}/health`}
    >
      <span className={tone} aria-hidden="true">
        <span className="dot" />
      </span>
      <span className="max-w-40 truncate">{host}</span>
      <span className={tone}>{label}</span>
      <span className="sr-only">API health: {health.state}</span>
    </Link>
  )
}

export default ApiHealthPill
