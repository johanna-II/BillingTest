/**
 * Live GitHub Actions status for the public repo (unauthenticated, cached for 5 minutes).
 */

export const GITHUB_REPO = 'johanna-II/BillingTest'

export interface WorkflowRun {
  readonly id: number
  readonly name: string
  readonly path: string
  readonly status: string
  readonly conclusion: string | null
  readonly html_url: string
  readonly head_sha: string
  readonly created_at: string
  readonly run_started_at?: string
  readonly updated_at: string
  readonly event: string
}

const CACHE_KEY = 'gh-runs-cache'
const CACHE_TTL_MS = 5 * 60 * 1000

export async function fetchLatestRuns(): Promise<WorkflowRun[]> {
  try {
    const cached = localStorage.getItem(CACHE_KEY)
    if (cached) {
      const { at, runs } = JSON.parse(cached) as { at: number; runs: WorkflowRun[] }
      if (Date.now() - at < CACHE_TTL_MS) return runs
    }
  } catch {
    // ignore corrupt cache
  }

  const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/actions/runs?branch=main&per_page=60`, {
    headers: { Accept: 'application/vnd.github+json' },
  })
  if (!res.ok) throw new Error(`GitHub API ${res.status}`)
  const body = (await res.json()) as { workflow_runs: WorkflowRun[] }

  // Latest run per workflow file
  const latest = new Map<string, WorkflowRun>()
  for (const run of body.workflow_runs) {
    if (!latest.has(run.path)) latest.set(run.path, run)
  }
  const runs = [...latest.values()].sort((a, b) => a.name.localeCompare(b.name))

  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), runs }))
  } catch {
    // storage full or disabled
  }
  return runs
}

export type RunTone = 'success' | 'danger' | 'warning' | 'neutral'

export function runTone(run: WorkflowRun): RunTone {
  if (run.status !== 'completed') return 'warning'
  if (run.conclusion === 'success') return 'success'
  if (run.conclusion === 'failure' || run.conclusion === 'timed_out') return 'danger'
  return 'neutral'
}

export function runLabel(run: WorkflowRun): string {
  return run.status === 'completed' ? (run.conclusion ?? 'unknown') : run.status
}
