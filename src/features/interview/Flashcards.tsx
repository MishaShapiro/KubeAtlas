import { useEffect, useEffectEvent, useMemo, useState } from 'react'
import { progressActions, type InterviewMark } from '../../app/progress'
import { INTERVIEW_CATEGORIES, type InterviewEntry } from '../../content/interview'
import { Rich } from '../../components/blocks/Rich'
import { Icon } from '../../components/ui/Icon'
import { Answer } from './Answer'
import { MarkButtons } from './MarkButtons'
import { LEVEL_TITLE } from './levels'

type Props = {
  entries: InterviewEntry[]
  marks: Record<string, InterviewMark>
  /** Показать только вопросы с отметкой «Повторить» */
  onReviewOnly: () => void
}

/** Детерминированное перемешивание (mulberry32): рендер остаётся чистым. */
function shuffled<T>(list: T[], seed: number): T[] {
  let s = seed
  const rnd = () => {
    s |= 0
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const out = list.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

function isTypingTarget(t: EventTarget | null) {
  return t instanceof Element && t.closest('input, textarea, select, [contenteditable="true"]') !== null
}

/**
 * Карточки: вопрос → вспомнить ответ → открыть → оценить себя.
 * Хоткеи (один слушатель на фичу): Space — ответ, ←/→ — навигация, 1 — «Знаю», 2 — «Повторить».
 */
export function Flashcards({ entries, marks, onReviewOnly }: Props) {
  // Колода фиксируется при открытии: оценка не должна выкидывать вопрос из текущего круга
  // (при фильтре «Без отметки»). Новые фильтры пересоздают компонент через key.
  const [base] = useState(entries)
  const [seed, setSeed] = useState<number | null>(null)
  const [index, setIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)
  // Оценки этого круга — для итогового экрана
  const [session, setSession] = useState<Record<string, InterviewMark>>({})

  const deck = useMemo(() => (seed === null ? base : shuffled(base, seed)), [base, seed])
  const total = deck.length
  const done = index >= total
  const current = done ? undefined : deck[index]

  const go = (delta: number) => {
    setIndex((i) => Math.min(Math.max(i + delta, 0), total))
    setRevealed(false)
  }
  const restart = (nextSeed: number | null) => {
    setSeed(nextSeed)
    setIndex(0)
    setRevealed(false)
    setSession({})
  }
  const onMarked = (id: string, m: InterviewMark) => {
    setSession((s) => ({ ...s, [id]: m }))
    go(1)
  }

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || isTypingTarget(e.target)) return
    const onButton = e.target instanceof Element && e.target.closest('button, a') !== null
    if (e.key === 'ArrowRight') go(1)
    else if (e.key === 'ArrowLeft') go(-1)
    else if (e.key === ' ' && !onButton && current) setRevealed((r) => !r)
    else if ((e.key === '1' || e.key === '2') && current && revealed) {
      const m: InterviewMark = e.key === '1' ? 'known' : 'review'
      // Хоткей всегда ставит оценку (в отличие от кнопки, которая повторным кликом её снимает)
      if (marks[current.id] !== m) progressActions.markQuestion(current.id, m)
      onMarked(current.id, m)
    } else return
    e.preventDefault()
  })

  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKey(e)
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  if (total === 0) return <p className="muted">По этим фильтрам вопросов нет.</p>

  if (done || !current) {
    const vals = Object.values(session)
    const known = vals.filter((v) => v === 'known').length
    const review = vals.filter((v) => v === 'review').length
    return (
      <div className="iv-flash iv-flash-done card" aria-live="polite">
        <span className="eyebrow">Круг пройден</span>
        <h2>
          {total} {plural(total, 'вопрос', 'вопроса', 'вопросов')}
        </h2>
        <p className="muted num">
          Знаю: {known} · Повторить: {review} · Без оценки: {total - known - review}
        </p>
        <div className="iv-flash-nav">
          <button type="button" className="btn btn-primary" onClick={() => restart(Date.now())}>
            <Icon name="shuffle" size={15} />
            Ещё круг вперемешку
          </button>
          <button type="button" className="btn" onClick={() => restart(null)}>
            <Icon name="replay" size={15} />
            Сначала по порядку
          </button>
          <button type="button" className="btn" onClick={onReviewOnly}>
            Только «Повторить»
          </button>
        </div>
      </div>
    )
  }

  const answerId = `iv-fa-${current.id}`
  return (
    <div className="iv-flash card">
      <div className="iv-flash-head">
        <span className="num muted" aria-live="polite">
          {index + 1} / {total}
        </span>
        <span className={`badge iv-level iv-level-${current.level}`}>{LEVEL_TITLE[current.level]}</span>
        <span className="badge">{INTERVIEW_CATEGORIES[current.cat]}</span>
        <button
          type="button"
          className="btn btn-ghost btn-sm iv-flash-shuffle"
          aria-pressed={seed !== null}
          onClick={() => restart(seed === null ? Date.now() : null)}
        >
          <Icon name="shuffle" size={14} />
          {seed === null ? 'Перемешать' : 'По порядку'}
        </button>
      </div>
      <div className="progress" aria-hidden="true">
        <span style={{ transform: `scaleX(${index / total})` }} />
      </div>

      <h2 className="iv-flash-q">
        <Rich text={current.q} />
      </h2>

      {revealed ? (
        <Answer question={current} id={answerId} />
      ) : (
        <p className="iv-flash-hint muted">Сначала ответьте вслух или про себя, потом откройте ответ и сравните.</p>
      )}

      <div className="iv-flash-nav">
        <button type="button" className="btn btn-icon" onClick={() => go(-1)} disabled={index === 0} aria-label="Предыдущий вопрос">
          <Icon name="prev" size={16} />
        </button>
        {revealed ? (
          <MarkButtons id={current.id} mark={marks[current.id]} onMarked={(m) => onMarked(current.id, m)} />
        ) : (
          <button type="button" className="btn btn-primary" onClick={() => setRevealed(true)}>
            <Icon name="eye" size={15} />
            Показать ответ
          </button>
        )}
        <button type="button" className="btn btn-icon" onClick={() => go(1)} aria-label="Следующий вопрос">
          <Icon name="next" size={16} />
        </button>
      </div>
      <p className="iv-keys muted">
        <kbd>Space</kbd> ответ · <kbd>←</kbd> <kbd>→</kbd> навигация · <kbd>1</kbd> знаю · <kbd>2</kbd> повторить
      </p>
    </div>
  )
}

function plural(n: number, one: string, few: string, many: string) {
  const m10 = n % 10
  const m100 = n % 100
  if (m10 === 1 && m100 !== 11) return one
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few
  return many
}
