'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { SCENARIOS } from '@/lib/billing/scenarios'
import { toCurl, useExchangeLog } from '@/lib/api/exchangeLog'
import { cycleTheme } from './ThemeToggle'

interface Command {
  readonly id: string
  readonly group: string
  readonly label: string
  readonly hint?: string
  readonly run: () => void
}

export const PALETTE_EVENT = 'billing:palette'

const CommandPalette: React.FC = () => {
  const router = useRouter()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)

  const close = useCallback(() => {
    setOpen(false)
    setQuery('')
    setActive(0)
    returnFocusRef.current?.focus()
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        returnFocusRef.current = document.activeElement as HTMLElement | null
        setOpen((v) => !v)
      }
    }
    const onOpen = () => {
      returnFocusRef.current = document.activeElement as HTMLElement | null
      setOpen(true)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener(PALETTE_EVENT, onOpen)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener(PALETTE_EVENT, onOpen)
    }
  }, [])

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  const commands = useMemo<Command[]>(() => {
    const onPlayground = pathname === '/'
    const go = (href: string) => () => router.push(href)
    const loadScenario = (id: string) => () => {
      if (onPlayground) {
        window.dispatchEvent(new CustomEvent('billing:load-scenario', { detail: id }))
      } else {
        router.push(`/?scenario=${id}`)
      }
    }

    const list: Command[] = [
      { id: 'go-playground', group: 'Navigate', label: 'Playground', run: go('/') },
      { id: 'go-scenarios', group: 'Navigate', label: 'Scenario suite', run: go('/scenarios') },
      { id: 'go-quality', group: 'Navigate', label: 'Quality dashboard', run: go('/quality') },
      { id: 'go-api', group: 'Navigate', label: 'API reference', run: go('/api-reference') },
      { id: 'go-docs', group: 'Navigate', label: 'Documentation', run: go('/docs') },
      ...SCENARIOS.map((s) => ({
        id: `scenario-${s.id}`,
        group: 'Load scenario',
        label: s.title,
        hint: s.id,
        run: loadScenario(s.id),
      })),
      {
        id: 'copy-curl',
        group: 'Actions',
        label: 'Copy last request as cURL',
        run: () => {
          const last = useExchangeLog.getState().exchanges[0]
          if (last) void navigator.clipboard.writeText(toCurl(last))
        },
      },
      { id: 'theme', group: 'Actions', label: 'Cycle theme (system → light → dark)', run: () => cycleTheme() },
    ]
    if (onPlayground) {
      list.splice(5, 0,
        { id: 'calculate', group: 'Run', label: 'Calculate billing', hint: 'Ctrl/⌘ + Enter', run: () => window.dispatchEvent(new Event('billing:calculate')) },
        { id: 'copy-run', group: 'Run', label: 'Copy reproducible run link', run: () => window.dispatchEvent(new Event('billing:copy-run-link')) },
      )
    }
    return list
  }, [pathname, router])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return commands
    return commands.filter((c) => `${c.group} ${c.label} ${c.hint ?? ''}`.toLowerCase().includes(q))
  }, [commands, query])

  const execute = (command: Command | undefined) => {
    if (!command) return
    close()
    command.run()
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      close()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => Math.min(i + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      execute(filtered[active])
    } else if (e.key === 'Tab') {
      e.preventDefault()
    }
  }

  if (!open) return null

  let lastGroup = ''
  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center px-4 pt-[12vh]">
      <button
        type="button"
        tabIndex={-1}
        aria-label="Close command palette"
        className="fixed inset-0 cursor-default bg-black/40"
        onClick={close}
      />
      <dialog
        open
        aria-modal="true"
        aria-label="Command palette"
        className="panel relative z-10 m-0 w-full max-w-xl overflow-hidden p-0 text-fg shadow-2xl"
      >
        <div className="flex items-center gap-2 border-b border-line px-4">
          <span className="font-mono text-xs text-fg-muted" aria-hidden="true">›</span>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActive(0)
            }}
            onKeyDown={onKeyDown}
            placeholder="Type a command or scenario…"
            className="h-12 flex-1 bg-transparent text-sm text-fg outline-none placeholder:text-fg-muted"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={filtered[active] ? `cmd-${filtered[active].id}` : undefined}
            aria-label="Search commands"
          />
          <span className="kbd">esc</span>
        </div>
        <div id="palette-list" role="listbox" aria-label="Commands" className="max-h-[50vh] overflow-y-auto py-2">
          {filtered.length === 0 && <p className="px-4 py-6 text-center text-sm text-fg-muted">No matching commands</p>}
          {filtered.map((command, index) => {
            const header = command.group !== lastGroup ? command.group : null
            lastGroup = command.group
            return (
              <React.Fragment key={command.id}>
                {header && <div aria-hidden="true" className="eyebrow px-4 pb-1 pt-3">{header}</div>}
                <button
                  type="button"
                  id={`cmd-${command.id}`}
                  role="option"
                  tabIndex={-1}
                  aria-selected={index === active}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => execute(command)}
                  className={`mx-2 flex w-[calc(100%-1rem)] cursor-pointer items-center justify-between rounded-md px-3 py-2 text-left text-sm ${
                    index === active ? 'bg-sunken text-fg' : 'text-fg-secondary'
                  }`}
                >
                  <span>{command.label}</span>
                  {command.hint && <span className="font-mono text-[11px] text-fg-muted">{command.hint}</span>}
                </button>
              </React.Fragment>
            )
          })}
        </div>
      </dialog>
    </div>
  )
}

export default CommandPalette
