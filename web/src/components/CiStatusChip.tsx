'use client'

import React, { useEffect, useState } from 'react'
import { fetchLatestRuns, runLabel, runTone, type WorkflowRun } from '@/lib/github'

const TONE_BADGE = {
  success: 'badge-success',
  danger: 'badge-danger',
  warning: 'badge-warning',
  neutral: 'badge-neutral',
} as const

/** Latest main-branch run of the primary CI workflow. */
const CiStatusChip: React.FC = () => {
  const [run, setRun] = useState<WorkflowRun | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let alive = true
    fetchLatestRuns()
      .then((runs) => {
        if (alive) setRun(runs.find((r) => r.path.endsWith('/ci.yml')) ?? null)
      })
      .catch(() => alive && setFailed(true))
    return () => {
      alive = false
    }
  }, [])

  if (failed || !run) {
    return <span className="badge-neutral">ci · {failed ? 'unavailable' : 'loading'}</span>
  }

  return (
    <a href={run.html_url} target="_blank" rel="noopener noreferrer" className={TONE_BADGE[runTone(run)]} title={`${run.name} on main @ ${run.head_sha.slice(0, 7)}`}>
      <span className="dot" aria-hidden="true" />
      ci · {runLabel(run)}
    </a>
  )
}

export default CiStatusChip
