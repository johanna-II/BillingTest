/**
 * Golden edge-case suite: every preset must agree across golden values, the oracle and the API.
 */

describe('Scenario suite', () => {
  beforeEach(() => {
    cy.visit('/scenarios')
  })

  it('lists every preset in the catalog', () => {
    cy.get('h1').should('contain', 'Edge-case catalog')
    cy.get('table tbody tr').should('have.length', 10)
  })

  it('passes all presets against the configured API', () => {
    cy.contains('button', 'Run suite against live API').click()
    cy.get('[role="status"]', { timeout: 20000 }).should('contain', '10/10')
  })
})
