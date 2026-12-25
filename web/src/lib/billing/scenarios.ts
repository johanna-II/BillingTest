/**
 * Scenario presets — edge cases with hand-computed (golden) expectations.
 *
 * Golden values are derived on paper from the billing rules; the oracle is then
 * checked against them, and the live API is checked against both.
 */

import {
  AdjustmentLevel,
  AdjustmentMethod,
  AdjustmentType,
  CounterType,
  CreditType,
} from '@/types/billing'
import type { AdjustmentInput, BillingInput, CreditInput, UsageInput } from '@/types/billing'
import type { ExpectedValues } from './oracle'

export type ScenarioCategory = 'baseline' | 'boundary' | 'ordering' | 'clamping'

export interface Scenario {
  readonly id: string
  readonly title: string
  readonly category: ScenarioCategory
  /** The rule under test, in one sentence. */
  readonly rule: string
  /** How the golden total was derived. */
  readonly derivation: string
  readonly relatedTests: ReadonlyArray<string>
  readonly build: () => BillingInput
  readonly expected: ExpectedValues
}

/** Fixed date keeps every run reproducible (month = 2026-12). */
export const SCENARIO_TARGET_DATE = '2026-12-15T00:00:00.000Z'

const UNITS: Record<string, string> = {
  'compute.c2.c8m8': 'HOURS',
  'compute.g2.t4.c8m64': 'HOURS',
  'storage.volume.ssd': 'GB',
  'network.floating_ip': 'HOURS',
}

let seq = 0
const nextId = (prefix: string): string => `${prefix}-preset-${++seq}`

function usage(counterName: string, counterVolume: number, resourceName = ''): UsageInput {
  return {
    id: nextId('usage'),
    counterName,
    counterType: CounterType.DELTA,
    counterUnit: UNITS[counterName] ?? 'HOURS',
    counterVolume,
    resourceId: `res-${counterName.replace(/\W/g, '-')}`,
    resourceName,
    appKey: 'app-test',
    projectId: '',
  }
}

function credit(type: CreditType, amount: number, name: string): CreditInput {
  return { id: nextId('credit'), type, amount, name }
}

function adjustment(
  type: AdjustmentType,
  method: AdjustmentMethod,
  value: number,
  description: string
): AdjustmentInput {
  return {
    id: nextId('adj'),
    type,
    level: AdjustmentLevel.BILLING_GROUP,
    method,
    value,
    description,
    targetProjectId: '',
  }
}

function input(
  scenarioId: string,
  parts: Partial<Pick<BillingInput, 'usage' | 'credits' | 'adjustments' | 'unpaidAmount' | 'isOverdue'>>
): BillingInput {
  return {
    targetDate: new Date(SCENARIO_TARGET_DATE),
    uuid: `scenario-${scenarioId}`,
    billingGroupId: 'bg-kr-test',
    usage: parts.usage ?? [],
    credits: parts.credits ?? [],
    adjustments: parts.adjustments ?? [],
    unpaidAmount: parts.unpaidAmount ?? 0,
    isOverdue: parts.isOverdue ?? false,
  }
}

