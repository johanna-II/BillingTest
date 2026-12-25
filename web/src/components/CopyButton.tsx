'use client'

import React, { useState } from 'react'

interface CopyButtonProps {
  readonly text: string
  readonly label: string
  readonly className?: string
}

const CopyButton: React.FC<CopyButtonProps> = ({ text, label, className = 'btn-secondary btn-sm' }) => {
  const [copied, setCopied] = useState(false)

  return (
    <button
      type="button"
      className={className}
      disabled={!text}
      onClick={async () => {
        await navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
      }}
    >
      <span aria-live="polite">{copied ? 'Copied' : label}</span>
    </button>
  )
}

export default CopyButton
