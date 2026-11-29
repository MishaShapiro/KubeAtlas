import { useSim } from './SimContext'

export function SimSteps() {
  const { state, actions, meta } = useSim()
  return (
    <ol className="sim-steps" aria-label="Шаги сценария">
      {meta.flow.steps.map((s, i) => {
        const cls = i < state.step ? 'is-past' : i === state.step ? 'is-current' : ''
        return (
          <li key={i}>
            <button className={`sim-step kind-${s.kind} ${cls}`} onClick={() => actions.goTo(i)} aria-current={i === state.step ? 'step' : undefined}>
              <span className="sim-step-num num">{i + 1}</span>
              <span className="sim-step-title">{s.title}</span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}