export const SCENARIOS: ReadonlyArray<Scenario> = [
  {
    id: 'happy-path',
    title: 'Happy path — one month of compute',
    category: 'baseline',
    rule: 'Line amount = floor(volume × unit price); VAT = floor(10% of charge).',
    derivation: '720h × ₩397 = ₩285,840 · VAT ₩28,584 · total ₩314,424',
    relatedTests: ['tests/unit/test_billing_calculator.py', 'tests/unit/test_calculation.py'],
    build: () => input('happy-path', { usage: [usage('compute.c2.c8m8', 720, 'web-01')] }),
    expected: { month: '2026-12', subtotal: 285840, adjustmentTotal: 0, creditApplied: 0, vat: 28584, lateFee: 0, totalAmount: 314424 },
  },
  {
    id: 'discount-then-credit',
    title: 'Discount is applied before credits',
    category: 'ordering',
    rule: 'Adjustments act on the subtotal; credits then reduce what remains; VAT is charged after credits.',
    derivation: '₩285,840 − 10% (₩28,584) = ₩257,256 − credit ₩50,000 = ₩207,256 · VAT ₩20,725 · total ₩227,981',
    relatedTests: ['tests/unit/test_adjustment_calculator.py', 'tests/unit/test_credit_calculator.py'],
    build: () =>
      input('discount-then-credit', {
        usage: [usage('compute.c2.c8m8', 720, 'web-01')],
        adjustments: [adjustment(AdjustmentType.DISCOUNT, AdjustmentMethod.RATE, 10, 'Partner discount 10%')],
        credits: [credit(CreditType.FREE, 50000, 'Welcome credit')],
      }),
    expected: { subtotal: 285840, adjustmentTotal: -28584, creditApplied: 50000, vat: 20725, totalAmount: 227981 },
  },
  {
    id: 'credit-exceeds-charge',
    title: 'Credit larger than the charge',
    category: 'clamping',
    rule: 'Credit application is capped at the outstanding charge; the remainder stays on the credit.',
    derivation: '100h × ₩397 = ₩39,700 · credit ₩100,000 applies ₩39,700 · total ₩0',
    relatedTests: ['tests/unit/test_credit.py', 'tests/integration/mocked/test_credit_mocked.py'],
    build: () =>
      input('credit-exceeds-charge', {
        usage: [usage('compute.c2.c8m8', 100)],
        credits: [credit(CreditType.PAID, 100000, 'Prepaid balance')],
      }),
    expected: { subtotal: 39700, creditApplied: 39700, vat: 0, totalAmount: 0 },
  },
  {
    id: 'overdue-late-fee',
    title: 'Overdue balance incurs a 5% late fee',
    category: 'baseline',
    rule: 'Late fee = floor(5% of unpaid) only when the account is overdue; neither is taxed.',
    derivation: '₩39,700 + VAT ₩3,970 + unpaid ₩50,000 + late fee ₩2,500 = ₩96,170',
    relatedTests: ['tests/integration/test_business_scenarios.py'],
    build: () =>
      input('overdue-late-fee', {
        usage: [usage('compute.c2.c8m8', 100)],
        unpaidAmount: 50000,
        isOverdue: true,
      }),
    expected: { subtotal: 39700, vat: 3970, unpaidAmount: 50000, lateFee: 2500, totalAmount: 96170 },
  },
  {
    id: 'unpaid-not-overdue',
    title: 'Unpaid balance without the overdue flag',
    category: 'boundary',
    rule: 'An unpaid balance alone does not trigger a late fee.',
    derivation: '₩39,700 + VAT ₩3,970 + unpaid ₩50,000 + late fee ₩0 = ₩93,670',
    relatedTests: ['tests/integration/test_core_business_scenarios.py'],
    build: () =>
      input('unpaid-not-overdue', {
        usage: [usage('compute.c2.c8m8', 100)],
        unpaidAmount: 50000,
        isOverdue: false,
      }),
    expected: { unpaidAmount: 50000, lateFee: 0, totalAmount: 93670 },
  },
  {
    id: 'fixed-discount-exceeds-subtotal',
    title: 'Fixed discount larger than the subtotal',
    category: 'clamping',
    rule: 'The charge is clamped at ₩0; it never goes negative.',
    derivation: '10h × ₩397 = ₩3,970 − ₩10,000 → clamped to ₩0 · total ₩0',
    relatedTests: ['tests/unit/test_adjustment_validation.py'],
    build: () =>
      input('fixed-discount-exceeds-subtotal', {
        usage: [usage('compute.c2.c8m8', 10)],
        adjustments: [adjustment(AdjustmentType.DISCOUNT, AdjustmentMethod.FIXED, 10000, 'Goodwill ₩10,000')],
      }),
    expected: { subtotal: 3970, adjustmentTotal: -10000, vat: 0, totalAmount: 0 },
  },
  {
    id: 'rounding-floor',
    title: 'Fractional unit price rounds down',
    category: 'boundary',
    rule: 'Amounts are floored at each step (line, VAT), never rounded half-up.',
    derivation: '7h × ₩166.67 = ₩1,166.69 → ₩1,166 · VAT ₩116.6 → ₩116 · total ₩1,282',
    relatedTests: ['tests/unit/test_billing_properties.py', 'tests/unit/test_property_based_calculators.py'],
    build: () => input('rounding-floor', { usage: [usage('compute.g2.t4.c8m64', 7, 'gpu-01')] }),
    expected: { subtotal: 1166, vat: 116, totalAmount: 1282 },
  },
  {
    id: 'multi-resource-surcharge',
    title: 'Mixed resources with a 5% surcharge',
    category: 'baseline',
    rule: 'Rate adjustments apply to the subtotal across all resources.',
    derivation: '₩285,840 + ₩10,000 + ₩18,000 = ₩313,840 + 5% (₩15,692) · VAT ₩32,953 · total ₩362,485',
    relatedTests: ['tests/integration/test_all_business_combinations.py'],
    build: () =>
      input('multi-resource-surcharge', {
        usage: [
          usage('compute.c2.c8m8', 720, 'web-01'),
          usage('storage.volume.ssd', 100, 'data-vol'),
          usage('network.floating_ip', 720, 'public-ip'),
        ],
        adjustments: [adjustment(AdjustmentType.SURCHARGE, AdjustmentMethod.RATE, 5, 'Premium support 5%')],
      }),
    expected: { subtotal: 313840, adjustmentTotal: 15692, vat: 32953, totalAmount: 362485 },
  },
  {
    id: 'credits-consumed-in-order',
    title: 'Multiple credits are consumed in order',
    category: 'ordering',
    rule: 'Credits are drawn in the order given until the charge reaches ₩0.',
    derivation: '₩39,700: promo ₩30,000 fully used, then paid ₩9,700 of ₩20,000 · total ₩0',
    relatedTests: ['tests/unit/test_credit_calculator.py'],
    build: () =>
      input('credits-consumed-in-order', {
        usage: [usage('compute.c2.c8m8', 100)],
        credits: [
          credit(CreditType.PROMOTIONAL, 30000, 'Launch promo'),
          credit(CreditType.PAID, 20000, 'Prepaid balance'),
        ],
      }),
    expected: { subtotal: 39700, creditApplied: 39700, totalAmount: 0 },
  },
  {
    id: 'zero-usage',
    title: 'Zero-volume usage',
    category: 'boundary',
    rule: 'A usage entry with volume 0 produces a ₩0 statement, not an error.',
    derivation: '0h × ₩397 = ₩0 · total ₩0',
    relatedTests: ['tests/unit/test_metering_edge_cases.py'],
    build: () => input('zero-usage', { usage: [usage('compute.c2.c8m8', 0)] }),
    expected: { subtotal: 0, vat: 0, totalAmount: 0 },
  },
]

export function getScenario(id: string | null | undefined): Scenario | undefined {
  return id ? SCENARIOS.find((s) => s.id === id) : undefined
}

export const CATEGORY_LABELS: Record<ScenarioCategory, string> = {
  baseline: 'Baseline',
  boundary: 'Boundary',
  ordering: 'Ordering',
  clamping: 'Clamping',
}
