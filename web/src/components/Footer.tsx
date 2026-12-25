/**
 * Footer
 */

'use client'

import React from 'react'
import Link from 'next/link'

const Footer: React.FC = () => {
  return (
    <footer className="mt-auto border-t border-line">
      <div className="container-wide flex flex-col gap-4 py-8 text-sm text-fg-secondary md:flex-row md:items-center md:justify-between">
        <p className="max-w-xl">
          <span className="font-serif text-base text-fg">Billing API Test Bench.</span>{' '}
          A billing API on Cloudflare Workers, exercised by pytest, Pact, k6, Cypress and AI-generated E2E specs.
        </p>
        <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link href="/scenarios" className="hover:text-fg">Scenarios</Link>
          <Link href="/quality" className="hover:text-fg">Quality</Link>
          <a href="https://github.com/johanna-II/BillingTest" target="_blank" rel="noopener noreferrer" className="hover:text-fg">
            GitHub
          </a>
          <a href="mailto:jane@janetheglory.org" className="hover:text-fg">jane@janetheglory.org</a>
          <Link href="/license" className="font-mono text-xs text-fg-muted hover:text-fg">MIT</Link>
        </nav>
      </div>
    </footer>
  )
}

export default React.memo(Footer)
