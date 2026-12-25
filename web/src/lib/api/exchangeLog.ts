/**
 * Exchange Log — in-memory record of every HTTP request the client makes.
 * Feeds the Inspector (raw request/response, timing, copy-as-cURL).
 */

import { create } from 'zustand'

export interface HttpExchange {
  readonly id: string
  readonly startedAt: Date
  readonly method: 'GET' | 'POST'
  readonly url: string
  readonly requestHeaders: Readonly<Record<string, string>>
  readonly requestBody?: string
  readonly status?: number
  readonly responseHeaders: Readonly<Record<string, string>>
  readonly responseBody?: string
  readonly durationMs: number
  readonly error?: string
}

const MAX_EXCHANGES = 50

/** Response headers worth surfacing; the Worker exposes these via CORS. */
export const INSPECTED_RESPONSE_HEADERS = ['content-type', 'x-request-id', 'server-timing'] as const

interface ExchangeLogStore {
  readonly exchanges: ReadonlyArray<HttpExchange>
  readonly record: (exchange: HttpExchange) => void
  readonly clear: () => void
}

export const useExchangeLog = create<ExchangeLogStore>()((set) => ({
  exchanges: [],
  record: (exchange) =>
    set((state) => ({ exchanges: [exchange, ...state.exchanges].slice(0, MAX_EXCHANGES) })),
  clear: () => set({ exchanges: [] }),
}))

export function recordExchange(exchange: HttpExchange): void {
  useExchangeLog.getState().record(exchange)
}

export function prettyJson(raw: string | undefined): string {
  if (!raw) return ''
  try {
    return JSON.stringify(JSON.parse(raw), null, 2)
  } catch {
    return raw
  }
}

function shellQuote(value: string): string {
  const escaped = value.replace(/'/g, String.raw`'\''`)
  return `'${escaped}'`
}

export function toCurl(exchange: HttpExchange): string {
  const lines = [`curl -X ${exchange.method} ${shellQuote(exchange.url)}`]
  for (const [name, value] of Object.entries(exchange.requestHeaders)) {
    const header = `${name}: ${value}`
    lines.push(`  -H ${shellQuote(header)}`)
  }
  if (exchange.requestBody) {
    lines.push(`  --data-raw ${shellQuote(exchange.requestBody)}`)
  }
  return lines.join(' \\\n')
}
