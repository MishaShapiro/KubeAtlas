import { type CSSProperties, type MouseEvent } from 'react'
import { useRouter } from '../../app/router'
import type { Actor, FlowStep } from '../../content/types'
import { useSim } from './SimContext'

const W = 176
const H = 70

/** Точка на границе прямоугольника актора в направлении цели. */
function edgePoint(a: Actor, b: Actor): [number, number] {
  const dx = b.x - a.x
  const dy = b.y - a.y
  if (dx === 0 && dy === 0) return [a.x, a.y]
  const sx = Math.abs(dx) / (W / 2 + 6)
  const sy = Math.abs(dy) / (H / 2 + 6)
  const s = Math.max(sx, sy)
  return [a.x + dx / s, a.y + dy / s]
}

function segment(from: Actor, to: Actor) {
  const [x1, y1] = edgePoint(from, to)
  const [x2, y2] = edgePoint(to, from)
  return { x1, y1, x2, y2 }
}

export function SimStage() {
  const { state, meta } = useSim()
  const { flow } = meta
  const actors = new Map(flow.actors.map((a) => [a.id, a]))
  const current = flow.steps[state.step]
  const involved = new Set([current.from, current.to])
  const seen = new Set(flow.steps.slice(0, state.step + 1).flatMap((s) => [s.from, s.to]))

  // Пройденные связи (без дублей) — бледные линии
  const past = new Map<string, FlowStep>()
  for (const s of flow.steps.slice(0, state.step)) {
    if (s.from !== s.to) past.set([s.from, s.to].sort().join('>'), s)
  }

  const from = actors.get(current.from)!
  const to = actors.get(current.to)!
  const self = current.from === current.to
  const seg = self ? null : segment(from, to)

  return (
    <div className="sim-stage">
      <svg viewBox="0 0 1000 560" className="sim-svg" role="img" aria-label={`Шаг ${state.step + 1}: ${current.title}`}>
        <defs>
          <marker id="sim-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 10 5 0 10z" className="sim-arrowhead" />
          </marker>
        </defs>

        {[...past.values()].map((s) => {
          const a = actors.get(s.from)!
          const b = actors.get(s.to)!
          const p = segment(a, b)
          return <line key={`${s.from}-${s.to}`} className="sim-past" x1={p.x1} y1={p.y1} x2={p.x2} y2={p.y2} />
        })}

        {seg ? (
          <g className={`sim-edge kind-${current.kind}`} key={`edge-${state.step}`}>
            <line x1={seg.x1} y1={seg.y1} x2={seg.x2} y2={seg.y2} markerEnd="url(#sim-arrow)" />
          </g>
        ) : null}

        {flow.actors.map((a) => (
          <ActorNode key={a.id} actor={a} active={involved.has(a.id)} seen={seen.has(a.id)} />
        ))}

        {seg ? (
          <Packet key={`pk-${state.step}`} step={current} seg={seg} speed={state.speed} />
        ) : (
          <g key={`pulse-${state.step}`} className={`sim-pulse kind-${current.kind}`} transform={`translate(${from.x} ${from.y})`}>
            <rect x={-W / 2 - 4} y={-H / 2 - 4} width={W + 8} height={H + 8} rx="16" />
          </g>
        )}
      </svg>
      <div className="sim-caption" aria-live="polite">
        <span className={`sim-kind kind-${current.kind}`}>{KIND_LABEL[current.kind]}</span>
        <span translate="no">
          {from.label} {self ? '⟳' : '→'} {self ? 'внутренняя обработка' : to.label}
        </span>
        <strong>{current.label}</strong>
      </div>
    </div>
  )
}

export const KIND_LABEL: Record<FlowStep['kind'], string> = {
  request: 'Запрос',
  response: 'Ответ',
  watch: 'Watch-событие',
  internal: 'Внутри компонента',
  error: 'Ошибка',
}

function ActorNode({ actor, active, seen }: { actor: Actor; active: boolean; seen: boolean }) {
  const { navigate } = useRouter()
  const cls = `sim-actor kind-${actor.kind}${active ? ' is-active' : ''}${seen ? ' is-seen' : ''}`
  const body = (
    <>
      <rect x={-W / 2} y={-H / 2} width={W} height={H} rx="12" />
      <text className="sim-actor-label" y={actor.sub ? -3 : 6} textAnchor="middle">
        {actor.label}
      </text>
      {actor.sub ? (
        <text className="sim-actor-sub" y="19" textAnchor="middle">
          {actor.sub}
        </text>
      ) : null}
    </>
  )
  if (!actor.topic) {
    return (
      <g className={cls} transform={`translate(${actor.x} ${actor.y})`}>
        {body}
      </g>
    )
  }
  const href = `#/topic/${actor.topic}`
  const onClick = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey) return
    e.preventDefault()
    navigate(`/topic/${actor.topic}`)
  }
  return (
    <a href={href} onClick={onClick} className="sim-actor-link" aria-label={`${actor.label}: открыть тему`}>
      <g className={cls} transform={`translate(${actor.x} ${actor.y})`}>
        <title>{`${actor.label} — открыть разбор`}</title>
        {body}
      </g>
    </a>
  )
}

function Packet({
  step,
  seg,
  speed,
}: {
  step: FlowStep
  seg: { x1: number; y1: number; x2: number; y2: number }
  speed: number
}) {
  // Анимируем transform на <g>-обёртке (rendering-animate-svg-wrapper); координаты — через CSS-переменные.
  const style = {
    '--x1': `${seg.x1}px`,
    '--y1': `${seg.y1}px`,
    '--x2': `${seg.x2}px`,
    '--y2': `${seg.y2}px`,
    '--dur': `${1100 / speed}ms`,
  } as CSSProperties
  const label = step.label.length > 26 ? `${step.label.slice(0, 25)}…` : step.label
  const w = Math.max(70, label.length * 8.6 + 26)
  return (
    <g className={`sim-packet kind-${step.kind}`} style={style}>
      <rect x={-w / 2} y="-15" width={w} height="30" rx="15" />
      <text y="5" textAnchor="middle">
        {label}
      </text>
    </g>
  )
}
