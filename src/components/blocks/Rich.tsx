import { Fragment, type ReactNode } from 'react'

/** Inline-разметка: `code`, **жирный**. Только эти два правила — контент остаётся данными. */
const INLINE = /(`[^`]+`|\*\*[^*]+\*\*)/g

export function Rich({ text }: { text: string }): ReactNode {
  return text.split(INLINE).map((p, i) => {
    if (p.length > 1 && p.startsWith('`') && p.endsWith('`')) return <code key={i} translate="no">{p.slice(1, -1)}</code>
    if (p.length > 3 && p.startsWith('**') && p.endsWith('**')) return <strong key={i}>{p.slice(2, -2)}</strong>
    return <Fragment key={i}>{p}</Fragment>
  })
}
