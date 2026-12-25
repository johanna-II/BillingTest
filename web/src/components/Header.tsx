/**
 * Header — navigation, live API health, command palette, theme.
 */

'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import ThemeToggle from './ThemeToggle'
import ApiHealthPill from './ApiHealthPill'
import CommandPalette, { PALETTE_EVENT } from './CommandPalette'

const NAV = [
  { href: '/', label: 'Playground' },
  { href: '/scenarios', label: 'Scenarios' },
  { href: '/quality', label: 'Quality' },
  { href: '/api-reference', label: 'API' },
  { href: '/docs', label: 'Docs' },
] as const

function isActive(pathname: string, href: string): boolean {
  const path = pathname.replace(/\/$/, '') || '/'
  return href === '/' ? path === '/' : path.startsWith(href)
}

const Header: React.FC = () => {
  const pathname = usePathname() ?? '/'
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur">
      <div className="container-wide flex h-14 items-center gap-4">
        <Link href="/" className="flex items-center gap-2.5" aria-label="Billing API Test Bench — home">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-ink font-mono text-[11px] font-semibold text-ink-contrast">
            ₩/
          </span>
          <span className="flex items-baseline gap-2">
            <span className="font-serif text-lg leading-none">Billing API</span>
            <span className="hidden font-mono text-[11px] text-fg-muted sm:inline">test bench</span>
          </span>
        </Link>

        <nav aria-label="Primary" className="ml-4 hidden items-center gap-1 md:flex">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`rounded-md px-2.5 py-1.5 text-sm transition-colors ${
                  active ? 'bg-sunken font-medium text-fg' : 'text-fg-secondary hover:text-fg'
                }`}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          <ApiHealthPill />
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event(PALETTE_EVENT))}
            className="btn-secondary btn-sm hidden gap-3 text-fg-secondary sm:inline-flex"
            aria-label="Open command palette"
          >
            <span>Commands</span>
            <span className="kbd">Ctrl K</span>
          </button>
          <ThemeToggle />
          <a
            href="https://github.com/johanna-II/BillingTest"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-ghost btn-sm w-8 px-0"
            aria-label="GitHub repository (opens in a new tab)"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 .5a11.5 11.5 0 00-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 015.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.26 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0012 .5z" />
            </svg>
          </a>
          <button
            type="button"
            className="btn-ghost btn-sm w-8 px-0 md:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} aria-hidden="true">
              {menuOpen ? (
                <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
              ) : (
                <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav id="mobile-nav" aria-label="Mobile" className="border-t border-line bg-surface md:hidden">
          <ul className="container-wide py-2">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={isActive(pathname, item.href) ? 'page' : undefined}
                  className="flex h-11 items-center text-sm text-fg-secondary aria-[current=page]:font-medium aria-[current=page]:text-fg"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <CommandPalette />
    </header>
  )
}

export default React.memo(Header)
