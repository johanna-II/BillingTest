/**
 * Billing Oracle — an independent, client-side implementation of the billing rules.
 *
 * Used for differential testing: the Worker's response is compared field-by-field
 * against what these rules predict for the same input. The rules mirror the
 * documented contract, not the Worker source, so a divergence is a real finding.
 */

import { AdjustmentMethod, AdjustmentType } from '@/types/billing'
import type { BillingInput, BillingStatement } from '@/types/billing'

/** Unit prices in hundredths of a won (₩397.00 → 39700) to keep arithmetic integral. */
export const PRICE_TABLE_HUNDREDTHS: Readonly<Record<string, number>> = {
  'compute.c2.c8m8': 39700,
  'compute.g2.t4.c8m64': 16667,
  'storage.volume.ssd': 10000,
  'network.floating_ip': 2500,
}

export const DEFAULT_PRICE_HUNDREDTHS = 10000
export const VAT_RATE = 0.1
export const LATE_FEE_RATE = 0.05

export interface OracleLine {
  readonly counterName: string
  readonly volume: number
  readonly priceHundredths: number
  readonly amount: number
}

export interface OracleResult {
  readonly month: string
  readonly lines: ReadonlyArray<OracleLine>
  readonly subtotal: number
  readonly adjustmentTotal: number
  readonly creditApplied: number
  readonly charge: number
  readonly vat: number
  readonly unpaidAmount: number
  readonly lateFee: number
  readonly totalAmount: number
}

export function lineAmount(counterName: string, volume: number): number {
  const price = PRICE_TABLE_HUNDREDTHS[counterName] ?? DEFAULT_PRICE_HUNDREDTHS
  return Math.floor((volume * price) / 100)
}

export function computeExpected(input: BillingInput): OracleResult {
  const lines = input.usage.map((u) => ({
    counterName: u.counterName,
    volume: u.counterVolume,
    priceHundredths: PRICE_TABLE_HUNDREDTHS[u.counterName] ?? DEFAULT_PRICE_HUNDREDTHS,
    amount: lineAmount(u.counterName, u.counterVolume),
  }))
  const subtotal = lines.reduce((sum, line) => sum + line.amount, 0)

  const adjustmentTotal = input.adjustments.reduce((total, adj) => {
    const amount =
      adj.method === AdjustmentMethod.FIXED ? adj.value : Math.floor(subtotal * (adj.value / 100))
    return adj.type === AdjustmentType.DISCOUNT ? total - amount : total + amount
  }, 0)

  const chargeBeforeCredit = Math.max(0, subtotal + adjustmentTotal)
  let remaining = chargeBeforeCredit
  for (const credit of input.credits) {
    if (remaining <= 0) break
    remaining -= Math.min(credit.amount, remaining)
  }

  const charge = remaining
  const vat = Math.floor(charge * VAT_RATE)
  const unpaidAmount = input.unpaidAmount ?? 0
  const lateFee = input.isOverdue === true && unpaidAmount > 0 ? Math.floor(unpaidAmount * LATE_FEE_RATE) : 0

  return {
    month: input.targetDate.toISOString().slice(0, 7),
    lines,
    subtotal,
    adjustmentTotal,
    creditApplied: chargeBeforeCredit - charge,
    charge,
    vat,
    unpaidAmount,
    lateFee,
    totalAmount: charge + vat + unpaidAmount + lateFee,
  }
}

export const ASSERTED_FIELDS = [
  'month',
  'subtotal',
  'adjustmentTotal',
  'creditApplied',
  'vat',
  'unpaidAmount',
  'lateFee',
  'totalAmount',
] as const

export type AssertedField = (typeof ASSERTED_FIELDS)[number]

export type ExpectedValues = Partial<Record<AssertedField, number | string>>

export interface FieldAssertion {
  readonly field: AssertedField
  readonly expected: number | string
  readonly actual: number | string | undefined
  readonly pass: boolean
}

export function assertStatement(expected: ExpectedValues, statement: BillingStatement): FieldAssertion[] {
  return ASSERTED_FIELDS.filter((field) => expected[field] !== undefined).map((field) => {
    const actual = statement[field] as number | string | undefined
    const want = expected[field] as number | string
    return { field, expected: want, actual, pass: actual === want }
  })
}

export function oracleExpectations(result: OracleResult): ExpectedValues {
  return {
    month: result.month,
    subtotal: result.subtotal,
    adjustmentTotal: result.adjustmentTotal,
    creditApplied: result.creditApplied,
    vat: result.vat,
    unpaidAmount: result.unpaidAmount,
    lateFee: result.lateFee,
    totalAmount: result.totalAmount,
  }
}
