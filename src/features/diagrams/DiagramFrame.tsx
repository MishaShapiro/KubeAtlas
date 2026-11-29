import { Rich } from '../../components/blocks/Rich'
import { createContext, use, useState, type KeyboardEvent, type ReactNode } from 'react'

/**
 * Интерактивная SVG-иллюстрация: <DiagramFrame notes> + <Hot id> внутри SVG.
 * Состояние выбранной зоны живёт в провайдере (state-lift-state), Hot читает его через use().
 */
type Ctx = { active: string; select: (id: string) => void; notes: Notes }
const DiagramCtx = createContext<Ctx | null>(null)

export type Notes = Record<string, { title: string; text: string }>

export function DiagramFrame({
  notes,
  initial,
  viewBox,
  label,
  caption,
  children,
}: {
  notes: Notes
  initial: string
  viewBox: string
  label: string
  caption?: string
  children: ReactNode
}) {
  const [active, setActive] = useState(initial)
  const note = notes[active]
  return (
    <figure className="dg">
      <DiagramCtx value={{ active, select: setActive, notes }}>
        <svg className="dg-svg" viewBox={viewBox} role="group" aria-label={label}>
          {children}
        </svg>
      </DiagramCtx>
      <div className="dg-note" aria-live="polite">
        <span className="dg-note-hint">Нажмите на элемент схемы</span>
        {note ? (
          <>
            <strong>{note.title}</strong>
            <p>
              <Rich text={note.text} />
            </p>
          </>
        ) : null}
      </div>
      {caption ? <figcaption className="dg-caption">{caption}</figcaption> : null}
    </figure>
  )
}

export function Hot({ id, children, className }: { id: string; children: ReactNode; className?: string }) {
  const ctx = use(DiagramCtx)
  if (!ctx) throw new Error('Hot outside DiagramFrame')
  const isActive = ctx.active === id
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      ctx.select(id)
    }
  }
  return (
    <g
      className={`dg-hot${isActive ? ' is-active' : ''}${className ? ` ${className}` : ''}`}
      role="button"
      tabIndex={0}
      aria-pressed={isActive}
      aria-label={ctx.notes[id]?.title ?? id}
      onClick={() => ctx.select(id)}
      onKeyDown={onKey}
    >
      {children}
    </g>
  )
}
