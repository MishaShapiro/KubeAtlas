import { createContext, use, useEffect, useEffectEvent, useState, type ReactNode } from 'react'
import { replaceQuery } from '../../app/router'
import type { Flow } from '../../content/types'

/**
 * Состояние симулятора. Интерфейс { state, actions, meta } (state-context-interface):
 * только провайдер знает, как устроены таймер, URL-синхронизация и хоткеи (state-decouple-implementation).
 */
export type SimView = 'stage' | 'sequence'
export const SPEEDS = [0.5, 1, 1.5, 2] as const
export type Speed = (typeof SPEEDS)[number]

type SimValue = {
  state: { step: number; playing: boolean; speed: Speed; view: SimView; finished: boolean }
  actions: {
    toggle: () => void
    next: () => void
    prev: () => void
    goTo: (i: number) => void
    replay: () => void
    setSpeed: (s: Speed) => void
    setView: (v: SimView) => void
  }
  meta: { flow: Flow; total: number }
}

const SimCtx = createContext<SimValue | null>(null)

/** Время на шаг при скорости 1x. */
const STEP_MS = 3400

export function SimProvider({ flow, initialStep, children }: { flow: Flow; initialStep: number; children: ReactNode }) {
  const total = flow.steps.length
  const [step, setStep] = useState(() => Math.min(Math.max(initialStep, 0), total - 1))
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState<Speed>(1)
  const [view, setView] = useState<SimView>('stage')
  const finished = step === total - 1

  const clamp = (i: number) => Math.min(Math.max(i, 0), total - 1)
  // Функциональные обновления: несколько нажатий подряд до перерендера не теряются (rerender-functional-setstate)
  const move = (delta: number) => setStep((s) => clamp(s + delta))

  const actions: SimValue['actions'] = {
    toggle: () => {
      if (finished && !playing) {
        setStep(0)
        setPlaying(true)
      } else setPlaying((p) => !p)
    },
    next: () => {
      setPlaying(false)
      move(1)
    },
    prev: () => {
      setPlaying(false)
      move(-1)
    },
    goTo: (i) => {
      setPlaying(false)
      setStep(clamp(i))
    },
    replay: () => {
      setStep(0)
      setPlaying(true)
    },
    setSpeed,
    setView,
  }

  // Синхронизация шага с URL (?step=N) — внешняя система, поэтому эффект
  useEffect(() => {
    replaceQuery({ step: String(step + 1) })
  }, [step])

  // Автопроигрывание: следующий шаг через STEP_MS / speed. Останавливается на последнем шаге.
  useEffect(() => {
    if (!playing) return
    if (finished) {
      setPlaying(false)
      return
    }
    const t = window.setTimeout(() => move(1), STEP_MS / speed)
    return () => window.clearTimeout(t)
  }, [playing, step, speed, finished])

  // Хоткеи: один слушатель на симулятор (client-event-listeners); useEffectEvent видит свежие actions
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    // target может быть window/document (фокус ни на чём) — у них нет closest()
    const el = e.target instanceof Element ? e.target : null
    if (el?.closest('input, textarea, select, [role="dialog"]')) return
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key === ' ' && !el?.closest('button')) {
      e.preventDefault()
      actions.toggle()
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      actions.next()
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      actions.prev()
    } else if (e.key === 'Home') {
      e.preventDefault()
      actions.goTo(0)
    } else if (e.key.toLowerCase() === 'r') {
      actions.replay()
    } else if (e.key.toLowerCase() === 'v') {
      setView((v) => (v === 'stage' ? 'sequence' : 'stage'))
    }
  })
  useEffect(() => {
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <SimCtx value={{ state: { step, playing, speed, view, finished }, actions, meta: { flow, total } }}>
      {children}
    </SimCtx>
  )
}

export function useSim(): SimValue {
  const ctx = use(SimCtx)
  if (!ctx) throw new Error('useSim outside SimProvider')
  return ctx
}
