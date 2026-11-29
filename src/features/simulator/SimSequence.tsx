import { useSim } from './SimContext'

const COL = 150
const ROW = 46
const TOP = 70

/** Sequence-диаграмма: lifeline на каждого актора, строка на каждый шаг. Клик по строке — переход к шагу. */
export function SimSequence() {
  const { state, actions, meta } = useSim()
  const { flow } = meta
  const col = new Map(flow.actors.map((a, i) => [a.id, i]))
  const width = flow.actors.length * COL + 40
  const height = TOP + flow.steps.length * ROW + 30
  const x = (id: string) => 20 + (col.get(id) ?? 0) * COL + COL / 2

  return (
    <div className="sim-seq" role="region" aria-label="Sequence-диаграмма" tabIndex={0}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="sim-seq-svg">
        <defs>
          <marker id="seq-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 10 5 0 10z" className="sim-arrowhead" />
          </marker>
        </defs>
        {flow.actors.map((a) => (
          <g key={a.id} className={`seq-actor kind-${a.kind}`}>
            <rect x={x(a.id) - 64} y="12" width="128" height="36" rx="9" />
            <text x={x(a.id)} y="35" textAnchor="middle">
              {a.label}
            </text>
            <line className="seq-life" x1={x(a.id)} y1="48" x2={x(a.id)} y2={height - 10} />
          </g>
        ))}
        {flow.steps.map((s, i) => {
          const y = TOP + i * ROW + ROW / 2
          const x1 = x(s.from)
          const x2 = x(s.to)
          const self = s.from === s.to
          const state_ = i < state.step ? 'is-past' : i === state.step ? 'is-current' : 'is-future'
          return (
            <g
              key={i}
              className={`seq-row kind-${s.kind} ${state_}`}
              onClick={() => actions.goTo(i)}
              role="button"
              tabIndex={-1}
              aria-label={`Шаг ${i + 1}: ${s.title}`}
            >
              <rect className="seq-hit" x="0" y={y - ROW / 2} width={width} height={ROW} />
              <text className="seq-num" x="8" y={y + 4}>
                {i + 1}
              </text>
              {self ? (
                <path className="seq-line" d={`M${x1} ${y - 8} h34 v16 h-30`} markerEnd="url(#seq-arrow)" />
              ) : (
                <line className="seq-line" x1={x1} y1={y} x2={x2 + (x2 > x1 ? -4 : 4)} y2={y} markerEnd="url(#seq-arrow)" />
              )}
              <text className="seq-label" x={self ? x1 + 42 : (x1 + x2) / 2} y={self ? y + 4 : y - 7} textAnchor={self ? 'start' : 'middle'}>
                {s.label}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
