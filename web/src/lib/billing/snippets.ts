/**
 * Test-code generation — turns the current run into a Cypress spec that uses
 * the repo's own custom commands (web/cypress/support/commands.ts).
 */

import { AdjustmentMethod } from '@/types/billing'
import type { BillingInput, BillingStatement } from '@/types/billing'

const q = (value: string): string => {
  const escaped = value.replace(/\\/g, String.raw`\\`).replace(/'/g, String.raw`\'`)
  return `'${escaped}'`
}

export function toCypressSpec(input: BillingInput, statement: BillingStatement | null, title: string): string {
  const lines: string[] = [
    `describe(${q(title)}, () => {`,
    `  it('produces the expected statement', () => {`,
    `    cy.visit('/')`,
    `    cy.get('#targetDate').type(${q(input.targetDate.toISOString().slice(0, 10))})`,
    `    cy.fillBasicInfo(${q(input.uuid)}, ${q(input.billingGroupId)})`,
  ]

  if ((input.unpaidAmount ?? 0) > 0) {
    lines.push(`    cy.get('#unpaidAmount').clear().type('${input.unpaidAmount}')`)
  }
  if (input.isOverdue) {
    lines.push(`    cy.get('#isOverdue').check()`)
  }

  input.usage.forEach((u, i) => {
    lines.push(
      `    cy.addUsage(${u.counterVolume})`,
      `    cy.get('select[id^="usage-instance-"]').eq(${i}).select(${q(u.counterName)})`
    )
  })

  input.credits.forEach((c, i) => {
    lines.push(
      `    cy.addCredit(${c.amount})`,
      `    cy.get('select[id^="credit-type-"]').eq(${i}).select(${q(c.type)})`
    )
  })

  input.adjustments.forEach((a, i) => {
    if (a.method === AdjustmentMethod.FIXED) {
      lines.push(
        `    cy.contains('button', 'Add Adjustment').click()`,
        `    cy.get('select[id^="adj-type-"]').eq(${i}).select(${q(a.type)})`,
        `    cy.get('select[id^="adj-method-"]').eq(${i}).select('FIXED')`,
        `    cy.get('input[id^="adj-value-"]').eq(${i}).clear().type('${a.value}')`
      )
    } else {
      lines.push(`    cy.addAdjustment(${q(a.type)}, ${a.value})`)
    }
  })

  lines.push(`    cy.calculateBilling()`)
  if (statement) {
    const formattedTotal = `₩${statement.totalAmount.toLocaleString('ko-KR')}`
    lines.push(
      `    cy.get('[data-testid="statement-total"]').should('contain', ${q(formattedTotal)})`
    )
  }
  lines.push(`  })`, `})`)
  return lines.join('\n')
}
