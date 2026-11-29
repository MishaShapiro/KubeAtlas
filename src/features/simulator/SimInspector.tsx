import { CodeBlock } from '../../components/code/CodeBlock'
import { Rich } from '../../components/blocks/Rich'
import { KIND_LABEL } from './SimStage'
import { useSim } from './SimContext'

/** Инспектор текущего шага: что передаётся, какие поля важны и почему. */
export function SimInspector() {
  const { state, meta } = useSim()
  const step = meta.flow.steps[state.step]
  const actors = new Map(meta.flow.actors.map((a) => [a.id, a]))
  const from = actors.get(step.from)
  const to = actors.get(step.to)

  return (
    <section className="sim-inspector card" aria-live="polite" aria-label="Детали шага">
      <header className="ins-head">
        <span className="eyebrow num">
          Шаг {state.step + 1} из {meta.total}
        </span>
        <span className={`sim-kind kind-${step.kind}`}>{KIND_LABEL[step.kind]}</span>
      </header>
      <h2 className="ins-title">{step.title}</h2>
      <p className="ins-route" translate="no">
        {from?.label} <span aria-hidden="true">{step.from === step.to ? '⟳' : '→'}</span> {step.from === step.to ? '' : to?.label}
      </p>
      <p className="ins-text">
        <Rich text={step.text} />
      </p>

      {step.fields?.length ? (
        <div className="ins-fields">
          <span className="eyebrow">Ключевые поля</span>
          <dl>
            {step.fields.map((f) => (
              <div key={f.name} className="ins-field">
                <dt translate="no">{f.name}</dt>
                <dd>
                  <code translate="no">{f.value}</code>
                  {f.note ? (
                    <span className="ins-note">
                      <Rich text={f.note} />
                    </span>
                  ) : null}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}

      {step.payload ? <CodeBlock code={step.payload.code} lang={step.payload.lang} title="Что передаётся" /> : null}
    </section>
  )
}
