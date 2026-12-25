import React from 'react'

interface SectionHeadingProps {
  readonly id: string
  readonly index: string
  readonly title: string
  readonly count?: number
  readonly action?: React.ReactNode
}

const SectionHeading: React.FC<SectionHeadingProps> = ({ id, index, title, count, action }) => (
  <div className="mb-3 flex items-center justify-between gap-3">
    <h3 id={id} className="flex items-baseline gap-2 text-base">
      <span className="font-mono text-[11px] text-fg-muted">§{index}</span>
      <span>{title}</span>
      {count !== undefined && count > 0 && <span className="badge-neutral">{count}</span>}
    </h3>
    {action}
  </div>
)

export default SectionHeading
