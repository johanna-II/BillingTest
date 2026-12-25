/**
 * Reproducible run links — the full billing input serialized into the URL.
 * `/?run=<base64url(json)>` restores an exact run; `/?scenario=<id>` loads a preset.
 */

import type { AdjustmentInput, BillingInput, CreditInput, UsageInput } from '@/types/billing'
import { generateAdjustmentId, generateCreditId, generateUsageId } from '@/lib/utils/id'

interface PortableInput {
  readonly targetDate: string
  readonly uuid: string
  readonly billingGroupId: string
  readonly unpaidAmount: number
  readonly isOverdue: boolean
  readonly usage: ReadonlyArray<Omit<UsageInput, 'id'>>
  readonly credits: ReadonlyArray<Omit<CreditInput, 'id' | 'expirationDate'>>
  readonly adjustments: ReadonlyArray<Omit<AdjustmentInput, 'id'>>
}

const stripId = <T extends { id: string }>({ id: _id, ...rest }: T): Omit<T, 'id'> => rest

export function toPortable(input: BillingInput): PortableInput {
  return {
    targetDate: input.targetDate.toISOString(),
    uuid: input.uuid,
    billingGroupId: input.billingGroupId,
    unpaidAmount: input.unpaidAmount ?? 0,
    isOverdue: input.isOverdue ?? false,
    usage: input.usage.map(stripId),
    credits: input.credits.map(({ expirationDate: _expiration, ...rest }) => stripId(rest)),
    adjustments: input.adjustments.map(stripId),
  }
}

/** Stable fingerprint of an input, ignoring generated React ids. */
export function inputFingerprint(input: BillingInput): string {
  return JSON.stringify(toPortable(input))
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  bytes.forEach((b) => {
    binary += String.fromCodePoint(b)
  })
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/={1,2}$/, '')
}

function fromBase64Url(encoded: string): string {
  const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4))
  const bytes = Uint8Array.from(binary, (c) => c.codePointAt(0) ?? 0)
  return new TextDecoder().decode(bytes)
}

export function encodeRun(input: BillingInput): string {
  return toBase64Url(JSON.stringify(toPortable(input)))
}

export function decodeRun(encoded: string): BillingInput | null {
  try {
    const raw = JSON.parse(fromBase64Url(encoded)) as PortableInput
    const targetDate = new Date(raw.targetDate)
    if (Number.isNaN(targetDate.getTime()) || typeof raw.uuid !== 'string' || !Array.isArray(raw.usage)) {
      return null
    }
    return {
      targetDate,
      uuid: raw.uuid,
      billingGroupId: String(raw.billingGroupId ?? ''),
      unpaidAmount: Number(raw.unpaidAmount ?? 0),
      isOverdue: Boolean(raw.isOverdue),
      usage: raw.usage.map((u) => ({ ...u, id: generateUsageId() })),
      credits: (raw.credits ?? []).map((c) => ({ ...c, id: generateCreditId() })),
      adjustments: (raw.adjustments ?? []).map((a) => ({ ...a, id: generateAdjustmentId() })),
    }
  } catch {
    return null
  }
}

export function buildRunUrl(input: BillingInput, origin: string = window.location.origin): string {
  return `${origin}/?run=${encodeRun(input)}`
}
