import { useRef, useState } from 'react'
import { Icon } from '../ui/Icon'

export function CopyButton({ text, label = 'Копировать' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied(false), 1600)
    } catch {
      /* clipboard недоступен (http, iframe) */
    }
  }

  return (
    <button type="button" className={`copy-btn${copied ? ' is-done' : ''}`} onClick={copy} aria-label={label}>
      <Icon name={copied ? 'check' : 'copy'} size={14} />
      <span aria-live="polite">{copied ? 'Скопировано' : 'Копировать'}</span>
    </button>
  )
}
