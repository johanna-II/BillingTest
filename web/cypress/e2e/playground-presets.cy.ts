/**
 * Playground preset grid: titles are visible and a click loads the matching form.
 */

const waitForPresetHydration = () => {
  cy.window().should((win) => {
    const button = win.document.querySelector('fieldset[aria-label="Load a scenario preset"] button')
    expect(button, 'preset button').to.exist
    const hydrated = Object.keys(button as object).some(
      (key) => key.startsWith('__reactFiber') || key.startsWith('__reactProps')
    )
    expect(hydrated, 'preset buttons hydrated').to.eq(true)
  })
}

describe('Playground scenario presets', () => {
  beforeEach(() => {
    cy.visit('/')
    waitForPresetHydration()
  })

  it('shows every preset title in the wrapping grid', () => {
    cy.get('fieldset[aria-label="Load a scenario preset"] button').should('have.length', 10)
    cy.contains('button', 'Happy path — one month of compute').should('be.visible')
    cy.contains('button', 'Discount is applied before credits').should('be.visible')
    cy.contains('button', 'Zero-volume usage').should('be.visible')
    cy.contains('a', 'Run all 10 as a suite').should('be.visible')
  })

  it('loads the form when a preset is clicked', () => {
    cy.contains('button', 'Happy path — one month of compute').click()
    cy.contains('button', 'Happy path — one month of compute').should('have.attr', 'aria-pressed', 'true')
    cy.get('input[id="uuid"]').should('have.value', 'scenario-happy-path')
    cy.get('input[id="billingGroupId"]').should('have.value', 'bg-kr-test')
    cy.get('input[id^="usage-volume-"]').should('have.value', '720')
    cy.contains('button', 'Calculate Billing').should('be.visible')
  })
})
